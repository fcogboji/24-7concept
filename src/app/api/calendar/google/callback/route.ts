import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { exchangeGoogleCode, getGoogleUserEmail } from "@/lib/google-calendar";
import { calendarOAuthStateCookieName, verifyCalendarOAuthState } from "@/lib/calendar-oauth-state";
import { encryptCalendarTokens } from "@/lib/calendar-token-encryption";

/**
 * Handle Google Calendar OAuth callback
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const cookieName = calendarOAuthStateCookieName("google");
  const userId = verifyCalendarOAuthState(state, req.cookies.get(cookieName)?.value, "google");
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  const redirectBack = (status: string) => {
    const response = NextResponse.redirect(`${appUrl}/dashboard/calendar?calendar_error=${status}`);
    response.cookies.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/calendar/google/callback",
      maxAge: 0,
    });
    return response;
  };

  if (error) {
    return redirectBack("oauth_denied");
  }

  if (!userId) return redirectBack("invalid_state");
  if (!code) return redirectBack("missing_params");

  try {
    // Exchange code for tokens
    const tokens = await exchangeGoogleCode(code);
    const email = await getGoogleUserEmail(tokens.access_token);
    const expiresAt = new Date(Date.now() + tokens.expires_in * 1000);
    const encrypted = encryptCalendarTokens({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? null,
    });

    // Store or update calendar connection
    await prisma.calendarConnection.upsert({
      where: {
        userId_provider_email: {
          userId,
          provider: "google",
          email,
        },
      },
      create: {
        userId,
        provider: "google",
        email,
        accessToken: encrypted.accessToken,
        refreshToken: encrypted.refreshToken,
        tokenExpiresAt: expiresAt,
        active: true,
      },
      update: {
        accessToken: encrypted.accessToken,
        ...(encrypted.refreshToken ? { refreshToken: encrypted.refreshToken } : {}),
        tokenExpiresAt: expiresAt,
        active: true,
      },
    });

    const response = NextResponse.redirect(`${appUrl}/dashboard/calendar?connected=google`);
    response.cookies.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/calendar/google/callback",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("Error handling Google OAuth callback:", error);
    return redirectBack("failed");
  }
}
