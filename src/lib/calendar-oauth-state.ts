import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type CalendarProvider = "google" | "microsoft";

type OAuthStatePayload = {
  userId: string;
  provider: CalendarProvider;
  expiresAt: number;
  nonce: string;
};

export function calendarOAuthStateCookieName(provider: CalendarProvider): string {
  return `faztino_calendar_oauth_${provider}`;
}

function signingSecret(provider: CalendarProvider): string {
  const secret = process.env[provider === "google" ? "GOOGLE_CLIENT_SECRET" : "MICROSOFT_CLIENT_SECRET"]?.trim();
  if (!secret) throw new Error(`${provider} OAuth client secret is not configured`);
  return secret;
}

export function createCalendarOAuthState(userId: string, provider: CalendarProvider): string {
  const payload: OAuthStatePayload = {
    userId,
    provider,
    expiresAt: Date.now() + 10 * 60 * 1000,
    nonce: randomBytes(32).toString("base64url"),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", signingSecret(provider)).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

/** State is signed, expires quickly, and must match the HttpOnly cookie set at OAuth start. */
export function verifyCalendarOAuthState(
  state: string | null,
  cookieState: string | undefined,
  provider: CalendarProvider,
): string | null {
  if (!state || !cookieState || state !== cookieState) return null;
  const [encoded, suppliedSignature, extra] = state.split(".");
  if (!encoded || !suppliedSignature || extra !== undefined) return null;

  try {
    const expectedSignature = createHmac("sha256", signingSecret(provider)).update(encoded).digest();
    const actualSignature = Buffer.from(suppliedSignature, "base64url");
    if (actualSignature.length !== expectedSignature.length || !timingSafeEqual(actualSignature, expectedSignature)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Partial<OAuthStatePayload>;
    if (
      payload.provider !== provider ||
      typeof payload.userId !== "string" ||
      !payload.userId ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt < Date.now() ||
      typeof payload.nonce !== "string"
    ) {
      return null;
    }
    return payload.userId;
  } catch {
    return null;
  }
}
