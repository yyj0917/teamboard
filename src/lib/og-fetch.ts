export type OgMetadata = {
  title: string;
  description?: string;
  image?: string;
  faviconUrl?: string;
};

function getAttribute(tag: string, name: string): string | undefined {
  const pattern = new RegExp(`${name}=["']([^"']+)["']`, "i");
  return pattern.exec(tag)?.[1];
}

function getMetaContent(html: string, key: string): string | undefined {
  const metaPattern = /<meta\s+[^>]*>/gi;
  for (const match of html.matchAll(metaPattern)) {
    const tag = match[0];
    const property = getAttribute(tag, "property") ?? getAttribute(tag, "name");
    if (property?.toLowerCase() === key.toLowerCase()) {
      return getAttribute(tag, "content");
    }
  }

  return undefined;
}

function getTitle(html: string): string | undefined {
  return /<title[^>]*>([^<]+)<\/title>/i.exec(html)?.[1]?.trim();
}

function getFavicon(html: string, origin: string): string {
  const linkPattern = /<link\s+[^>]*>/gi;
  for (const match of html.matchAll(linkPattern)) {
    const tag = match[0];
    const rel = getAttribute(tag, "rel")?.toLowerCase();
    const href = getAttribute(tag, "href");
    if (rel?.includes("icon") && href) {
      return new URL(href, origin).href;
    }
  }

  return new URL("/favicon.ico", origin).href;
}

export async function fetchOgMetadata(url: string): Promise<OgMetadata> {
  const parsed = new URL(url);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(parsed.href, {
      headers: { "user-agent": "TeamBoard/1.0" },
      signal: controller.signal,
    });
    const html = await response.text();
    const title = getMetaContent(html, "og:title") ?? getTitle(html) ?? parsed.hostname;
    const description =
      getMetaContent(html, "og:description") ?? getMetaContent(html, "description");
    const image = getMetaContent(html, "og:image");

    return {
      title,
      description,
      image: image ? new URL(image, parsed.origin).href : undefined,
      faviconUrl: getFavicon(html, parsed.origin),
    };
  } catch {
    return {
      title: parsed.hostname.replace(/^www\./, ""),
      faviconUrl: new URL("/favicon.ico", parsed.origin).href,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
