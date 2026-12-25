import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/email";

export function escapeActionHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendAssistantActionEmail(input: {
  to: string;
  subject: string;
  message: string;
  botName: string;
}): Promise<void> {
  const body = escapeActionHtml(input.message).replace(/\r?\n/g, "<br>");
  await sendTransactionalEmail({
    to: input.to,
    subject: input.subject,
    html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto"><div style="white-space:normal;line-height:1.6">${body}</div><p style="margin-top:24px;color:#777;font-size:13px">${escapeActionHtml(input.botName)}</p></div>`,
  });
}

export async function createAssistantAction(input: {
  userId: string;
  botId: string;
  kind: string;
  dedupeKey: string;
  title: string;
  recipient?: string | null;
  subject?: string | null;
  message?: string | null;
  scheduledFor?: Date | null;
  leadId?: string | null;
  appointmentId?: string | null;
  callSessionId?: string | null;
}) {
  return prisma.assistantAction.upsert({
    where: { dedupeKey: input.dedupeKey },
    create: {
      userId: input.userId,
      botId: input.botId,
      kind: input.kind,
      dedupeKey: input.dedupeKey,
      title: input.title,
      recipient: input.recipient ?? null,
      subject: input.subject ?? null,
      message: input.message ?? null,
      scheduledFor: input.scheduledFor ?? null,
      leadId: input.leadId ?? null,
      appointmentId: input.appointmentId ?? null,
      callSessionId: input.callSessionId ?? null,
    },
    update: {},
  });
}
