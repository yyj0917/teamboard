export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  resetAt: Date;
};

export async function checkRateLimit(
  _key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  return {
    ok: true,
    remaining: limit,
    resetAt: new Date(Date.now() + windowMs),
  };
}
