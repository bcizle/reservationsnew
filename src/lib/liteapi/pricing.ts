import type { CancellationPolicies, OfferView, Rate, RoomType } from "./types";

/**
 * Price display rules (FTC Rule on Unfair or Deceptive Fees, 16 CFR 464,
 * and Expedia/LiteAPI display guidance):
 * - Show the all-in total first: what the guest pays online plus any
 *   mandatory fee the hotel collects at the property.
 * - Break out "pay now" and "pay at hotel" so nothing appears later.
 * - Show the cancellation policy beside every rate.
 */

export function nightsBetween(checkin: string, checkout: string): number {
  const a = Date.parse(checkin + "T00:00:00Z");
  const b = Date.parse(checkout + "T00:00:00Z");
  return Math.max(1, Math.round((b - a) / 86_400_000));
}

function sum(values: { amount: number }[] | undefined | null): number {
  return (values ?? []).reduce((acc, v) => acc + (Number(v.amount) || 0), 0);
}

export function payNowForRates(rates: Rate[]): number {
  return rates.reduce((acc, r) => acc + sum(r.retailRate?.total), 0);
}

export function payAtHotelForRates(rates: Rate[]): number {
  return rates.reduce(
    (acc, r) => acc + sum((r.retailRate?.taxesAndFees ?? []).filter((t) => t && t.included === false)),
    0,
  );
}

export function cancellationSummary(p?: CancellationPolicies): {
  refundable: boolean;
  freeCancelUntil?: string;
} {
  const refundable = p?.refundableTag === "RFN";
  if (!refundable) return { refundable: false };
  // The earliest penalty time is when free cancellation ends.
  const times = (p?.cancelPolicyInfos ?? [])
    .map((i) => i.cancelTime)
    .filter(Boolean)
    .sort();
  return { refundable: true, freeCancelUntil: times[0] };
}

export function toOfferViews(roomTypes: RoomType[], nights: number): OfferView[] {
  const views: OfferView[] = [];
  for (const rt of roomTypes ?? []) {
    const rates = rt.rates ?? [];
    if (!rates.length || !rt.offerId) continue;
    const first = rates[0];
    const currency = first.retailRate?.total?.[0]?.currency ?? "USD";
    const payNow = round2(payNowForRates(rates));
    const payAtHotel = round2(payAtHotelForRates(rates));
    // A multi-room offer is only refundable if every room is.
    const policies = rates.map((r) => cancellationSummary(r.cancellationPolicies));
    const refundable = policies.every((p) => p.refundable);
    const freeCancelUntil = refundable
      ? policies.map((p) => p.freeCancelUntil).filter(Boolean).sort()[0]
      : undefined;
    views.push({
      offerId: rt.offerId,
      roomName: first.name,
      boardName: first.boardName ?? "Room only",
      refundable,
      freeCancelUntil,
      payNow,
      payAtHotel,
      allInTotal: round2(payNow + payAtHotel),
      currency,
      nights,
    });
  }
  return views.sort((a, b) => a.allInTotal - b.allInTotal);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatMoney(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}
