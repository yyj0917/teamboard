import { and, eq } from "drizzle-orm";
import { google } from "googleapis";
import { db } from "@/db";
import { accounts } from "@/db/schema";

type OAuth2Client = InstanceType<typeof google.auth.OAuth2>;

export type GoogleCalendarConnection = {
  connected: boolean;
  hasCalendarScope: boolean;
  scope: string | null;
};

const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";

function getGoogleCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.AUTH_GOOGLE_SECRET ?? process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth credentials are not configured");
  }

  return { clientId, clientSecret };
}

export async function getGoogleCalendarConnection(
  userId: string,
): Promise<GoogleCalendarConnection> {
  const [account] = await db
    .select({
      scope: accounts.scope,
      refreshToken: accounts.refresh_token,
      accessToken: accounts.access_token,
    })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
    .limit(1);

  return {
    connected: Boolean(account?.refreshToken || account?.accessToken),
    hasCalendarScope: account?.scope?.split(" ").includes(CALENDAR_SCOPE) ?? false,
    scope: account?.scope ?? null,
  };
}

export async function getGoogleClient(userId: string): Promise<OAuth2Client> {
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")))
    .limit(1);

  if (!account?.refresh_token && !account?.access_token) {
    throw new Error("GOOGLE_ACCOUNT_NOT_CONNECTED");
  }

  if (!account.scope?.split(" ").includes(CALENDAR_SCOPE)) {
    throw new Error("GOOGLE_CALENDAR_SCOPE_MISSING");
  }

  const { clientId, clientSecret } = getGoogleCredentials();
  const oauth2 = new google.auth.OAuth2(clientId, clientSecret);

  oauth2.setCredentials({
    access_token: account.access_token ?? undefined,
    refresh_token: account.refresh_token ?? undefined,
    expiry_date: account.expires_at ? account.expires_at * 1000 : undefined,
    token_type: account.token_type ?? undefined,
    scope: account.scope ?? undefined,
  });

  oauth2.on("tokens", (tokens) => {
    void db
      .update(accounts)
      .set({
        access_token: tokens.access_token ?? account.access_token,
        refresh_token: tokens.refresh_token ?? account.refresh_token,
        expires_at: tokens.expiry_date ? Math.floor(tokens.expiry_date / 1000) : account.expires_at,
        scope: tokens.scope ?? account.scope,
        token_type: tokens.token_type ?? account.token_type,
      })
      .where(and(eq(accounts.userId, userId), eq(accounts.provider, "google")));
  });

  return oauth2;
}

export { CALENDAR_SCOPE };
