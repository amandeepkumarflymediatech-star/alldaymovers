import fs from "fs";
import path from "path";
import { cache } from "react";
import type { Metadata } from "next";
import type { RowDataPacket } from "mysql2";
import { getPool, isDatabaseConfigured } from "./db";
import { listBlogPostsFromDb, type AdminBlogItem } from "./admin-content-db";
import type {
  BlogPostSummary,
  LocationItem,
  PageData,
  PageSeo,
  RouteSummary,
} from "@/types/site";

const DATA_ROOT = path.join(process.cwd(), "src", "data");
const PAGES_DIR = path.join(DATA_ROOT, "pages");

export function getAllRoutes(): RouteSummary[] {
  const raw = fs.readFileSync(path.join(DATA_ROOT, "routes.json"), "utf8");
  return JSON.parse(raw) as RouteSummary[];
}

export function getAllLocations(): LocationItem[] {
  const raw = fs.readFileSync(path.join(DATA_ROOT, "locations.json"), "utf8");
  return JSON.parse(raw) as LocationItem[];
}

export function getAllBlogPosts(): BlogPostSummary[] {
  const raw = fs.readFileSync(path.join(DATA_ROOT, "blog-posts.json"), "utf8");
  return JSON.parse(raw) as BlogPostSummary[];
}

