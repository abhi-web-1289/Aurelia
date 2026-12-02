import "server-only";

type Entry = {
  count: number;
  firstAttempt: number;
  blockedUntil: number;
};

const globalForLimiter = globalThis as unknown as {
  aureliaRateLimit?: Map<string, Entry>;
};

const buckets = (globalForLimiter.aureliaRateLimit ??= new Map<string, Entry>());

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const BLOCK_MS = 15 * 60 * 1000;

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry) return { allowed: true, retryAfterSeconds: 0 };

  if (entry.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.blockedUntil - now) / 1000),
    };
  }

  if (now - entry.firstAttempt > WINDOW_MS) {
    buckets.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailure(key: string): void {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || now - entry.firstAttempt > WINDOW_MS) {
    buckets.set(key, { count: 1, firstAttempt: now, blockedUntil: 0 });
    return;
  }

  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.blockedUntil = now + BLOCK_MS;
  }
}

export function clearFailures(key: string): void {
  buckets.delete(key);
}
