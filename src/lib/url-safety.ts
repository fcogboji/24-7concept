import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/** Opt-in via ALLOW_LOCAL_TRAINING_URL=1 or true in .env (local / staging only). */
export function isLocalTrainingUrlAllowed(): boolean {
  const v = process.env.ALLOW_LOCAL_TRAINING_URL?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

export type UrlSafetyOptions = {
  /**
   * When true, allows http(s)://localhost, 127.0.0.1, and *.localhost for dev-only training.
   * Set via ALLOW_LOCAL_TRAINING_URL=1 in .env — never enable in production.
   */
  allowLocalhost?: boolean;
};

/**
 * Reduces SSRF risk when the server fetches user-supplied URLs (e.g. training crawl).
 * Not a substitute for network egress controls — block obvious private/link-local targets.
 */
function isBlockedIpv4(address: string): boolean {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 2)) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 88 && parts[2] === 99) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51) ||
    (a === 203 && b === 0 && parts[2] === 113) ||
    a >= 224
  );
}

function isBlockedIpv6(address: string): boolean {
  const value = address.toLowerCase().split("%")[0];
  if (value.startsWith("::ffff:") || value.startsWith("64:ff9b:") || value.startsWith("2002:") || value.startsWith("2001:0:")) {
    return true;
  }
  const sections = value.split("::");
  if (sections.length > 2) return true;
  const left = sections[0] ? sections[0].split(":") : [];
  const right = sections.length === 2 && sections[1] ? sections[1].split(":") : [];
  const groups = sections.length === 1
    ? left
    : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  if (groups.length !== 8) return true;
  const nums = groups.map((group) => Number.parseInt(group || "0", 16));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 0xffff)) return true;
  const first = nums[0];
  return (
    nums.every((n) => n === 0) ||
    (nums.slice(0, 7).every((n) => n === 0) && nums[7] === 1) ||
    (first & 0xfe00) === 0xfc00 || // unique local
    (first & 0xffc0) === 0xfe80 || // link local
    (first & 0xffc0) === 0xfec0 || // deprecated site local
    (first & 0xff00) === 0xff00 || // multicast
    (first === 0x2001 && nums[1] === 0x0db8) // documentation range
  );
}

function isBlockedAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return isBlockedIpv4(address);
  if (version === 6) return isBlockedIpv6(address);
  return true;
}

export async function assertUrlSafeForServerFetch(raw: string, options?: UrlSafetyOptions): Promise<void> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https URLs are allowed");
  }
  if (url.username || url.password) {
    throw new Error("URLs with embedded credentials are not allowed");
  }

  const host = url.hostname.toLowerCase();

  const allowLocal = Boolean(options?.allowLocalhost);
  const isLoopbackHost =
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "127.0.0.1" ||
    host === "[::1]";
  const isUnspecifiedHost = host === "0.0.0.0" || host === "[::]";

  if (isLoopbackHost && !allowLocal) {
    throw new Error(
      "That hostname is not allowed (use a public URL, or set ALLOW_LOCAL_TRAINING_URL=1 in .env for local testing only)"
    );
  }
  if (isUnspecifiedHost) {
    throw new Error("That hostname is not allowed");
  }

  const lookupHost = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (isIP(lookupHost)) {
    if (isBlockedAddress(lookupHost) && !(allowLocal && (isLoopbackHost || lookupHost === "::1"))) {
      throw new Error("Private, loopback, or reserved network addresses are not allowed");
    }
    return;
  }

  let addresses: { address: string; family: number }[];
  try {
    addresses = await lookup(lookupHost, { all: true, verbatim: true });
  } catch {
    throw new Error("Hostname could not be resolved safely");
  }
  if (!addresses.length || addresses.some(({ address }) =>
    isBlockedAddress(address) && !(allowLocal && (address === "127.0.0.1" || address === "::1"))
  )) {
    throw new Error("Hostname resolves to a private, loopback, or reserved network address");
  }
}

/**
 * Safe href for visitor-supplied page URLs in emails and the dashboard.
 * Allows only http(s) with no credentials. Returns null if the value must not be linked.
 */
export function safeHttpUrlForDisplay(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.href.length > 2000) return null;
  return url.href;
}
