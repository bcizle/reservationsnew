import { NextResponse } from "next/server";
import { bookApi } from "@/lib/liteapi/client";
import { bookingView, getBooking, ownsBooking } from "@/lib/liteapi/bookings";
import { errorResponse } from "@/lib/liteapi/errors";
import { isEmail, isId } from "@/lib/liteapi/validate";

export const dynamic = "force-dynamic";

interface CancelResult {
  bookingId: string;
  status: string;
  cancellation_fee?: number;
  refund_amount?: number;
  currency: string;
}

/** Guest-initiated cancel. The guest must have confirmed in the UI first. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const bookingId = typeof body?.bookingId === "string" ? body.bookingId.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!isId(bookingId, 60) || !isEmail(email) || body?.confirm !== true) {
    return NextResponse.json({ error: "Missing details." }, { status: 400 });
  }
  try {
    const b = await getBooking(bookingId);
    if (!ownsBooking(b, email)) {
      return NextResponse.json({ error: "We couldn't find that booking." }, { status: 404 });
    }
    if (!bookingView(b).canCancel) {
      return NextResponse.json({ error: "This booking can't be cancelled online." }, { status: 400 });
    }
    const res = await bookApi<{ data?: CancelResult }>(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: "PUT",
    });
    const r = res?.data;
    return NextResponse.json({
      status: r?.status ?? "CANCELLED",
      cancellationFee: r?.cancellation_fee ?? 0,
      refundAmount: r?.refund_amount ?? 0,
      currency: r?.currency ?? b.currency,
    });
  } catch (err) {
    return errorResponse(err, "We couldn't cancel the booking. Please contact us.");
  }
}
