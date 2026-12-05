import type { MetadataRoute } from "next";
import { getAllRoutes, getMergedBlogPostsAsync } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = getAllRoutes();
  const baseUrl = "https://alldaymovers.ca";
  const seen = new Set<string>();

  const entries: MetadataRoute.Sitemap = [];

  for (const r of routes) {
    seen.add(r.route);
    entries.push({
      url: `${baseUrl}${r.route}`,
      lastModified: r.lastmod ? new Date(r.lastmod) : new Date(),
      changeFrequency:
        (r.changefreq as MetadataRoute.Sitemap[number]["changeFrequency"]) ||
        "weekly",
      priority: r.priority || 0.8,
    });
  }

  if (!seen.has("/locations/")) {
    seen.add("/locations/");
    entries.push({
      url: `${baseUrl}/locations/`,
      lastModified: new Date("2026-09-26"),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  const blogPosts = await getMergedBlogPostsAsync();
  for (const post of blogPosts) {
    if (!seen.has(post.route)) {
      seen.add(post.route);
      entries.push({
        url: `${baseUrl}${post.route}`,
        lastModified: post.lastmod ? new Date(post.lastmod) : new Date(),
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  }

  return entries;
}
