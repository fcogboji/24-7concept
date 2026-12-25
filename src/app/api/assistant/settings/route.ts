import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateAppUser } from "@/lib/clerk-app-user";
import { prisma } from "@/lib/prisma";

const settingsSchema = z.object({
  appointmentReminders: z.boolean(),
  appointmentReminderHours: z.number().int().min(1).max(720),
  leadFollowUps: z.boolean(),
  leadFollowUpHours: z.number().int().min(1).max(720),
});

export async function PATCH(req: NextRequest) {
  const user = await getOrCreateAppUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = settingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid settings" }, { status: 400 });

  const settings = await prisma.assistantSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...parsed.data },
    update: parsed.data,
  });
  return NextResponse.json({ settings });
}
