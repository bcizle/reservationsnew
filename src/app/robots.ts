import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://reservationsnew.com";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/search?", "/checkout", "/my-booking"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
