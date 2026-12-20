import { NextResponse } from "next/server";
import { getOrCreateAppUser } from "@/lib/clerk-app-user";
import { getGoogleAuthUrl } from "@/lib/google-calendar";
import { calendarOAuthStateCookieName, createCalendarOAuthState } from "@/lib/calendar-oauth-state";

/**
 * Initiate Google Calendar OAuth flow
 */
export async function GET() {
  const appUser = await getOrCreateAppUser();
  if (!appUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const state = createCalendarOAuthState(appUser.id, "google");
    const response = NextResponse.redirect(getGoogleAuthUrl(state));
    response.cookies.set(calendarOAuthStateCookieName("google"), state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/calendar/google/callback",
      maxAge: 10 * 60,
    });
    return response;
  } catch (error) {
    console.error("Error initiating Google OAuth:", error);
    return NextResponse.json(
      { error: "Calendar sync not configured" },
      { status: 500 }
    );
  }
}
