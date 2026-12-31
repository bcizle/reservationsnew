"use client";

import { useState } from "react";
import { cancellationLine, money, prettyDate } from "./format";

interface BookingView {
  bookingId: string;
  status: string;
  hotelName: string;
  hotelConfirmationCode: string;
  checkin: string;
  checkout: string;
  price: number;
  currency: string;
  guestName: string;
  refundable: boolean;
  freeCancelUntil?: string;
  canCancel: boolean;
  freeCancelOpen: boolean;
}

export default function MyBookingClient() {
  const [bookingId, setBookingId] = useState("");
  const [email, setEmail] = useState("");
  const [booking, setBooking] = useState<BookingView | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelMsg, setCancelMsg] = useState("");

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBooking(null);
    setCancelMsg("");
    try {
      const res = await fetch("/api/stays/lookup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bookingId, email }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setBooking(json.booking);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    if (!booking) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/stays/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bookingId: booking.bookingId, email, confirm: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setCancelMsg(
        `Cancelled. Refund: ${money(json.refundAmount, json.currency)}` +
          (json.cancellationFee > 0 ? `, cancellation fee: ${money(json.cancellationFee, json.currency)}.` : "."),
      );
      setBooking({ ...booking, status: json.status, canCancel: false });
      setConfirmCancel(false);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "We couldn't cancel the booking.");
    } finally {
      setBusy(false);
    }
  }

  const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-foreground";

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-2xl font-bold text-foreground">My booking</h1>
      <p className="mt-1 text-sm text-text-muted">Enter your booking ID and the email you booked with.</p>
      <form onSubmit={lookup} className="mt-6 space-y-3 rounded-2xl bg-white p-5 shadow-sm">
        <label className="block text-xs font-semibold text-text-muted">
          Booking ID
          <input required className={field} value={bookingId} onChange={(e) => setBookingId(e.target.value)} />
        </label>
        <label className="block text-xs font-semibold text-text-muted">
          Email
          <input required type="email" className={field} value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button type="submit" disabled={busy}
          className="w-full rounded-lg bg-primary px-4 py-2.5 font-semibold text-white hover:bg-primary-light disabled:opacity-60">
          {busy ? "Looking..." : "Find my booking"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}

      {booking && (
        <div className="mt-6 space-y-2 rounded-2xl bg-white p-5 text-sm shadow-sm">
          <p className="text-base font-semibold text-foreground">{booking.hotelName}</p>
          <p className="text-text-muted">
            {prettyDate(booking.checkin)} to {prettyDate(booking.checkout)} · {booking.guestName}
          </p>
          <p>Status: <strong>{booking.status}</strong></p>
          {booking.hotelConfirmationCode && <p>Hotel confirmation: {booking.hotelConfirmationCode}</p>}
          <p>Paid: {money(booking.price, booking.currency)}</p>
          <p className={booking.refundable ? "text-green-700" : "text-red-700"}>
            {cancellationLine(booking.refundable, booking.freeCancelUntil)}
          </p>
          {cancelMsg && <p className="font-semibold text-foreground">{cancelMsg}</p>}
          {booking.canCancel && !confirmCancel && (
            <button type="button" onClick={() => setConfirmCancel(true)}
              className="mt-2 rounded-lg border border-red-300 px-4 py-2 font-semibold text-red-700 hover:bg-red-50">
              Cancel booking
            </button>
          )}
          {confirmCancel && (
            <div className="mt-2 rounded-lg bg-red-50 p-3">
              <p className="text-red-800">
                {booking.freeCancelOpen
                  ? "Cancel this booking? This can't be undone."
                  : "The free cancellation window has passed, so a fee may apply. Cancel anyway? This can't be undone."}
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={cancel} disabled={busy}
                  className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-60">
                  Yes, cancel
                </button>
                <button type="button" onClick={() => setConfirmCancel(false)} className="rounded-lg px-4 py-2 text-text-muted">
                  Keep it
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
