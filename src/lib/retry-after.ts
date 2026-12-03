export interface RetryAfterOptions {
  now?: number;
  fallbackSeconds?: number;
  minSeconds?: number;
  maxSeconds?: number;
}

/** Parse an HTTP Retry-After value (delta-seconds or HTTP-date) and clamp it. */
export function parseRetryAfterSeconds(
  header: string | null,
  options: RetryAfterOptions = {}
): number {
  const {
    now = Date.now(),
    fallbackSeconds = 60,
    minSeconds = 0,
    maxSeconds = 900,
  } = options;
  const clamp = (seconds: number) =>
    Math.min(Math.max(Math.ceil(seconds), minSeconds), maxSeconds);

  if (header === null || header.trim() === "") return clamp(fallbackSeconds);

  const deltaSeconds = Number(header);
  if (Number.isFinite(deltaSeconds)) return clamp(deltaSeconds);

  const retryAt = Date.parse(header);
  if (!Number.isFinite(retryAt)) return clamp(fallbackSeconds);
  return clamp((retryAt - now) / 1000);
}
