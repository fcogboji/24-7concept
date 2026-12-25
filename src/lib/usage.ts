import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sendPhoneQuotaAlertToOwner } from "@/lib/booking-emails";
import {
  allowancesForPlan,
  startOfUtcMonth,
  subscriptionIsActive,
  TRIAL_ALLOWANCES,
} from "@/lib/plan";
import { getLogger } from "@/lib/logger";

const log = getLogger("usage");

export type PhoneCallDecision =
  | { ok: true }
  | { ok: false; reason: "inactive" | "minutes" | "concurrency"; usedMinutes: number; limitMinutes: number; concurrent: number; concurrentLimit: number };

export type UsageSnapshot = {
  plan: string;
  trial: boolean;
  chatUsed: number;
  chatLimit: number;
  phoneMinutesUsed: number;
  phoneMinutesLimit: number;
  concurrent: number;
  concurrentLimit: number;
  phoneNumbersUsed: number;
  phoneNumbersIncluded: number;
  phoneNumbersExtra: number;
  openAiCostUsd: number;
  vapiCostUsd: number;
  phoneNumberCostUsd: number;
  estimatedProviderSpendUsd: number;
};

async function phoneMinutesUsedSince(userId: string, since: Date, excludeVapiCallId?: string): Promise<number> {
  const [completed, live] = await Promise.all([
    prisma.callSession.aggregate({
      where: {
        bot: { userId },
        startedAt: { gte: since },
        durationSec: { not: null },
        ...(excludeVapiCallId ? { NOT: { vapiCallId: excludeVapiCallId } } : {}),
      },
      _sum: { durationSec: true },
    }),
    prisma.callSession.count({
      where: {
        bot: { userId },
        startedAt: { gte: since },
        endedAt: null,
        status: { in: ["ringing", "queued", "in_progress", "in-progress"] },
        ...(excludeVapiCallId ? { NOT: { vapiCallId: excludeVapiCallId } } : {}),
      },
    }),
  ]);
  const completedMin = Math.ceil((completed._sum.durationSec ?? 0) / 60);
  // Count each *other* live call as at least 1 minute so a burst cannot sneak past the cap.
  return completedMin + live;
}

async function concurrentCalls(userId: string, excludeVapiCallId?: string): Promise<number> {
  return prisma.callSession.count({
    where: {
      bot: { userId },
      endedAt: null,
      status: { in: ["ringing", "queued", "in_progress", "in-progress"] },
      ...(excludeVapiCallId ? { NOT: { vapiCallId: excludeVapiCallId } } : {}),
    },
  });
}

export async function getWorkspaceUsage(userId: string): Promise<UsageSnapshot | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, subscriptionStatus: true, trialStartedAt: true, additionalPhoneLines: true },
  });
  if (!user) return null;
  const trial = user.subscriptionStatus === "trialing";
  const since = trial ? user.trialStartedAt ?? startOfUtcMonth() : startOfUtcMonth();
  const limits = allowancesForPlan(user.plan);
  const chatLimit = trial ? TRIAL_ALLOWANCES.chatMessages : limits.chatMessages;
  const phoneMinutesLimit = trial ? TRIAL_ALLOWANCES.phoneMinutes : limits.phoneMinutes;
  const [chatUsed, phoneMinutesUsed, concurrent, phoneNumbersUsed, openAiCost, vapiCost] = await Promise.all([
    prisma.message.count({
      where: {
        role: "user",
        createdAt: { gte: since },
        bot: { userId },
      },
    }),
    phoneMinutesUsedSince(userId, since),
    concurrentCalls(userId),
    prisma.phoneConfig.count({ where: { bot: { userId }, e164Number: { not: null } } }),
    prisma.providerUsage.aggregate({ where: { userId, provider: "openai", createdAt: { gte: startOfUtcMonth() } }, _sum: { costUsd: true } }),
    prisma.callSession.aggregate({ where: { bot: { userId }, startedAt: { gte: startOfUtcMonth() } }, _sum: { providerCostUsd: true } }),
  ]);
  const includedLines = user.plan === "starter" || user.plan === "pro" ? 1 : 0;
  const configuredNumberCost = Number(process.env.PHONE_NUMBER_MONTHLY_COST_USD || 1.15);
  const phoneNumberCostUsd = phoneNumbersUsed * (Number.isFinite(configuredNumberCost) && configuredNumberCost >= 0 ? configuredNumberCost : 1.15);
  const openAiCostUsd = openAiCost._sum.costUsd ?? 0;
  const vapiCostUsd = vapiCost._sum.providerCostUsd ?? 0;
  return {
    plan: user.plan,
    trial,
    chatUsed,
    chatLimit,
    phoneMinutesUsed,
    phoneMinutesLimit,
    concurrent,
    concurrentLimit: limits.concurrentCalls,
    phoneNumbersUsed,
    phoneNumbersIncluded: includedLines,
    phoneNumbersExtra: user.additionalPhoneLines,
    openAiCostUsd,
    vapiCostUsd,
    phoneNumberCostUsd,
    estimatedProviderSpendUsd: openAiCostUsd + vapiCostUsd + phoneNumberCostUsd,
  };
}

