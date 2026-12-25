"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { checkoutStorageKey } from "./CheckoutClient";
import { money, prettyDate, track } from "./format";

interface Confirmed {
  bookingId: string;
  status: string;
  hotelName: string;
  checkin: string;
  checkout: string;
  price: number;
  currency: string;
  email: string;
}

export default function CompleteClient() {
  const params = useSearchParams();
  const prebookId = params.get("pid") ?? "";
  const transactionId = params.get("tid") ?? "";
  const started = useRef(false);
  const [booking, setBooking] = useState<Confirmed | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const doneKey = `rn-booked-${prebookId}`;
    const already = sessionStorage.getItem(doneKey);
    if (already) {
      setBooking(JSON.parse(already));
      return;
    }
    const saved = sessionStorage.getItem(checkoutStorageKey(prebookId));
    if (!prebookId || !transactionId || !saved) {
      setError(
        `We couldn't find your checkout in this browser. If you were charged, contact us with reference ${prebookId || "unknown"} and we'll sort it out.`,
      );
      return;
    }
    const { guest } = JSON.parse(saved);
    (async () => {
      try {
        const res = await fetch("/api/stays/book", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ prebookId, transactionId, holder: guest, remarks: guest?.remarks }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "We couldn't confirm the booking.");
        sessionStorage.setItem(doneKey, JSON.stringify(json));
        sessionStorage.removeItem(checkoutStorageKey(prebookId));
        setBooking(json);
        track("purchase", { transaction_id: json.bookingId, value: json.price, currency: json.currency });
      } catch (err) {
        setError(
          `${err instanceof Error ? err.message : "We couldn't confirm the booking."} Reference: ${prebookId}.`,
        );
      }
    })();
  }, [prebookId, transactionId]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-foreground">Booking not confirmed</h1>
        <p className="mt-3 text-text-muted">{error}</p>
        <Link href="/contact" className="mt-4 inline-block font-semibold text-primary">
          Contact us
        </Link>
      </div>
    );
  }

  if (!booking) {
    return <div className="mx-auto max-w-xl px-4 py-16 text-center text-text-muted">Confirming your booking...</div>;
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-2xl font-bold text-foreground">You&apos;re booked</h1>
      <p className="mt-2 text-text-muted">A confirmation is on its way to {booking.email}.</p>
      <dl className="mt-6 space-y-2 rounded-2xl bg-white p-5 text-sm shadow-sm">
        <div className="flex justify-between">
          <dt className="text-text-muted">Booking ID</dt>
          <dd className="font-mono font-semibold">{booking.bookingId}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-text-muted">Hotel</dt>
          <dd>{booking.hotelName}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-text-muted">Dates</dt>
          <dd>
            {prettyDate(booking.checkin)} to {prettyDate(booking.checkout)}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-text-muted">Paid</dt>
          <dd>{money(booking.price, booking.currency)}</dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-text-muted">
        Keep your booking ID. You can view or cancel this booking any time on{" "}
        <Link href="/my-booking" className="font-semibold text-primary">
          My Booking
        </Link>
        .
      </p>
    </div>
  );
}
