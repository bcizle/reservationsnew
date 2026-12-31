"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OfferView } from "@/lib/liteapi/types";
import { addDays, cancellationLine, money, track } from "./format";

interface Props {
  hotelId: string;
  hotelName: string;
}

export default function RatesPanel({ hotelId, hotelName }: Props) {
  const router = useRouter();
  const today = new Date();
  const [checkin, setCheckin] = useState(addDays(today, 14));
  const [checkout, setCheckout] = useState(addDays(today, 16));
  const [adults, setAdults] = useState(2);
  const [offers, setOffers] = useState<OfferView[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setError("");
    setOffers(null);
    try {
      const res = await fetch("/api/stays/rates", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hotelId, checkin, checkout, adults }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Couldn't load prices.");
      setOffers(json.offers ?? []);
      track("view_item_list", { hotel_id: hotelId, checkin, checkout, results: json.offers?.length ?? 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load prices.");
    } finally {
      setLoading(false);
    }
  }

  function reserve(o: OfferView) {
    track("begin_checkout", { hotel_id: hotelId, value: o.allInTotal, currency: o.currency });
    router.push(`/checkout?offer=${encodeURIComponent(o.offerId)}`);
  }

  return (
    <section id="rooms" className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-foreground">Check prices at {hotelName}</h2>
      <form onSubmit={search} className="mt-4 grid gap-3 sm:grid-cols-4">
        <label className="text-xs font-semibold text-text-muted">
          Check-in
          <input
            type="date"
            required
            value={checkin}
            min={addDays(today, 0)}
            onChange={(e) => setCheckin(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-foreground"
          />
        </label>
        <label className="text-xs font-semibold text-text-muted">
          Check-out
          <input
            type="date"
            required
            value={checkout}
            min={checkin}
            onChange={(e) => setCheckout(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-foreground"
          />
        </label>
        <label className="text-xs font-semibold text-text-muted">
          Adults
          <select
            value={adults}
            onChange={(e) => setAdults(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-foreground"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={loading}
          className="self-end rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {loading ? "Checking..." : "See rooms"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}

      {offers && offers.length === 0 && (
        <p className="mt-4 text-sm text-text-muted">No rooms available for those dates. Try other dates.</p>
      )}

      {offers && offers.length > 0 && (
        <ul className="mt-5 divide-y divide-gray-100">
          {offers.map((o) => (
            <li key={o.offerId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-semibold text-foreground">{o.roomName}</p>
                <p className="text-sm text-text-muted">{o.boardName}</p>
                <p className={`mt-1 text-sm ${o.refundable ? "text-green-700" : "text-red-700"}`}>
                  {cancellationLine(o.refundable, o.freeCancelUntil)}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xl font-bold text-foreground">{money(o.allInTotal, o.currency)}</p>
                <p className="text-xs text-text-muted">
                  Total for {o.nights} night{o.nights > 1 ? "s" : ""}, taxes and fees included
                </p>
                {o.payAtHotel > 0 && (
                  <p className="text-xs text-text-muted">
                    {money(o.payNow, o.currency)} now + {money(o.payAtHotel, o.currency)} paid at the hotel
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => reserve(o)}
                  className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-light"
                >
                  Reserve
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
