import { getOpenAI } from "@/lib/openai";
import { recordOpenAIUsage } from "@/lib/provider-cost";

export async function createEmbedding(
  text: string,
  context?: { userId: string; botId?: string; feature: string },
): Promise<number[]> {
  const openai = getOpenAI();
  const res = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text.slice(0, 8000),
  });
  if (context) {
    void recordOpenAIUsage({
      ...context,
      model: "text-embedding-3-small",
      inputTokens: res.usage?.prompt_tokens ?? 0,
    });
  }
  return res.data[0].embedding as number[];
}
