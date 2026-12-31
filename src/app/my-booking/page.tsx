import type { Metadata } from "next";
import MyBookingClient from "@/components/stays/MyBookingClient";
import TestModeBanner from "@/components/stays/TestModeBanner";
import { liteApiMode } from "@/lib/liteapi/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "My Booking",
  description: "View or cancel a hotel booking made on Reservations New.",
  robots: { index: false, follow: true },
};

export default function MyBookingPage() {
  return (
    <div className="min-h-screen bg-surface">
      {liteApiMode() === "sandbox" && <TestModeBanner />}
      <MyBookingClient />
    </div>
  );
}
