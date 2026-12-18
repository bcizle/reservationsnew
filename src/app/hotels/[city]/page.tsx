import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import IndependentNotice from "@/components/stays/IndependentNotice";
import TestModeBanner from "@/components/stays/TestModeBanner";
import { liteApiMode } from "@/lib/liteapi/client";
import { hotelSegment, listMarketHotels } from "@/lib/liteapi/hotels";
import { getMarket, MARKETS } from "@/lib/liteapi/markets";
import type { HotelSummary } from "@/lib/liteapi/types";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://reservationsnew.com";

export const revalidate = 86400;

export function generateStaticParams() {
  return MARKETS.map((m) => ({ city: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city } = await params;
  const market = getMarket(city);
  if (!market) return {};
  return {
    title: `${market.name} Hotels: Book Direct With Free Cancellation Options`,
    description: `Compare ${market.name}, ${market.state} hotels with the full price shown upfront, taxes and fees included. Reservations New is an independent booking site.`,
    alternates: { canonical: `${siteUrl}/hotels/${market.slug}` },
    robots: { index: liteApiMode() === "live", follow: true },
  };
}

export default async function MarketPage({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  const market = getMarket(city);
  // Old /hotels/<slug> URLs used to redirect to /destinations. Keep that.
  if (!market) permanentRedirect("/destinations");

  const mode = liteApiMode();
  let hotels: HotelSummary[] = [];
  let loadFailed = false;
  if (mode !== "off") {
    try {
      hotels = await listMarketHotels(market);
    } catch (err) {
      console.error("[hotels] list failed", market.slug, err);
      loadFailed = true;
    }
  }

  return (
    <div className="min-h-screen bg-surface">
      {mode === "sandbox" && <TestModeBanner />}
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: "Destinations", url: `${siteUrl}/destinations` },
          { name: `${market.name} hotels`, url: `${siteUrl}/hotels/${market.slug}` },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">{market.name} hotels</h1>
        <p className="mt-2 max-w-2xl text-text-muted">{market.blurb} Every price we show is the full total for your stay.</p>
        <div className="mt-5">
          <IndependentNotice />
        </div>

        {mode === "off" && (
          <p className="mt-8 rounded-xl bg-white p-6 text-text-muted shadow-sm">
            Booking {market.name} hotels on Reservations New is coming soon. Meanwhile, see our{" "}
            <Link href="/destinations" className="font-semibold text-primary">
              destination guides
            </Link>
            .
          </p>
        )}

        {loadFailed && (
          <p className="mt-8 rounded-xl bg-white p-6 text-text-muted shadow-sm">
            We couldn&apos;t load hotels just now. Please try again in a few minutes.
          </p>
        )}

        {hotels.length > 0 && (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {hotels.map((h) => (
              <li key={h.id} className="overflow-hidden rounded-2xl bg-white shadow-sm transition hover:shadow-md">
                <Link href={`/hotels/${market.slug}/${hotelSegment(h)}`} className="block">
                  {h.thumbnail || h.main_photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={h.thumbnail || h.main_photo}
                      alt={h.name}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-[4/3] w-full bg-surface-dark" />
                  )}
                  <div className="p-4">
                    <p className="font-semibold text-foreground">{h.name}</p>
                    {h.address && <p className="mt-1 text-sm text-text-muted">{h.address}</p>}
                    <p className="mt-2 text-xs text-text-muted">
                      {h.stars ? `${h.stars}-star` : "Hotel"}
                      {h.rating ? ` · Guest rating ${h.rating.toFixed(1)}/10` : ""}
                      {h.reviewCount ? ` (${h.reviewCount.toLocaleString()} reviews)` : ""}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
