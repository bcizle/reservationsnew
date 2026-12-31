/** Browser-safe display helpers for the direct-booking pages. */

export function money(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount || 0);
}

export function prettyDate(iso: string): string {
  const d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function prettyDateTime(s: string): string {
  const d = new Date(s.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function cancellationLine(refundable: boolean, freeCancelUntil?: string): string {
  if (!refundable) return "Non-refundable: no refund if you cancel or change.";
  if (freeCancelUntil) return `Free cancellation until ${prettyDateTime(freeCancelUntil)}. Fees apply after that.`;
  return "Refundable. Cancellation terms are shown at checkout.";
}

export function track(event: string, params: Record<string, unknown>) {
  const w = window as Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === "function") w.gtag("event", event, params);
  else if (Array.isArray(w.dataLayer)) w.dataLayer.push({ event, ...params });
}

export function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
