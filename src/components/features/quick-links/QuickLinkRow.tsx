import { ExternalLink, Users } from "lucide-react";
import Image from "next/image";
import type { QuickLink } from "@/db/schema";

type QuickLinkRowProps = {
  link: QuickLink;
};

function getHostname(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "");
}

function getInitial(title: string): string {
  return title.trim().charAt(0).toUpperCase() || "L";
}

export function QuickLinkRow({ link }: QuickLinkRowProps): React.ReactNode {
  return (
    <a
      className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-[10px] px-2 py-3 transition-colors hover:bg-bg-subtle"
      href={link.url}
      rel="noreferrer"
      target="_blank"
    >
      {link.faviconUrl ? (
        <Image
          alt=""
          className="size-8 rounded-[10px] bg-bg-subtle object-cover"
          height={32}
          src={link.faviconUrl}
          unoptimized
          width={32}
        />
      ) : (
        <span className="grid size-8 place-items-center rounded-[10px] bg-text-primary text-sm font-semibold text-white">
          {getInitial(link.title)}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-medium leading-[18px] text-text-primary">
          {link.title}
          {link.isShared ? (
            <span className="ml-2 inline-flex items-center gap-1 rounded-[6px] bg-lavender-bg px-1.5 py-0.5 text-[10px] text-lavender-text">
              <Users className="size-3" aria-hidden="true" />
              공유됨
            </span>
          ) : null}
        </span>
        <span className="block truncate text-[11px] leading-[14px] text-text-tertiary">
          {getHostname(link.url)}
        </span>
      </span>
      <ExternalLink className="size-3.5 text-text-tertiary" aria-hidden="true" />
    </a>
  );
}
