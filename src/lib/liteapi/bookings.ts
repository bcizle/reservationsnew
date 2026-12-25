import { bookApi } from "./client";
import { cancellationSummary } from "./pricing";
import type { Booking } from "./types";

export async function getBooking(bookingId: string): Promise<Booking | undefined> {
  const res = await bookApi<{ data?: Booking }>(`/bookings/${encodeURIComponent(bookingId)}`);
  return res?.data;
}

/** Only show a booking to someone who knows its ID and the holder's email. */
export function ownsBooking(b: Booking | undefined, email: string): b is Booking {
  const held = b?.holder?.email?.trim().toLowerCase();
  return Boolean(held) && held === email.trim().toLowerCase();
}

export function bookingView(b: Booking) {
  const c = cancellationSummary(b.cancellationPolicies);
  const cancelled = /CANCEL/i.test(b.status);
  const freeCancelOpen =
    c.refundable && (!c.freeCancelUntil || Date.parse(c.freeCancelUntil) > Date.now());
  return {
    bookingId: b.bookingId,
    status: b.status,
    hotelName: b.hotel?.name ?? "",
    hotelConfirmationCode: b.hotelConfirmationCode ?? "",
    checkin: b.checkin,
    checkout: b.checkout,
    price: b.price,
    currency: b.currency,
    guestName: [b.holder?.firstName, b.holder?.lastName].filter(Boolean).join(" "),
    refundable: c.refundable,
    freeCancelUntil: c.freeCancelUntil,
    canCancel: !cancelled && c.refundable,
    freeCancelOpen,
  };
}
