/** Convert Retry-After to whole seconds that can be represented as a browser deadline. */
export function retryAfterSeconds(header: string | null, now = Date.now()): number | null {
  const value = header?.trim();
  if (!value) return null;
  if (/^\d+$/u.test(value)) {
    const seconds = Number(value);
    return Number.isFinite(new Date(now + seconds * 1_000).getTime()) ? seconds : null;
  }

  // HTTP dates are in UTC, including the older asctime form that omits the zone.
  // Exclude bare numbers, fractions and offsets that Date.parse treats as dates.
  if (!/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*[ ,]/u.test(value)) return null;
  const expiresAt = Date.parse(value.endsWith(' GMT') ? value : value + ' GMT');
  return Number.isFinite(expiresAt) ? Math.max(0, Math.ceil((expiresAt - now) / 1_000)) : null;
}
