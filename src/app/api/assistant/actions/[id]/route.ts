import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateAppUser } from "@/lib/clerk-app-user";
import { prisma } from "@/lib/prisma";
import { sendAssistantActionEmail } from "@/lib/assistant-actions";
import { logAudit } from "@/lib/audit";
import { rateLimitAuth } from "@/lib/rate-limit";

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), subject: z.string().max(200).optional(), message: z.string().max(5000).optional() }),
  z.object({ action: z.literal("dismiss") }),
]);

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getOrCreateAppUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const limit = await rateLimitAuth(`assistant-action:${user.id}`, 20, 15 * 60 * 1000);
  if (!limit.ok) return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  const { id } = await params;
  const action = await prisma.assistantAction.findFirst({
    where: { id, userId: user.id },
    include: { bot: { select: { name: true } }, appointment: { select: { status: true, startTime: true } } },
  });
  if (!action) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (action.state !== "pending") return NextResponse.json({ error: "This item is no longer pending." }, { status: 409 });
  if (action.kind === "appointment_reminder" && action.appointment &&
      (action.appointment.status !== "confirmed" || action.appointment.startTime <= new Date())) {
    await prisma.assistantAction.updateMany({ where: { id, userId: user.id, state: "pending" }, data: { state: "dismissed" } });
    return NextResponse.json({ error: "This appointment has passed or is no longer confirmed." }, { status: 409 });
  }

  if (parsed.data.action === "dismiss") {
    const result = await prisma.assistantAction.updateMany({
      where: { id, userId: user.id, state: "pending" },
      data: { state: "dismissed", lastError: null },
    });
    if (!result.count) return NextResponse.json({ error: "This item is no longer pending." }, { status: 409 });
    return NextResponse.json({ ok: true });
  }

  const subject = parsed.data.subject?.trim() || action.subject;
  const message = parsed.data.message?.trim() || action.message;
  if (!action.recipient || !subject || !message) {
    return NextResponse.json({ error: "This item needs an email address, subject, and message before sending." }, { status: 400 });
  }

  const claimed = await prisma.assistantAction.updateMany({
    where: { id, userId: user.id, state: "pending" },
    data: { state: "sending", subject, message, lastError: null },
  });
  if (!claimed.count) return NextResponse.json({ error: "This item is no longer pending." }, { status: 409 });

  try {
    await sendAssistantActionEmail({ to: action.recipient, subject, message, botName: action.bot.name });
    await prisma.assistantAction.update({ where: { id }, data: { state: "sent", sentAt: new Date() } });
    if (action.leadId && (action.kind === "lead_followup" || action.kind === "lead_draft")) {
      await prisma.lead.updateMany({ where: { id: action.leadId }, data: { status: "followed_up" } });
    }
    await logAudit({ userId: user.id, action: "assistant_action.sent", resourceType: "assistant_action", resourceId: id, meta: { kind: action.kind } });
    return NextResponse.json({ ok: true });
  } catch {
    await prisma.assistantAction.update({ where: { id }, data: { state: "pending", lastError: "Email delivery failed. Review and try again." } });
    return NextResponse.json({ error: "Email delivery failed. The item is still in your queue." }, { status: 502 });
  }
}
