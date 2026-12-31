/**
 * Pilot markets for direct booking. Keep this list short: each city gets its
 * own hotel listing page at /hotels/[city] and hotel pages under it.
 * Edit here to change the pilot cities.
 */
export interface Market {
  slug: string;
  name: string;
  /** City name as LiteAPI expects it in /data/hotels. */
  cityName: string;
  countryCode: string;
  state: string;
  blurb: string;
}

export const MARKETS: Market[] = [
  {
    slug: "las-vegas",
    name: "Las Vegas",
    cityName: "Las Vegas",
    countryCode: "US",
    state: "Nevada",
    blurb: "Strip resorts, downtown casinos and quieter off-Strip stays.",
  },
  {
    slug: "orlando",
    name: "Orlando",
    cityName: "Orlando",
    countryCode: "US",
    state: "Florida",
    blurb: "Hotels near the theme parks, International Drive and Lake Buena Vista.",
  },
  {
    slug: "park-city",
    name: "Park City",
    cityName: "Park City",
    countryCode: "US",
    state: "Utah",
    blurb: "Ski lodges and mountain hotels close to Park City and Deer Valley.",
  },
];

export function getMarket(slug: string): Market | undefined {
  return MARKETS.find((m) => m.slug === slug);
}
