import { NextResponse } from "next/server";
import { bookApi, dataApi, liteApiMode } from "@/lib/liteapi/client";
import { errorResponse } from "@/lib/liteapi/errors";
import { cancellationSummary, nightsBetween, payAtHotelForRates, payNowForRates, round2 } from "@/lib/liteapi/pricing";
import type { HotelDetails, Prebook } from "@/lib/liteapi/types";
import { isId } from "@/lib/liteapi/validate";

export const dynamic = "force-dynamic";

/**
 * Locks the chosen offer and opens a payment session with the LiteAPI
 * Payment SDK (Nuitée collects the card; we never see card data).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const offerId = body?.offerId;
  if (!isId(offerId, 4000)) return NextResponse.json({ error: "Pick a room first." }, { status: 400 });

  try {
    const res = await bookApi<{ data?: Prebook }>("/rates/prebook", {
      method: "POST",
      body: { offerId, usePaymentSdk: true },
    });
    const p = res?.data;
    if (!p?.prebookId || !p.secretKey || !p.transactionId) {
      return NextResponse.json({ error: "That rate is no longer available. Please search again." }, { status: 410 });
    }

    const rates = (p.roomTypes ?? []).flatMap((rt) => rt.rates ?? []);
    const payAtHotel = round2(payAtHotelForRates(rates));
    // prebook.price is what the guest is charged online.
    const payNow = round2(Number(p.price) || payNowForRates(rates));
    const policies = rates.map((r) => cancellationSummary(r.cancellationPolicies));
    const refundable = policies.length > 0 && policies.every((x) => x.refundable);

    let hotelName = "";
    try {
      const h = await dataApi<{ data?: HotelDetails }>("/data/hotel", {
        query: { hotelId: p.hotelId, timeout: 4 },
        revalidate: 86400,
      });
      hotelName = h?.data?.name ?? "";
    } catch {
      // name is nice to have
    }

    return NextResponse.json({
      prebookId: p.prebookId,
      transactionId: p.transactionId,
      secretKey: p.secretKey,
      paymentEnv: liteApiMode() === "live" ? "live" : "sandbox",
      hotelId: p.hotelId,
      hotelName,
      checkin: p.checkin,
      checkout: p.checkout,
      nights: nightsBetween(p.checkin, p.checkout),
      roomName: rates[0]?.name ?? "Room",
      boardName: rates[0]?.boardName ?? "Room only",
      currency: p.currency ?? "USD",
      payNow,
      payAtHotel,
      allInTotal: round2(payNow + payAtHotel),
      refundable,
      freeCancelUntil: refundable ? policies.map((x) => x.freeCancelUntil).filter(Boolean).sort()[0] : undefined,
      priceChangedPercent: p.priceDifferencePercent ?? 0,
      cancellationChanged: Boolean(p.cancellationChanged),
      termsAndConditions: p.termsAndConditions ?? "",
    });
  } catch (err) {
    return errorResponse(err, "We couldn't hold that room. Please search again.");
  }
}
