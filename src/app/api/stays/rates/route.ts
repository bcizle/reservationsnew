import { NextResponse } from "next/server";
import { dataApi } from "@/lib/liteapi/client";
import { errorResponse } from "@/lib/liteapi/errors";
import { nightsBetween, toOfferViews } from "@/lib/liteapi/pricing";
import type { HotelRates } from "@/lib/liteapi/types";
import { isId, validStay } from "@/lib/liteapi/validate";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { hotelId, checkin, checkout } = body ?? {};
  const adults = Math.min(Math.max(Number(body?.adults) || 2, 1), 8);
  const children: number[] = Array.isArray(body?.children)
    ? body.children.slice(0, 6).map((a: unknown) => Math.min(Math.max(Number(a) || 0, 0), 17))
    : [];

  if (!isId(hotelId, 40)) return NextResponse.json({ error: "Unknown hotel." }, { status: 400 });
  const stayError = validStay(checkin, checkout);
  if (stayError) return NextResponse.json({ error: stayError }, { status: 400 });

  const margin = process.env.LITEAPI_MARGIN ? Number(process.env.LITEAPI_MARGIN) : undefined;

  try {
    const res = await dataApi<{ data?: HotelRates[] }>("/hotels/rates", {
      method: "POST",
      body: {
        hotelIds: [hotelId],
        checkin,
        checkout,
        occupancies: [{ adults, children }],
        currency: "USD",
        guestNationality: "US",
        timeout: 8,
        roomMapping: true,
        ...(Number.isFinite(margin) ? { margin } : {}),
      },
    });
    const hotel = res?.data?.find((h) => h.hotelId === hotelId);
    const offers = toOfferViews(hotel?.roomTypes ?? [], nightsBetween(checkin, checkout));
    return NextResponse.json({ offers });
  } catch (err) {
    return errorResponse(err, "We couldn't load prices right now. Please try again.");
  }
}
