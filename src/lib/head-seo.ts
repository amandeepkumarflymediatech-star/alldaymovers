import { cache } from "react";
import { listBlogPostsFromDb } from "./admin-content-db";
import {
  applyDynamicFaqsToPage,
  getFaqDisplaySettings,
  listFaqs,
  upsertFaqPageSchema,
} from "./faqs-db";
import { getBlogIndexSlug, getPageDataAsync } from "./site-data";

export const LOCATIONS_BASE_SCHEMA: Array<Record<string, unknown>> = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Moving Locations & Service Areas Across Alberta",
    url: "https://alldaymovers.ca/locations/",
    description:
      "All Day Movers service areas across Calgary, Alberta, and Canada.",
  },
];

export const resolveHeadJsonLdForRequest = cache(
  async (
    pathname: string,
    search: string
  ): Promise<Array<Record<string, unknown>>> => {
    const cleanPath = pathname || "/";
    if (
      cleanPath.startsWith("/admin") ||
      cleanPath === "/404" ||
      cleanPath === "/404/"
    ) {
      return [];
    }

    if (cleanPath === "/") {
      const rawHome = await getPageDataAsync("index");
      if (!rawHome) return [];
      const home = await applyDynamicFaqsToPage(rawHome, "home");
      return home.seo.jsonLd || [];
    }

    if (cleanPath === "/locations" || cleanPath === "/locations/") {
      const settings = await getFaqDisplaySettings();
      if (settings.scope === "home_and_faqs") {
        return LOCATIONS_BASE_SCHEMA;
      }
      const faqs = await listFaqs({ activeOnly: true, otherPagesOnly: true });
      return upsertFaqPageSchema(LOCATIONS_BASE_SCHEMA, faqs);
    }

    if (cleanPath === "/blog" || cleanPath === "/blog/") {
      const params = new URLSearchParams(search || "");
      const cat = params.get("cat") || undefined;
      const pageNum = params.get("page") || undefined;
      const dbPosts = await listBlogPostsFromDb();

      const rawBlog =
        dbPosts.length > 0
          ? await getPageDataAsync("blog")
          : (await getPageDataAsync(getBlogIndexSlug(cat, pageNum))) ||
            (await getPageDataAsync("blog"));

      if (!rawBlog) return [];
      const pageWithFaqs = await applyDynamicFaqsToPage(rawBlog, "other", {
        slug: rawBlog.slug,
        pageType: rawBlog.pageType,
      });
      return pageWithFaqs.seo.jsonLd || [];
    }

    const slug = cleanPath.replace(/^\/+|\/+$/g, "");
    if (!slug || slug.includes(".")) {
      return [];
    }

    const rawPage = await getPageDataAsync(slug);
    if (!rawPage) return [];

    const pageWithFaqs = await applyDynamicFaqsToPage(
      rawPage,
      slug === "faqs" ? "faqs" : "other",
      { slug, pageType: rawPage.pageType }
    );
    return pageWithFaqs.seo.jsonLd || [];
  }
);