export function getPageData(slug: string): PageData | null {
  const safeSlug = slug.replace(/[^a-zA-Z0-9._-]/g, "");
  const filePath = path.join(PAGES_DIR, `${safeSlug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as PageData;
}

interface PageRow extends RowDataPacket {
  slug: string;
  route: string;
  url: string;
  page_type: string;
  main_id: string | null;
  main_class: string | null;
  is_main_wrapper: number;
  seo_json: PageSeo | string;
  stylesheets_json: string[] | string;
  scripts_json: string[] | string;
  inline_styles_json: string[] | string;
  inline_scripts_json: string[] | string;
  body_html: string;
}

function parseJsonField<T>(val: T | string): T {
  return typeof val === "string" ? (JSON.parse(val) as T) : val;
}

export const getPageDataAsync = cache(async function getPageDataAsync(
  slug: string
): Promise<PageData | null> {
  if (isDatabaseConfigured()) {
    try {
      const pool = getPool();
      const [rows] = await pool.execute<PageRow[]>(
        `SELECT slug, route, url, page_type, main_id, main_class, is_main_wrapper,
                seo_json, stylesheets_json, scripts_json, inline_styles_json, inline_scripts_json, body_html
         FROM pages WHERE slug = ? LIMIT 1`,
        [slug]
      );
      if (rows.length > 0) {
        const r = rows[0];
        return {
          slug: r.slug,
          route: r.route,
          url: r.url,
          pageType: r.page_type,
          mainId: r.main_id,
          mainClass: r.main_class,
          isMainWrapper: Boolean(r.is_main_wrapper),
          seo: parseJsonField<PageSeo>(r.seo_json),
          stylesheets: parseJsonField<string[]>(r.stylesheets_json),
          scripts: parseJsonField<string[]>(r.scripts_json),
          inlineStyles: parseJsonField<string[]>(r.inline_styles_json),
          inlineScripts: parseJsonField<string[]>(r.inline_scripts_json),
          bodyHtml: r.body_html,
        };
      }
    } catch {
      // Fall back to static JSON when table doesn't exist yet or DB is unavailable
    }
  }
  return getPageData(slug);
});

interface LocationRow extends RowDataPacket {
  slug: string;
  route: string;
  city: string;
  is_long_distance: number;
  h1: string;
  description: string;
}

export async function getAllLocationsAsync(): Promise<LocationItem[]> {
  if (isDatabaseConfigured() && process.env.USE_MYSQL_CONTENT === "true") {
    try {
      const pool = getPool();
      const [rows] = await pool.query<LocationRow[]>(
        `SELECT slug, route, city, is_long_distance, h1, description FROM locations ORDER BY city ASC`
      );
      if (rows.length > 0) {
        return rows.map((r) => ({
          slug: r.slug,
          route: r.route,
          city: r.city,
          isLongDistance: Boolean(r.is_long_distance),
          h1: r.h1,
          description: r.description,
        }));
      }
    } catch {
      // Fallback to JSON
    }
  }
  return getAllLocations();
}

export async function getMergedBlogPostsAsync(): Promise<AdminBlogItem[]> {
  const jsonPosts: AdminBlogItem[] = getAllBlogPosts().map((p) => ({
    ...p,
    category: "Moving Guides",
    readTime: "4 min read",
    contentHtml: null,
    source: "json",
  }));

  const dbPosts = await listBlogPostsFromDb();
  if (dbPosts.length === 0) return jsonPosts;

  const bySlug = new Map<string, AdminBlogItem>();
  for (const p of jsonPosts) bySlug.set(p.slug, p);
  for (const p of dbPosts) bySlug.set(p.slug, p);

  return [...bySlug.values()].sort((a, b) =>
    (b.lastmod || "").localeCompare(a.lastmod || "")
  );
}

export function getBlogIndexSlug(cat?: string, page?: string): string {
  const isMovingGuides =
    typeof cat === "string" && cat.toLowerCase().includes("moving");
  const pageNum = page === "1" || page === "2" || page === "3" ? page : null;

  if (isMovingGuides && pageNum) {
    return `blog__q_-cat-Moving-Guides-page-${pageNum}`;
  }
  if (isMovingGuides) {
    return "blog__q_-cat-Moving-Guides";
  }
  if (pageNum) {
    return `blog__q_-page-${pageNum}`;
  }
  return "blog";
}

function titleCaseFromSlug(slug: string): string {
  return slug
    .replace(/^movers-in-/, "")
    .replace(/-ab$/, "")
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function buildDefaultKeywords(page: {
  slug: string;
  pageType?: string;
  seo?: { title?: string };
}): string {
  const { slug, pageType } = page;
  const rawTitle = (page.seo?.title || "").split("|")[0]?.trim() || "";

  if (slug === "index") {
    return "Calgary movers, moving company Calgary, residential movers Calgary, commercial movers Alberta, long distance movers Canada, All Day Movers";
  }

  if (pageType === "location" || slug.startsWith("movers-in-") || slug.startsWith("long-distance-movers-in-")) {
    const city = titleCaseFromSlug(slug.replace(/^long-distance-/, ""));
    return `movers in ${city}, ${city} moving company, residential movers ${city}, commercial movers ${city}, long distance movers ${city}, All Day Movers`;
  }

  if (pageType === "service") {
    const serviceName = rawTitle || titleCaseFromSlug(slug);
    return `${serviceName}, ${titleCaseFromSlug(slug)} Calgary, moving services Calgary, Alberta movers, All Day Movers`;
  }

  if (pageType === "blog-index" || slug === "blog" || slug.startsWith("blog__q_")) {
    return "moving blog Calgary, packing tips, relocation guides, Alberta moving advice, All Day Movers blog";
  }

  if (pageType === "blog-post") {
    const topic = rawTitle || titleCaseFromSlug(slug);
    return `${topic}, Calgary moving tips, packing and relocation guide, All Day Movers`;
  }

  const label = rawTitle || titleCaseFromSlug(slug);
  return `${label}, Calgary movers, Alberta moving company, All Day Movers`;
}

export function buildNextMetadata(page: PageData): Metadata {
  const { seo } = page;
  const ogImage = seo.openGraph["og:image"] || "/assets/images/logo.png";
  const twitterImage = seo.twitter["twitter:image"] || ogImage;
  const ogType = seo.openGraph["og:type"] === "article" ? "article" : "website";
  const keywords = seo.keywords?.trim() || buildDefaultKeywords(page);

  return {
    title: seo.title,
    description: seo.description,
    keywords,
    robots: seo.robots || undefined,
    alternates: {
      canonical: seo.canonical || page.url,
    },
    openGraph: {
      title: seo.openGraph["og:title"] || seo.title,
      description: seo.openGraph["og:description"] || seo.description,
      url: seo.openGraph["og:url"] || seo.canonical || page.url,
      type: ogType,
      siteName: "All Day Movers",
      locale: "en_CA",
      images: [
        {
          url: ogImage.startsWith("/") ? ogImage : `/${ogImage}`,
        },
      ],
    },
    twitter: {
      card:
        seo.twitter["twitter:card"] === "summary"
          ? "summary"
          : "summary_large_image",
      title: seo.twitter["twitter:title"] || seo.title,
      description: seo.twitter["twitter:description"] || seo.description,
      images: [twitterImage.startsWith("/") ? twitterImage : `/${twitterImage}`],
    },
  };
}
