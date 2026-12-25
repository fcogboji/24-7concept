import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAssistantAction } from "@/lib/assistant-actions";
import { getLogger } from "@/lib/logger";

const log = getLogger("cron.assistant-actions");
export const runtime = "nodejs";

function authorised(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  return req.headers.get("authorization") === `Bearer ${secret}` || req.nextUrl.searchParams.get("token") === secret;
}

function appointmentDate(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "short", timeZone: timezone }).format(date);
  } catch {
    return date.toISOString();
  }
}

export async function GET(req: NextRequest) {
  if (!authorised(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const now = new Date();
  const stats = { appointmentsQueued: 0, leadsQueued: 0, missedCallsQueued: 0 };

  try {
    const appointments = await prisma.appointment.findMany({
      where: { status: "confirmed", startTime: { gt: now, lte: new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000) } },
      include: { service: { select: { name: true } }, bot: { select: { id: true, name: true, userId: true, user: { select: { assistantSettings: true } } } } },
      take: 2000,
    });
    for (const appointment of appointments) {
      const settings = appointment.bot.user.assistantSettings;
      if (settings?.appointmentReminders === false) continue;
      const hours = settings?.appointmentReminderHours ?? 24;
      const dueAt = new Date(appointment.startTime.getTime() - hours * 60 * 60 * 1000);
      if (dueAt > now || dueAt < new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)) continue;
      const when = appointmentDate(appointment.startTime, appointment.timezone);
      await createAssistantAction({
        userId: appointment.bot.userId,
        botId: appointment.botId,
        appointmentId: appointment.id,
        kind: "appointment_reminder",
        dedupeKey: `appointment-reminder:${appointment.id}`,
        title: `Appointment reminder for ${appointment.name}`,
        recipient: appointment.email,
        subject: `Reminder: your appointment with ${appointment.bot.name}`,
        message: `Hi ${appointment.name},\n\nThis is a reminder about your upcoming appointment with ${appointment.bot.name}${appointment.service?.name ? ` for ${appointment.service.name}` : ""} on ${when}.\n\nIf you need to change or cancel, please contact the business directly.`,
        scheduledFor: dueAt,
      });
      stats.appointmentsQueued++;
    }

    const leads = await prisma.lead.findMany({
      where: { status: "new", createdAt: { gte: new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000), lte: now } },
      include: { bot: { select: { id: true, name: true, userId: true, user: { select: { assistantSettings: true } } } } },
      take: 2000,
    });
    for (const lead of leads) {
      const settings = lead.bot.user.assistantSettings;
      if (settings?.leadFollowUps === false) continue;
      const hours = settings?.leadFollowUpHours ?? 24;
      const dueAt = new Date(lead.createdAt.getTime() + hours * 60 * 60 * 1000);
      if (dueAt > now) continue;
      await createAssistantAction({
        userId: lead.bot.userId,
        botId: lead.botId,
        leadId: lead.id,
        kind: "lead_followup",
        dedupeKey: `lead-reminder:${lead.id}`,
        title: `Follow up with ${lead.name || lead.email}`,
        recipient: lead.email,
        subject: `Following up from ${lead.bot.name}`,
        message: `Hi${lead.name ? ` ${lead.name}` : ""},\n\nThanks for reaching out to ${lead.bot.name}. I wanted to check whether you still need help with your enquiry. Reply to this email and we’ll be happy to help.\n\nBest regards,\n${lead.bot.name}`,
        scheduledFor: dueAt,
      });
      stats.leadsQueued++;
    }

    const missedCalls = await prisma.callSession.findMany({
      where: { direction: "inbound", status: "no_answer", endedAt: { gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), lte: now } },
      include: { bot: { select: { id: true, name: true, userId: true } } },
      take: 1000,
    });
    for (const call of missedCalls) {
      const lead = call.leadId
        ? await prisma.lead.findFirst({ where: { id: call.leadId, botId: call.botId }, select: { id: true, email: true, name: true } })
        : call.fromNumber
          ? await prisma.lead.findFirst({ where: { botId: call.botId, phone: call.fromNumber }, select: { id: true, email: true, name: true } })
          : null;
      const summary = call.summary?.trim();
      const context = summary ? `Your call was about: ${summary}` : "We weren’t able to speak with you when you called.";
      const message = `Hi${lead?.name ? ` ${lead.name}` : ""},\n\nSorry we missed your call to ${call.bot.name}. ${context} Please reply to this email or call us back when convenient.\n\nBest regards,\n${call.bot.name}`;
      await createAssistantAction({
        userId: call.bot.userId,
        botId: call.botId,
        leadId: lead?.id,
        callSessionId: call.id,
        kind: "missed_call",
        dedupeKey: `missed-call:${call.id}`,
        title: `Return missed call${call.fromNumber ? ` from ${call.fromNumber}` : ""}`,
        recipient: lead?.email ?? null,
        subject: lead?.email ? `Following up on your call to ${call.bot.name}` : null,
        message,
        scheduledFor: call.endedAt,
      });
      stats.missedCallsQueued++;
    }

    log.info("assistant actions queued", stats);
    return NextResponse.json({ ok: true, ...stats });
  } catch (error) {
    log.error("assistant action generation failed", error, stats);
    return NextResponse.json({ error: "Assistant actions could not be generated." }, { status: 500 });
  }
}
