import type { Metadata } from "next";
import { Suspense } from "react";
import CompleteClient from "@/components/stays/CompleteClient";
import TestModeBanner from "@/components/stays/TestModeBanner";
import { liteApiMode } from "@/lib/liteapi/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Booking confirmation", robots: { index: false, follow: false } };

export default function CompletePage() {
  return (
    <div className="min-h-screen bg-surface">
      {liteApiMode() === "sandbox" && <TestModeBanner />}
      <Suspense fallback={null}>
        <CompleteClient />
      </Suspense>
    </div>
  );
}