export async function canWorkspaceAcceptCall(
  userId: string,
  excludeVapiCallId?: string,
): Promise<PhoneCallDecision> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true, subscriptionStatus: true, trialStartedAt: true },
  });
  if (!user || !subscriptionIsActive(user.plan, user.subscriptionStatus)) {
    return {
      ok: false,
      reason: "inactive",
      usedMinutes: 0,
      limitMinutes: 0,
      concurrent: 0,
      concurrentLimit: 0,
    };
  }
  const trial = user.subscriptionStatus === "trialing";
  const limits = allowancesForPlan(user.plan);
  const phoneLimit = trial ? TRIAL_ALLOWANCES.phoneMinutes : limits.phoneMinutes;
  const since = trial ? user.trialStartedAt ?? startOfUtcMonth() : startOfUtcMonth();
  const [usedMinutes, concurrent] = await Promise.all([
    phoneMinutesUsedSince(userId, since, excludeVapiCallId),
    concurrentCalls(userId, excludeVapiCallId),
  ]);
  if (concurrent >= limits.concurrentCalls) {
    return {
      ok: false,
      reason: "concurrency",
      usedMinutes,
      limitMinutes: phoneLimit,
      concurrent,
      concurrentLimit: limits.concurrentCalls,
    };
  }
  if (usedMinutes >= phoneLimit) {
    return {
      ok: false,
      reason: "minutes",
      usedMinutes,
      limitMinutes: phoneLimit,
      concurrent,
      concurrentLimit: limits.concurrentCalls,
    };
  }
  return { ok: true };
}

export async function maybeNotifyPhoneQuota(userId: string): Promise<void> {
  try {
    const usage = await getWorkspaceUsage(userId);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!usage || !user?.email || usage.phoneMinutesLimit <= 0) return;

    const pct = Math.round((usage.phoneMinutesUsed / usage.phoneMinutesLimit) * 100);
    const level = pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
    if (!level) return;

    const action = `phone.quota.${level}`;
    const already = await prisma.auditLog.findFirst({
      where: {
        userId,
        action,
        createdAt: { gte: startOfUtcMonth() },
      },
      select: { id: true },
    });
    if (already) return;

    await logAudit({
      userId,
      action,
      resourceType: "usage",
      meta: {
        usedMinutes: usage.phoneMinutesUsed,
        limitMinutes: usage.phoneMinutesLimit,
      },
    });

    await sendPhoneQuotaAlertToOwner({
      ownerEmail: user.email,
      usedMinutes: usage.phoneMinutesUsed,
      limitMinutes: usage.phoneMinutesLimit,
      percent: Math.min(pct, 100),
    });
  } catch (e) {
    log.error("quota notify failed", e, { userId });
  }
}
