import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BreadcrumbJsonLd } from "@/components/JsonLd";
import IndependentNotice from "@/components/stays/IndependentNotice";
import RatesPanel from "@/components/stays/RatesPanel";
import TestModeBanner from "@/components/stays/TestModeBanner";
import { LiteApiError, liteApiMode } from "@/lib/liteapi/client";
import { getHotelDetails, hotelIdFromSegment, hotelSegment, plainText } from "@/lib/liteapi/hotels";
import { getMarket } from "@/lib/liteapi/markets";
import type { HotelDetails } from "@/lib/liteapi/types";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://reservationsnew.com";

export const revalidate = 86400;

type Params = Promise<{ city: string; hotel: string }>;

async function load(city: string, segment: string): Promise<HotelDetails | null | undefined> {
  const market = getMarket(city);
  const id = hotelIdFromSegment(segment);
  if (!market || !id || liteApiMode() === "off") return undefined;
  try {
    return (await getHotelDetails(id)) ?? undefined;
  } catch (err) {
    if (err instanceof LiteApiError && (err.status === 404 || err.status === 400)) return undefined;
    console.error("[hotels] detail failed", id, err);
    return null; // temporary failure
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { city, hotel } = await params;
  const h = await load(city, hotel);
  const market = getMarket(city);
  if (!h || !market) return { robots: { index: false, follow: true } };
  return {
    title: `${h.name}, ${market.name}: Rooms and Full Prices`,
    description: `See rooms and the full price for your stay at ${h.name} in ${market.name}, taxes and fees included. Booked through Reservations New, an independent booking site.`,
    alternates: { canonical: `${siteUrl}/hotels/${market.slug}/${hotelSegment(h)}` },
    robots: { index: liteApiMode() === "live", follow: true },
  };
}

function HotelJsonLd({ h, url }: { h: HotelDetails; url: string }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: h.name,
    url,
    image: h.main_photo || h.hotelImages?.[0]?.url,
    address: {
      "@type": "PostalAddress",
      streetAddress: h.address,
      addressLocality: h.city,
      postalCode: h.zip,
      addressCountry: h.country?.toUpperCase(),
    },
    ...(h.location?.latitude && h.location?.longitude
      ? { geo: { "@type": "GeoCoordinates", latitude: h.location.latitude, longitude: h.location.longitude } }
      : {}),
    ...(h.starRating ? { starRating: { "@type": "Rating", ratingValue: h.starRating } } : {}),
    ...(h.checkinCheckoutTimes?.checkin_start ? { checkinTime: h.checkinCheckoutTimes.checkin_start } : {}),
    ...(h.checkinCheckoutTimes?.checkout ? { checkoutTime: h.checkinCheckoutTimes.checkout } : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />;
}

export default async function HotelPage({ params }: { params: Params }) {
  const { city, hotel } = await params;
  const market = getMarket(city);
  if (!market) permanentRedirect("/destinations");

  const h = await load(city, hotel);
  if (h === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-text-muted">
        We couldn&apos;t load this hotel just now. Please try again in a few minutes.
      </div>
    );
  }
  if (!h) notFound();

  const canonicalSegment = hotelSegment(h);
  if (canonicalSegment !== hotel) permanentRedirect(`/hotels/${market.slug}/${canonicalSegment}`);

  const url = `${siteUrl}/hotels/${market.slug}/${canonicalSegment}`;
  const images = (h.hotelImages ?? []).slice(0, 5);
  const description = plainText(h.hotelDescription);
  const facilities = (h.hotelFacilities ?? []).slice(0, 16);

  return (
    <div className="min-h-screen bg-surface">
      {liteApiMode() === "sandbox" && <TestModeBanner />}
      <HotelJsonLd h={h} url={url} />
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: siteUrl },
          { name: `${market.name} hotels`, url: `${siteUrl}/hotels/${market.slug}` },
          { name: h.name, url },
        ]}
      />

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <Link href={`/hotels/${market.slug}`} className="text-xs font-semibold text-primary hover:text-primary-light">
          ← All {market.name} hotels
        </Link>
        <h1 className="mt-3 text-3xl font-bold text-foreground">{h.name}</h1>
        <p className="mt-1 text-sm text-text-muted">
          {[h.address, h.city].filter(Boolean).join(", ")}
          {h.starRating ? ` · ${h.starRating}-star hotel` : ""}
          {h.rating ? ` · Guest rating ${h.rating.toFixed(1)}/10` : ""}
        </p>
        <div className="mt-4">
          <IndependentNotice hotelName={h.name} />
        </div>
      </div>

      {images.length > 0 && (
        <section className="mx-auto grid max-w-6xl gap-2 px-4 sm:grid-cols-4 sm:px-6 lg:px-8">
          {images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={img.url}
              src={img.urlHd || img.url}
              alt={img.caption || `${h.name} photo ${i + 1}`}
              loading={i === 0 ? "eager" : "lazy"}
              className={`w-full rounded-xl object-cover ${i === 0 ? "aspect-[4/3] sm:col-span-2 sm:row-span-2 sm:aspect-auto sm:h-full" : "hidden aspect-[4/3] sm:block"}`}
            />
          ))}
        </section>
      )}

      <div className="mx-auto mt-8 grid max-w-6xl gap-8 px-4 pb-16 sm:px-6 lg:grid-cols-[1fr_380px] lg:px-8">
        <div className="space-y-8">
          {description && (
            <section>
              <h2 className="text-lg font-bold text-foreground">About this hotel</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-foreground/80">{description}</p>
            </section>
          )}
          {facilities.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-foreground">Amenities</h2>
              <ul className="mt-2 grid grid-cols-2 gap-1 text-sm text-foreground/80">
                {facilities.map((f) => (
                  <li key={f}>• {f}</li>
                ))}
              </ul>
            </section>
          )}
          {(h.checkinCheckoutTimes?.checkin_start || h.checkinCheckoutTimes?.checkout) && (
            <section>
              <h2 className="text-lg font-bold text-foreground">Check-in and check-out</h2>
              <p className="mt-2 text-sm text-foreground/80">
                {h.checkinCheckoutTimes?.checkin_start && <>Check-in from {h.checkinCheckoutTimes.checkin_start}. </>}
                {h.checkinCheckoutTimes?.checkout && <>Check-out by {h.checkinCheckoutTimes.checkout}.</>}
              </p>
            </section>
          )}
          {h.hotelImportantInformation && (
            <section>
              <h2 className="text-lg font-bold text-foreground">Good to know</h2>
              <p className="mt-2 whitespace-pre-line text-sm text-foreground/80">
                {plainText(h.hotelImportantInformation)}
              </p>
            </section>
          )}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <RatesPanel hotelId={h.id} hotelName={h.name} />
        </div>
      </div>
    </div>
  );
}
