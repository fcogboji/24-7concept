import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type Entry = { count: number; resetAt: number };

const store = new Map<string, Entry>();
const authStore = new Map<string, Entry>();
const genericStore = new Map<string, Entry>();

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;

function isUpstashConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

/**
 * In serverless production each instance has its own in-memory counters,
 * so the memory fallback effectively multiplies every limit by the number of
 * warm instances. Refuse the request instead of silently letting it through.
 */
function assertDistributedLimiterInProd(): { ok: true } | { ok: false; retryAfter: number } | null {
  if (process.env.NODE_ENV !== "production") return null;
  if (isUpstashConfigured()) return null;
  return { ok: false, retryAfter: 60 };
}

let redisSingleton: Redis | null = null;
function getRedis(): Redis | null {
  if (!isUpstashConfigured()) return null;
  if (!redisSingleton) {
    redisSingleton = Redis.fromEnv();
  }
  return redisSingleton;
}

let chatRatelimit: Ratelimit | null = null;
function getChatRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!chatRatelimit) {
    chatRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(30, "60 s"),
      prefix: "faztino:rl:chat",
    });
  }
  return chatRatelimit;
}

/** 5 requests per 15 minutes — used by `rateLimitAuth` (e.g. admin verify-email). */
let auth15mRatelimit: Ratelimit | null = null;
function getAuth15mRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!auth15mRatelimit) {
    auth15mRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "15 m"),
      prefix: "faztino:rl:auth15",
    });
  }
  return auth15mRatelimit;
}

/** 3 requests per hour (resend verification). */
let auth1hRatelimit: Ratelimit | null = null;
function getAuth1hRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!auth1hRatelimit) {
    auth1hRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, "60 m"),
      prefix: "faztino:rl:auth60",
    });
  }
  return auth1hRatelimit;
}

/** Stripe checkout + billing portal (per signed-in user). */
let billingStripeRatelimit: Ratelimit | null = null;
function getBillingStripeRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!billingStripeRatelimit) {
    billingStripeRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(20, "1 h"),
      prefix: "faztino:rl:stripe",
    });
  }
  return billingStripeRatelimit;
}

/** Public GET /api/session (per IP) — widget session probe. */
let sessionProbeRatelimit: Ratelimit | null = null;
function getSessionProbeRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!sessionProbeRatelimit) {
    sessionProbeRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(120, "1 m"),
      prefix: "faztino:rl:session",
    });
  }
  return sessionProbeRatelimit;
}

/**
 * Per-bot global cap on /api/chat. The per-IP-per-bot limit alone would let
 * a botnet across many IPs drain one bot's monthly OpenAI quota in minutes.
 * 600 req/min per bot is generous for a real site (10 visitors talking
 * concurrently) while still bounding worst-case spend per bot.
 */
let chatBotGlobalRatelimit: Ratelimit | null = null;
function getChatBotGlobalRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!chatBotGlobalRatelimit) {
    chatBotGlobalRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(600, "60 s"),
      prefix: "faztino:rl:chatbot",
    });
  }
  return chatBotGlobalRatelimit;
}

/** Public demo assistant budget — keep unauthenticated traffic from opening a large AI bill. */
let demoBotGlobalRatelimit: Ratelimit | null = null;
function getDemoBotGlobalRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!demoBotGlobalRatelimit) {
    demoBotGlobalRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(60, "60 s"),
      prefix: "faztino:rl:demobot",
    });
  }
  return demoBotGlobalRatelimit;
}

/** POST /api/bots/[id]/train — crawl + embeddings (per bot). */
let trainRatelimit: Ratelimit | null = null;
function getTrainRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!trainRatelimit) {
    trainRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(8, "1 h"),
      prefix: "faztino:rl:train",
    });
  }
  return trainRatelimit;
}

/** POST /api/bots — new assistants (per user). */
let botCreateRatelimit: Ratelimit | null = null;
function getBotCreateRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!botCreateRatelimit) {
    botCreateRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(25, "1 h"),
      prefix: "faztino:rl:botcreate",
    });
  }
  return botCreateRatelimit;
}

function memoryRateLimitChat(key: string): { ok: true } | { ok: false; retryAfter: number } {
  const now = Date.now();
  let entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    entry = { count: 1, resetAt: now + WINDOW_MS };
    store.set(key, entry);
    return { ok: true };
  }

  if (entry.count >= MAX_PER_WINDOW) {
    return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  return { ok: true };
}

