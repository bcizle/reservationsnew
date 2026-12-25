import { NextResponse } from "next/server";
import { bookingView, getBooking, ownsBooking } from "@/lib/liteapi/bookings";
import { LiteApiError } from "@/lib/liteapi/client";
import { errorResponse } from "@/lib/liteapi/errors";
import { isEmail, isId } from "@/lib/liteapi/validate";

export const dynamic = "force-dynamic";

const NOT_FOUND = "We couldn't find a booking with that ID and email.";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const bookingId = typeof body?.bookingId === "string" ? body.bookingId.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!isId(bookingId, 60) || !isEmail(email)) {
    return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
  }
  try {
    const b = await getBooking(bookingId);
    if (!ownsBooking(b, email)) return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
    return NextResponse.json({ booking: bookingView(b) });
  } catch (err) {
    if (err instanceof LiteApiError && (err.status === 404 || err.status === 400)) {
      return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
    }
    return errorResponse(err);
  }
}
