"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import IndependentNotice from "./IndependentNotice";
import { cancellationLine, money, prettyDate, track } from "./format";

interface PrebookView {
  prebookId: string;
  transactionId: string;
  secretKey: string;
  paymentEnv: "live" | "sandbox";
  hotelId: string;
  hotelName: string;
  checkin: string;
  checkout: string;
  nights: number;
  roomName: string;
  boardName: string;
  currency: string;
  payNow: number;
  payAtHotel: number;
  allInTotal: number;
  refundable: boolean;
  freeCancelUntil?: string;
  priceChangedPercent: number;
  cancellationChanged: boolean;
  termsAndConditions: string;
}

interface Guest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  remarks: string;
}

interface LiteApiPaymentInstance {
  handlePayment: () => void;
}
type LiteApiPaymentCtor = new (config: Record<string, unknown>) => LiteApiPaymentInstance;

const SDK_URL = "https://payment-wrapper.liteapi.travel/dist/liteAPIPayment.js?v=a1";

function loadSdk(): Promise<LiteApiPaymentCtor> {
  const w = window as Window & { LiteAPIPayment?: LiteApiPaymentCtor };
  if (w.LiteAPIPayment) return Promise.resolve(w.LiteAPIPayment);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SDK_URL;
    s.async = true;
    s.onload = () => (w.LiteAPIPayment ? resolve(w.LiteAPIPayment) : reject(new Error("Payment form failed to load.")));
    s.onerror = () => reject(new Error("Payment form failed to load."));
    document.body.appendChild(s);
  });
}

export function checkoutStorageKey(prebookId: string) {
  return `rn-checkout-${prebookId}`;
}

