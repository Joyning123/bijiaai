import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://chaaijia.com").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/products/", "/relays", "/paofu", "/guides/"],
        disallow: ["/admin", "/api/", "/go/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
