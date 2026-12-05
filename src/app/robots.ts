import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/wp-admin/",
        "/wp-login.php",
        "/wp-json/",
        "/?s=",
        "/search/",
        "/community/",
      ],
    },
    sitemap: "https://alldaymovers.ca/sitemap.xml",
  };
}