function memorySlidingWindow(
  map: Map<string, Entry>,
  key: string,
  max: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfter: number } {
  const now = Date.now();
  let entry = map.get(key);

  if (!entry || now > entry.resetAt) {
    entry = { count: 1, resetAt: now + windowMs };
    map.set(key, entry);
    return { ok: true };
  }

  if (entry.count >= max) {
    return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  return { ok: true };
}

function memoryRateLimitAuth(
  key: string,
  max: number,
  windowMs: number
): { ok: true } | { ok: false; retryAfter: number } {
  return memorySlidingWindow(authStore, key, max, windowMs);
}

/** Widget + API chat: 30 requests / minute per IP + bot. Uses Upstash when configured. */
export async function rateLimitChat(
  key: string
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const rl = getChatRatelimit();
  if (rl) {
    const { success, reset } = await rl.limit(key);
    if (!success) {
      const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
      return { ok: false, retryAfter };
    }
    return { ok: true };
  }
  const guard = assertDistributedLimiterInProd();
  if (guard) return guard;
  return memoryRateLimitChat(key);
}

/**
 * Auth-adjacent routes with configurable window (memory) or fixed presets (Upstash).
 * Known combos: 5/15m → shared limiter; 3/60m → hourly limiter.
 */
export async function rateLimitAuth(
  key: string,
  max: number,
  windowMs: number
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  if (max === 5 && windowMs === 15 * 60 * 1000) {
    const rl = getAuth15mRatelimit();
    if (rl) {
      const { success, reset } = await rl.limit(key);
      if (!success) {
        return { ok: false, retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
      }
      return { ok: true };
    }
  } else if (max === 3 && windowMs === 60 * 60 * 1000) {
    const rl = getAuth1hRatelimit();
    if (rl) {
      const { success, reset } = await rl.limit(key);
      if (!success) {
        return { ok: false, retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
      }
      return { ok: true };
    }
  }

  const guard = assertDistributedLimiterInProd();
  if (guard) return guard;
  return memoryRateLimitAuth(key, max, windowMs);
}

async function limitOrMemory(
  rl: Ratelimit | null,
  key: string,
  memoryMax: number,
  memoryWindowMs: number
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  if (rl) {
    const { success, reset } = await rl.limit(key);
    if (!success) {
      return { ok: false, retryAfter: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
    }
    return { ok: true };
  }
  const guard = assertDistributedLimiterInProd();
  if (guard) return guard;
  return memorySlidingWindow(genericStore, key, memoryMax, memoryWindowMs);
}

/** Checkout + customer portal (per app user id). */
export async function rateLimitStripeBilling(userId: string) {
  return limitOrMemory(getBillingStripeRatelimit(), `u:${userId}`, 20, 60 * 60 * 1000);
}

/** Anonymous session checks for the embed (per IP). */
export async function rateLimitSessionProbe(ip: string) {
  return limitOrMemory(getSessionProbeRatelimit(), `ip:${ip}`, 120, 60_000);
}

/** Training runs (crawl + embeddings) per bot. */
export async function rateLimitTrain(botId: string) {
  return limitOrMemory(getTrainRatelimit(), `b:${botId}`, 8, 60 * 60 * 1000);
}

/** Creating new bots per workspace. */
export async function rateLimitBotCreate(userId: string) {
  return limitOrMemory(getBotCreateRatelimit(), `u:${userId}`, 25, 60 * 60 * 1000);
}

/** Widget "call me" — 3/hour per IP (billable telephony). */
export async function rateLimitCallbackIp(ip: string) {
  return rateLimitAuth(`callback:${ip}`, 3, 60 * 60 * 1000);
}

let callbackBotRatelimit: Ratelimit | null = null;
function getCallbackBotRatelimit(): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;
  if (!callbackBotRatelimit) {
    callbackBotRatelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(30, "60 m"),
      prefix: "faztino:rl:callbackbot",
    });
  }
  return callbackBotRatelimit;
}

/** Widget "call me" — 30/hour per bot (bounds Twilio spend). */
export async function rateLimitCallbackBot(botId: string) {
  return limitOrMemory(getCallbackBotRatelimit(), `b:${botId}`, 30, 60 * 60 * 1000);
}

/** Global per-bot chat cap (across all IPs) — burst protection for OpenAI cost. */
export async function rateLimitChatBotGlobal(botId: string) {
  return limitOrMemory(getChatBotGlobalRatelimit(), `b:${botId}`, 600, 60_000);
}

export async function rateLimitDemoBotGlobal(botId: string) {
  return limitOrMemory(getDemoBotGlobalRatelimit(), `b:${botId}`, 60, 60_000);
}