export default function CheckoutClient() {
  const params = useSearchParams();
  const offerId = params.get("offer") ?? "";
  const started = useRef(false);
  const [prebook, setPrebook] = useState<PrebookView | null>(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState<"details" | "pay">("details");
  const [agree, setAgree] = useState(false);
  const [guest, setGuest] = useState<Guest>({ firstName: "", lastName: "", email: "", phone: "", remarks: "" });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!offerId) {
      setError("Pick a room first.");
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/stays/prebook", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ offerId }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "That room is no longer available.");
        setPrebook(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "That room is no longer available.");
      }
    })();
  }, [offerId]);

  async function continueToPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!prebook) return;
    setError("");
    // The payment step leaves this page, so keep the guest details for the
    // confirmation page. Session storage only: cleared when the tab closes.
    sessionStorage.setItem(
      checkoutStorageKey(prebook.prebookId),
      JSON.stringify({ guest, hotelName: prebook.hotelName, total: prebook.allInTotal, currency: prebook.currency }),
    );
    setStep("pay");
    track("add_payment_info", { hotel_id: prebook.hotelId, value: prebook.allInTotal, currency: prebook.currency });
    try {
      const LiteAPIPayment = await loadSdk();
      const returnUrl = `${window.location.origin}/checkout/complete?pid=${encodeURIComponent(
        prebook.prebookId,
      )}&tid=${encodeURIComponent(prebook.transactionId)}`;
      const payment = new LiteAPIPayment({
        publicKey: prebook.paymentEnv,
        appearance: { theme: "flat" },
        options: { business: { name: "Reservations New" } },
        targetElement: "#rn-payment",
        secretKey: prebook.secretKey,
        returnUrl,
      });
      payment.handlePayment();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment form failed to load.");
      setStep("details");
    }
  }

  if (error && !prebook) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-foreground">{error}</p>
        <Link href="/destinations" className="mt-4 inline-block font-semibold text-primary">
          Back to hotels
        </Link>
      </div>
    );
  }

  if (!prebook) {
    return <div className="mx-auto max-w-xl px-4 py-16 text-center text-text-muted">Holding your room...</div>;
  }

  const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-foreground";

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-foreground">Complete your booking</h1>
        <IndependentNotice hotelName={prebook.hotelName || undefined} />

        {(prebook.priceChangedPercent !== 0 || prebook.cancellationChanged) && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {prebook.priceChangedPercent !== 0 &&
              `The price changed by ${prebook.priceChangedPercent}% since you searched. The new total is shown here. `}
            {prebook.cancellationChanged && "The cancellation policy changed. Please read it again before you pay."}
          </div>
        )}

        {step === "details" && (
          <form onSubmit={continueToPayment} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-foreground">Who&apos;s checking in?</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-text-muted">
                First name
                <input required autoComplete="given-name" className={field} value={guest.firstName}
                  onChange={(e) => setGuest({ ...guest, firstName: e.target.value })} />
              </label>
              <label className="text-xs font-semibold text-text-muted">
                Last name
                <input required autoComplete="family-name" className={field} value={guest.lastName}
                  onChange={(e) => setGuest({ ...guest, lastName: e.target.value })} />
              </label>
              <label className="text-xs font-semibold text-text-muted">
                Email
                <input required type="email" autoComplete="email" className={field} value={guest.email}
                  onChange={(e) => setGuest({ ...guest, email: e.target.value })} />
              </label>
              <label className="text-xs font-semibold text-text-muted">
                Phone
                <input required type="tel" autoComplete="tel" className={field} value={guest.phone}
                  onChange={(e) => setGuest({ ...guest, phone: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-semibold text-text-muted">
              Special requests (optional, not guaranteed)
              <textarea rows={2} maxLength={500} className={field} value={guest.remarks}
                onChange={(e) => setGuest({ ...guest, remarks: e.target.value })} />
            </label>
            {prebook.termsAndConditions && (
              <details className="text-sm text-text-muted">
                <summary className="cursor-pointer font-semibold text-primary">Booking terms</summary>
                <p className="mt-2 whitespace-pre-line">{prebook.termsAndConditions}</p>
              </details>
            )}
            <label className="flex items-start gap-2 text-sm text-foreground">
              <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
              <span>
                I&apos;ve read the cancellation policy and agree to the booking terms and the{" "}
                <Link href="/terms-of-service" className="text-primary underline" target="_blank">
                  Reservations New terms
                </Link>
                .
              </span>
            </label>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <button type="submit" className="w-full rounded-lg bg-accent px-4 py-3 font-semibold text-white hover:bg-accent-hover">
              Continue to payment
            </button>
          </form>
        )}

        {step === "pay" && (
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-foreground">Payment</h2>
            <p className="mt-1 text-sm text-text-muted">
              Your card is processed securely by our booking partner Nuitée. Reservations New never sees your card
              details.
            </p>
            <div id="rn-payment" className="mt-4 min-h-[200px]" />
            {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
          </section>
        )}
      </div>

      <aside className="h-fit space-y-3 rounded-2xl bg-white p-5 shadow-sm lg:sticky lg:top-24">
        <p className="font-semibold text-foreground">{prebook.hotelName || "Your hotel"}</p>
        <p className="text-sm text-text-muted">
          {prebook.roomName} · {prebook.boardName}
        </p>
        <p className="text-sm text-text-muted">
          {prettyDate(prebook.checkin)} to {prettyDate(prebook.checkout)} · {prebook.nights} night
          {prebook.nights > 1 ? "s" : ""}
        </p>
        <p className={`text-sm ${prebook.refundable ? "text-green-700" : "text-red-700"}`}>
          {cancellationLine(prebook.refundable, prebook.freeCancelUntil)}
        </p>
        <hr className="border-gray-100" />
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-text-muted">Pay now (taxes included)</dt>
            <dd className="text-foreground">{money(prebook.payNow, prebook.currency)}</dd>
          </div>
          {prebook.payAtHotel > 0 && (
            <div className="flex justify-between">
              <dt className="text-text-muted">Paid at the hotel (mandatory fees)</dt>
              <dd className="text-foreground">{money(prebook.payAtHotel, prebook.currency)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-bold">
            <dt>Total for your stay</dt>
            <dd>{money(prebook.allInTotal, prebook.currency)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  );
}
