import { NextResponse } from "next/server";
import { bookApi } from "@/lib/liteapi/client";
import { errorResponse } from "@/lib/liteapi/errors";
import type { Booking } from "@/lib/liteapi/types";
import { cleanText, isEmail, isId } from "@/lib/liteapi/validate";

export const dynamic = "force-dynamic";

/**
 * Final step after the guest pays in the LiteAPI Payment SDK. LiteAPI checks
 * the transaction itself, so a made-up transactionId cannot create a booking.
 * clientReference makes a repeat call (page refresh) safe.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { prebookId, transactionId } = body ?? {};
  const holder = body?.holder ?? {};
  const firstName = cleanText(holder.firstName, 60);
  const lastName = cleanText(holder.lastName, 60);
  const email = cleanText(holder.email, 254);
  const phone = cleanText(holder.phone, 30);
  const remarks = cleanText(body?.remarks, 500);

  if (!isId(prebookId, 100) || !isId(transactionId, 200)) {
    return NextResponse.json({ error: "Missing payment details." }, { status: 400 });
  }
  if (!firstName || !lastName || !isEmail(email) || !phone) {
    return NextResponse.json({ error: "Guest details are incomplete." }, { status: 400 });
  }

  try {
    const res = await bookApi<{ data?: Booking }>("/rates/book", {
      method: "POST",
      body: {
        prebookId,
        clientReference: `rn-${prebookId}`,
        holder: { firstName, lastName, email, phone },
        guests: [
          {
            occupancyNumber: 1,
            firstName,
            lastName,
            email,
            phone,
            ...(remarks ? { remarks } : {}),
          },
        ],
        payment: { method: "TRANSACTION_ID", transactionId },
      },
    });
    const b = res?.data;
    if (!b?.bookingId) {
      return NextResponse.json({ error: "We couldn't confirm the booking." }, { status: 502 });
    }
    return NextResponse.json({
      bookingId: b.bookingId,
      status: b.status,
      hotelName: b.hotel?.name ?? "",
      checkin: b.checkin,
      checkout: b.checkout,
      price: b.price,
      currency: b.currency,
      email,
    });
  } catch (err) {
    return errorResponse(err, "We couldn't confirm the booking. You have not been booked yet.");
  }
}
