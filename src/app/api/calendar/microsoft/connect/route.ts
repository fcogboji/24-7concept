import { NextResponse } from "next/server";
import { getOrCreateAppUser } from "@/lib/clerk-app-user";
import { getMicrosoftAuthUrl } from "@/lib/microsoft-calendar";
import { calendarOAuthStateCookieName, createCalendarOAuthState } from "@/lib/calendar-oauth-state";

/**
 * Initiate Microsoft Calendar OAuth flow
 */
export async function GET() {
  const appUser = await getOrCreateAppUser();
  if (!appUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const state = createCalendarOAuthState(appUser.id, "microsoft");
    const response = NextResponse.redirect(getMicrosoftAuthUrl(state));
    response.cookies.set(calendarOAuthStateCookieName("microsoft"), state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/api/calendar/microsoft/callback",
      maxAge: 10 * 60,
    });
    return response;
  } catch (error) {
    console.error("Error initiating Microsoft OAuth:", error);
    return NextResponse.json(
      { error: "Calendar sync not configured" },
      { status: 500 }
    );
  }
}
