import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutClient from "@/components/stays/CheckoutClient";
import TestModeBanner from "@/components/stays/TestModeBanner";
import { liteApiMode } from "@/lib/liteapi/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-surface">
      {liteApiMode() === "sandbox" && <TestModeBanner />}
      <Suspense fallback={null}>
        <CheckoutClient />
      </Suspense>
    </div>
  );
}
