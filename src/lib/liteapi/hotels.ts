import { dataApi } from "./client";
import type { HotelDetails, HotelSummary } from "./types";
import type { Market } from "./markets";

const DAY = 60 * 60 * 24;

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** URL segment for a hotel: "<name-slug>--<liteapi id>". */
export function hotelSegment(h: { id: string; name: string }): string {
  return `${slugify(h.name) || "hotel"}--${h.id}`;
}

/** Pull the LiteAPI hotel id back out of a URL segment. */
export function hotelIdFromSegment(segment: string): string | undefined {
  const i = segment.lastIndexOf("--");
  const id = i >= 0 ? segment.slice(i + 2) : "";
  return /^[A-Za-z0-9_]+$/.test(id) ? id : undefined;
}

export async function listMarketHotels(market: Market, limit = 60): Promise<HotelSummary[]> {
  const res = await dataApi<{ data?: HotelSummary[] }>("/data/hotels", {
    query: {
      countryCode: market.countryCode,
      cityName: market.cityName,
      limit,
      minReviewsCount: 10,
    },
    revalidate: DAY,
  });
  return (res.data ?? []).sort(
    (a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0),
  );
}

export async function getHotelDetails(hotelId: string): Promise<HotelDetails | undefined> {
  const res = await dataApi<{ data?: HotelDetails }>("/data/hotel", {
    query: { hotelId, timeout: 8 },
    revalidate: DAY,
  });
  return res.data;
}

/** Strip HTML tags from LiteAPI descriptions so we can render plain text. */
export function plainText(html?: string): string {
  if (!html) return "";
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
