type Bucket = { count: number; resetAt: number };

declare global {
  // eslint-disable-next-line no-var
  var __askRevantageRateLimits: Map<string, Bucket> | undefined;
}

const buckets = globalThis.__askRevantageRateLimits || new Map<string, Bucket>();
globalThis.__askRevantageRateLimits = buckets;

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

export function enforceRateLimit(request: Request, scope: string, limit: number, windowMs: number) {
  const now = Date.now();
  const key = `${scope}:${clientKey(request)}`;
  const current = buckets.get(key);
  const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + windowMs } : current;
  bucket.count += 1;
  buckets.set(key, bucket);
  if (buckets.size > 5000) {
    for (const [entry, value] of buckets) if (value.resetAt <= now) buckets.delete(entry);
  }
  return {
    allowed: bucket.count <= limit,
    remaining: Math.max(0, limit - bucket.count),
    resetAt: bucket.resetAt,
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

export function rateLimitHeaders(result: ReturnType<typeof enforceRateLimit>) {
  return {
    "x-ratelimit-remaining": String(result.remaining),
    "x-ratelimit-reset": new Date(result.resetAt).toISOString(),
    ...(result.allowed ? {} : { "retry-after": String(result.retryAfterSeconds) }),
  };
}
