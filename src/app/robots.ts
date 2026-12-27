import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://tathya.io";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/contact", "/privacy", "/terms", "/auth"],
        disallow: ["/admin", "/admin/*", "/api", "/api/*", "/history", "/history/*"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
