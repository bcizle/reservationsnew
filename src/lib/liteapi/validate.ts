/** Small input checks for the direct-booking API routes. */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(s: unknown): s is string {
  return typeof s === "string" && DATE_RE.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
}

export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Valid stay: check-in today or later, 1 to 30 nights, within ~500 days. */
export function validStay(checkin: unknown, checkout: unknown): string | null {
  if (!isIsoDate(checkin) || !isIsoDate(checkout)) return "Pick check-in and check-out dates.";
  if (checkin < todayUtc()) return "Check-in can't be in the past.";
  const nights = (Date.parse(checkout) - Date.parse(checkin)) / 86_400_000;
  if (nights < 1) return "Check-out must be after check-in.";
  if (nights > 30) return "Stays are limited to 30 nights.";
  if ((Date.parse(checkin) - Date.now()) / 86_400_000 > 500) return "That date is too far ahead.";
  return null;
}

export function isId(s: unknown, max = 200): s is string {
  return typeof s === "string" && s.length > 0 && s.length <= max && /^[A-Za-z0-9_\-.:=+/]+$/.test(s);
}

export function cleanText(s: unknown, max: number): string {
  return typeof s === "string" ? s.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "";
}

export function isEmail(s: unknown): s is string {
  return typeof s === "string" && s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}
