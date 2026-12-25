import { redirect } from "next/navigation";
import { getOrCreateAppUser } from "@/lib/clerk-app-user";
import { prisma } from "@/lib/prisma";
import { DashboardPageHeader } from "@/components/dashboard/dashboard-page-header";
import { AssistantSettings } from "./assistant-settings";
import { ActionQueue } from "./action-queue";

export default async function AssistantPage() {
  const user = await getOrCreateAppUser();
  if (!user) redirect("/login");
  const [settings, actions] = await Promise.all([
    prisma.assistantSettings.findUnique({ where: { userId: user.id } }),
    prisma.assistantAction.findMany({
      where: { userId: user.id, state: "pending" },
      include: { bot: { select: { name: true } } },
      orderBy: [{ createdAt: "desc" }],
      take: 100,
    }),
  ]);

  return (
    <div>
      <DashboardPageHeader title="Receptionist assistant" subtitle="Review follow-ups and set when reminders enter your queue." />
      <AssistantSettings initial={{
        appointmentReminders: settings?.appointmentReminders ?? true,
        appointmentReminderHours: settings?.appointmentReminderHours ?? 24,
        leadFollowUps: settings?.leadFollowUps ?? true,
        leadFollowUpHours: settings?.leadFollowUpHours ?? 24,
      }} />
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Approval queue</h2>
        <ActionQueue initial={actions.map((action) => ({
          id: action.id,
          title: action.title,
          kind: action.kind,
          recipient: action.recipient,
          subject: action.subject,
          message: action.message,
          botName: action.bot.name,
          createdAt: action.createdAt.toISOString(),
          lastError: action.lastError,
        }))} />
      </section>
    </div>
  );
}
