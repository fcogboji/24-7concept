import { prisma } from "@/lib/prisma";
import { getLogger } from "@/lib/logger";

const log = getLogger("provider-cost");

function openAiCost(model: string, inputTokens: number, outputTokens: number): number | null {
  const inputOverride = Number(process.env.OPENAI_INPUT_USD_PER_1M);
  const outputOverride = Number(process.env.OPENAI_OUTPUT_USD_PER_1M);
  if (Number.isFinite(inputOverride) && inputOverride >= 0 && Number.isFinite(outputOverride) && outputOverride >= 0) {
    return (inputTokens * inputOverride + outputTokens * outputOverride) / 1_000_000;
  }
  if (model === "text-embedding-3-small") return (inputTokens * 0.02) / 1_000_000;
  if (model === "gpt-4o-mini") return (inputTokens * 0.15 + outputTokens * 0.6) / 1_000_000;
  return null;
}

export async function recordOpenAIUsage(input: {
  userId: string;
  botId?: string;
  feature: string;
  model: string;
  inputTokens: number;
  outputTokens?: number;
}): Promise<void> {
  const outputTokens = input.outputTokens ?? 0;
  if (input.inputTokens <= 0 && outputTokens <= 0) return;
  try {
    await prisma.providerUsage.create({
      data: {
        userId: input.userId,
        botId: input.botId,
        provider: "openai",
        model: input.model,
        feature: input.feature,
        inputTokens: input.inputTokens,
        outputTokens,
        costUsd: openAiCost(input.model, input.inputTokens, outputTokens),
      },
    });
  } catch (error) {
    log.error("Could not save provider usage", error, { userId: input.userId, feature: input.feature });
  }
}
