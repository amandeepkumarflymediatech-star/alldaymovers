import type { RowDataPacket } from "mysql2";
import { getPool, isDatabaseConfigured } from "./db";
import type { BlogPostSummary, PageSeo } from "@/types/site";

declare global {
  var __contentTablesReady: Promise<void> | undefined;
}

export async function ensureContentTables(): Promise<void> {
  if (!globalThis.__contentTablesReady) {
    const pool = getPool();
    globalThis.__contentTablesReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS pages (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          slug VARCHAR(255) NOT NULL,
          route VARCHAR(500) NOT NULL,
          url VARCHAR(500) NOT NULL,
          page_type VARCHAR(64) NOT NULL,
          title VARCHAR(500) NOT NULL,
          description TEXT NULL,
          canonical VARCHAR(500) NULL,
          h1 VARCHAR(500) NULL,
          main_id VARCHAR(128) NULL,
          main_class VARCHAR(255) NULL,
          is_main_wrapper TINYINT(1) NOT NULL DEFAULT 1,
          seo_json JSON NOT NULL,
          stylesheets_json JSON NOT NULL,
          scripts_json JSON NOT NULL,
          inline_styles_json JSON NOT NULL,
          inline_scripts_json JSON NOT NULL,
          body_html LONGTEXT NOT NULL,
          lastmod VARCHAR(32) NULL,
          priority DECIMAL(3,2) NULL DEFAULT 0.80,
          changefreq VARCHAR(32) NULL DEFAULT 'weekly',
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          UNIQUE KEY uq_pages_slug (slug),
          INDEX idx_pages_route (route(255)),
          INDEX idx_pages_type (page_type)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS blog_posts (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          slug VARCHAR(255) NOT NULL,
          route VARCHAR(500) NOT NULL,
          title VARCHAR(500) NOT NULL,
          seo_title VARCHAR(500) NULL,
          description TEXT NULL,
          featured_image VARCHAR(500) NULL,
          excerpt TEXT NULL,
          category VARCHAR(150) NULL DEFAULT 'Moving Guides',
          read_time VARCHAR(64) NULL DEFAULT '4 min read',
          content_html LONGTEXT NULL,
          lastmod VARCHAR(32) NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          UNIQUE KEY uq_blog_posts_slug (slug),
          INDEX idx_blog_posts_lastmod (lastmod)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      // Ensure optional columns exist if table was created by an older schema
      const [cols] = await pool.query<RowDataPacket[]>(
        `SHOW COLUMNS FROM blog_posts`
      );
      const colNames = new Set(cols.map((c) => String(c.Field)));
      if (!colNames.has("category")) {
        await pool.query(
          `ALTER TABLE blog_posts ADD COLUMN category VARCHAR(150) NULL DEFAULT 'Moving Guides' AFTER excerpt`
        );
      }
      if (!colNames.has("read_time")) {
        await pool.query(
          `ALTER TABLE blog_posts ADD COLUMN read_time VARCHAR(64) NULL DEFAULT '4 min read' AFTER category`
        );
      }
      if (!colNames.has("content_html")) {
        await pool.query(
          `ALTER TABLE blog_posts ADD COLUMN content_html LONGTEXT NULL AFTER read_time`
        );
      }
    })().catch((err) => {
      globalThis.__contentTablesReady = undefined;
      throw err;
    });
  }
  return globalThis.__contentTablesReady;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDisplayDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function buildBlogPostBodyHtml(input: {
  title: string;
  slug: string;
  category: string;
  readTime: string;
  featuredImage: string;
  excerpt: string;
  contentHtml: string;
  lastmod: string;
}): string {
  const safeTitle = escapeHtml(input.title);
  const safeCategory = escapeHtml(input.category || "Moving Guides");
  const safeReadTime = escapeHtml(input.readTime || "4 min read");
  const safeDate = escapeHtml(formatDisplayDate(input.lastmod));
  const safeImg = escapeHtml(input.featuredImage || "/assets/images/logo.png");
  const safeExcerpt = escapeHtml(input.excerpt || "");
  const encodedCat = encodeURIComponent(input.category || "Moving Guides");
  const postUrl = `https://alldaymovers.ca/${input.slug}/`;
  const encodedUrl = encodeURIComponent(postUrl);
  const encodedTitle = encodeURIComponent(input.title);

  return `
<div class="reading-progress-bar" id="readingProgressBar"></div>

<header class="post-hero-wrap">
  <div class="site-container">
    <nav class="post-breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span class="post-breadcrumb-sep">›</span>
      <a href="/blog/">Blog</a>
      <span class="post-breadcrumb-sep">›</span>
      <a href="/blog/?cat=${encodedCat}">${safeCategory}</a>
      <span class="post-breadcrumb-sep">›</span>
      <span style="color: #94a3b8;">${safeTitle}</span>
    </nav>

    <div class="post-hero-badge-wrap">
      <a href="/blog/?cat=${encodedCat}" class="post-category-badge">
        <span>✦ ${safeCategory}</span>
      </a>
      <span style="font-size: 13px; color: #a1a1aa; font-weight: 500;">
        AllDay Movers Calgary Knowledge Series
      </span>
    </div>

    <h1 class="post-hero-title">${safeTitle}</h1>

    <div class="post-meta-strip">
      <div class="post-author-item">
        <span class="post-author-avatar">AD</span>
        <span>AllDay Movers Editorial</span>
      </div>
      <span>•</span>
      <span class="post-meta-item"><span>${safeDate}</span></span>
      <span>•</span>
      <span class="post-meta-item"><span>${safeReadTime}</span></span>
      <span>•</span>
      <span class="post-meta-item" style="color: #22c55e; font-weight: 600;">
        <span>Verified Moving Advice</span>
      </span>
    </div>

    ${
      input.featuredImage
        ? `<div class="post-hero-featured-img" style="margin-top: 28px; border-radius: 16px; overflow: hidden; max-height: 460px;">
             <img src="${safeImg}" alt="${safeTitle}" style="width: 100%; height: auto; display: block; object-fit: cover;" />
           </div>`
        : ""
    }
  </div>
</header>

<section class="post-body-wrap">
  <div class="site-container">
    <div class="post-layout-grid">
      <article class="post-main-col">
        ${
          safeExcerpt
            ? `<div style="background:#f8fafc;border-left:4px solid #f3ae0f;padding:16px 20px;border-radius:8px;margin-bottom:24px;color:#334155;font-size:15px;line-height:1.6;">${safeExcerpt}</div>`
            : ""
        }
        <div class="post-content">
          ${input.contentHtml}
        </div>

        <div class="post-share-bar" style="margin-top:32px;padding-top:20px;border-top:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <span style="font-weight:700;color:#0f172a;font-size:14px;">Share Article:</span>
            <a href="https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}" target="_blank" rel="noopener noreferrer" class="share-pill">X / Twitter</a>
            <a href="https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}" target="_blank" rel="noopener noreferrer" class="share-pill">Facebook</a>
            <button type="button" onclick="copyArticleLink()" class="share-pill" id="copyBtnText">Copy Link</button>
          </div>
          <a href="/blog/" style="font-weight:700;color:#d4a017;text-decoration:none;">&larr; Browse All Guides</a>
        </div>
      </article>

      <aside class="post-sidebar-col">
        <div class="sidebar-widget sidebar-quote-box">
          <div class="sidebar-quote-badge">Instant 60s</div>
          <h3>Get Free Moving Quote</h3>
          <p>Planning your move in Calgary or across Alberta? Get guaranteed upfront rates.</p>
          <form id="blogSidebarQuoteForm" class="sidebar-quick-form" onsubmit="handleBlogQuoteSubmit(event)">
            <input type="text" name="name" placeholder="Your Name" required />
            <input type="tel" name="phone" placeholder="Phone Number *" required />
            <input type="text" name="fromAddress" placeholder="Moving From" />
            <input type="text" name="toAddress" placeholder="Moving To" />
            <select name="serviceType">
              <option value="Residential Moving">Residential Moving</option>
              <option value="Commercial Moving">Commercial Moving</option>
              <option value="Long Distance Moving">Long Distance Moving</option>
              <option value="Packing & Storage">Packing &amp; Storage</option>
            </select>
            <button type="submit" class="btn-sidebar-submit">
              <span>Get Free Estimate &rarr;</span>
            </button>
            <div id="blogQuoteStatus" style="display:none;margin-top:10px;font-size:13px;"></div>
          </form>
        </div>

        <div class="sidebar-widget" id="tocWidget">
          <h4>Table of Contents</h4>
          <ul id="tocList" class="toc-list"></ul>
        </div>
      </aside>
    </div>
  </div>
</section>
  `.trim();
}

export interface UpsertBlogInput {
  slug: string;
  title: string;
  category?: string;
  readTime?: string;
  featuredImage?: string;
  excerpt?: string;
  contentHtml: string;
  lastmod?: string;
  seo?: {
    title?: string;
    description?: string;
    canonical?: string;
    robots?: string | null;
    keywords?: string | null;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    twitterCard?: string;
    jsonLd?: Array<Record<string, unknown>>;
  };
}

export async function upsertBlogPostInDb(input: UpsertBlogInput): Promise<{
  slug: string;
  route: string;
}> {
  await ensureContentTables();
  const pool = getPool();

  const cleanSlug = input.slug
    .toLowerCase()
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-");

  const route = `/${cleanSlug}/`;
  const url = `https://alldaymovers.ca${route}`;
  const lastmod = input.lastmod || new Date().toISOString().split("T")[0];
  const category = input.category?.trim() || "Moving Guides";
  const readTime = input.readTime?.trim() || "4 min read";
  const featuredImage =
    input.featuredImage?.trim() || "/assets/images/logo.png";
  const excerpt = input.excerpt?.trim() || "";

  const seoTitle = input.seo?.title?.trim() || `${input.title} | All Day Movers`;
  const seoDesc =
    input.seo?.description?.trim() ||
    excerpt ||
    `${input.title} - Moving tips and guides from All Day Movers Calgary.`;
  const canonical = input.seo?.canonical?.trim() || url;
  const ogImage = input.seo?.ogImage?.trim() || featuredImage;

  const seoObj: PageSeo = {
    title: seoTitle,
    description: seoDesc,
    canonical,
    robots: input.seo?.robots || null,
    keywords:
      input.seo?.keywords?.trim() ||
      `${input.title}, Calgary moving tips, ${category}, All Day Movers`,
    openGraph: {
      "og:title": input.seo?.ogTitle?.trim() || seoTitle,
      "og:description": input.seo?.ogDescription?.trim() || seoDesc,
      "og:type": "article",
      "og:url": canonical,
      "og:image": ogImage,
    },
    twitter: {
      "twitter:card": input.seo?.twitterCard || "summary_large_image",
      "twitter:title": input.seo?.ogTitle?.trim() || seoTitle,
      "twitter:description": input.seo?.ogDescription?.trim() || seoDesc,
      "twitter:image": ogImage,
    },
    jsonLd:
      input.seo?.jsonLd && input.seo.jsonLd.length > 0
        ? input.seo.jsonLd
        : [
            {
              "@context": "https://schema.org",
              "@type": "BlogPosting",
              headline: input.title,
              description: seoDesc,
              image: ogImage.startsWith("http")
                ? ogImage
                : `https://alldaymovers.ca${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`,
              datePublished: lastmod,
              dateModified: lastmod,
              author: {
                "@type": "Organization",
                name: "All Day Movers",
              },
              publisher: {
                "@type": "Organization",
                name: "All Day Movers",
                logo: {
                  "@type": "ImageObject",
                  url: "https://alldaymovers.ca/assets/images/logo.png",
                },
              },
              mainEntityOfPage: canonical,
            },
          ],
  };

  const bodyHtml = buildBlogPostBodyHtml({
    title: input.title,
    slug: cleanSlug,
    category,
    readTime,
    featuredImage,
    excerpt,
    contentHtml: input.contentHtml,
    lastmod,
  });

  await pool.execute(
    `INSERT INTO blog_posts (
      slug, route, title, seo_title, description, featured_image, excerpt, category, read_time, content_html, lastmod
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      route = VALUES(route),
      title = VALUES(title),
      seo_title = VALUES(seo_title),
      description = VALUES(description),
      featured_image = VALUES(featured_image),
      excerpt = VALUES(excerpt),
      category = VALUES(category),
      read_time = VALUES(read_time),
      content_html = VALUES(content_html),
      lastmod = VALUES(lastmod)`,
    [
      cleanSlug,
      route,
      input.title,
      seoTitle,
      seoDesc,
      featuredImage,
      excerpt,
      category,
      readTime,
      input.contentHtml,
      lastmod,
    ]
  );

  await pool.execute(
    `INSERT INTO pages (
      slug, route, url, page_type, title, description, canonical, h1,
      main_id, main_class, is_main_wrapper,
      seo_json, stylesheets_json, scripts_json, inline_styles_json, inline_scripts_json,
      body_html, lastmod, priority, changefreq
    ) VALUES (?, ?, ?, 'blog-post', ?, ?, ?, ?, NULL, NULL, 0, ?, ?, '[]', '[]', '[]', ?, ?, 0.80, 'monthly')
    ON DUPLICATE KEY UPDATE
      route = VALUES(route),
      url = VALUES(url),
      page_type = 'blog-post',
      title = VALUES(title),
      description = VALUES(description),
      canonical = VALUES(canonical),
      h1 = VALUES(h1),
      seo_json = VALUES(seo_json),
      stylesheets_json = VALUES(stylesheets_json),
      body_html = VALUES(body_html),
      lastmod = VALUES(lastmod)`,
    [
      cleanSlug,
      route,
      url,
      seoTitle,
      seoDesc,
      canonical,
      input.title,
      JSON.stringify(seoObj),
      JSON.stringify(["/assets/css/blog.css"]),
      bodyHtml,
      lastmod,
    ]
  );

  return { slug: cleanSlug, route };
}

export async function deleteBlogPostFromDb(slug: string): Promise<void> {
  await ensureContentTables();
  const pool = getPool();
  await pool.execute(`DELETE FROM blog_posts WHERE slug = ?`, [slug]);
  await pool.execute(`DELETE FROM pages WHERE slug = ? AND page_type = 'blog-post'`, [slug]);
}

interface BlogRow extends RowDataPacket {
  slug: string;
  route: string;
  title: string;
  seo_title: string | null;
  description: string | null;
  featured_image: string | null;
  excerpt: string | null;
  category: string | null;
  read_time: string | null;
  content_html: string | null;
  lastmod: string | null;
}

export interface AdminBlogItem extends BlogPostSummary {
  category: string;
  readTime: string;
  contentHtml: string | null;
  source: "mysql" | "json";
}

export async function listBlogPostsFromDb(): Promise<AdminBlogItem[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    await ensureContentTables();
    const pool = getPool();
    const [rows] = await pool.query<BlogRow[]>(
      `SELECT slug, route, title, seo_title, description, featured_image, excerpt, category, read_time, content_html, lastmod
       FROM blog_posts
       ORDER BY lastmod DESC, id DESC`
    );
    return rows.map((r) => ({
      slug: r.slug,
      route: r.route,
      title: r.title,
      seoTitle: r.seo_title || r.title,
      description: r.description || "",
      featuredImage: r.featured_image || "/assets/images/logo.png",
      excerpt: r.excerpt || "",
      category: r.category || "Moving Guides",
      readTime: r.read_time || "4 min read",
      contentHtml: r.content_html || null,
      lastmod: r.lastmod || "2026-12-05",
      source: "mysql",
    }));
  } catch (err) {
    console.warn("[listBlogPostsFromDb]", err);
    return [];
  }
}

export async function updatePageSeoInDb(
  slug: string,
  seo: PageSeo,
  routeFallback?: { route: string; url: string; pageType: string; bodyHtml: string; stylesheets: string[]; scripts: string[]; inlineStyles: string[]; inlineScripts: string[]; mainId: string | null; mainClass: string | null; isMainWrapper: boolean; h1: string }
): Promise<void> {
  await ensureContentTables();
  const pool = getPool();

  const [existing] = await pool.execute<RowDataPacket[]>(
    `SELECT slug FROM pages WHERE slug = ? LIMIT 1`,
    [slug]
  );

  if (existing.length > 0) {
    await pool.execute(
      `UPDATE pages
       SET title = ?, description = ?, canonical = ?, seo_json = ?
       WHERE slug = ?`,
      [
        seo.title,
        seo.description || null,
        seo.canonical || null,
        JSON.stringify(seo),
        slug,
      ]
    );
  } else if (routeFallback) {
    await pool.execute(
      `INSERT INTO pages (
        slug, route, url, page_type, title, description, canonical, h1,
        main_id, main_class, is_main_wrapper,
        seo_json, stylesheets_json, scripts_json, inline_styles_json, inline_scripts_json, body_html
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        routeFallback.route,
        routeFallback.url,
        routeFallback.pageType,
        seo.title,
        seo.description || null,
        seo.canonical || null,
        routeFallback.h1,
        routeFallback.mainId,
        routeFallback.mainClass,
        routeFallback.isMainWrapper ? 1 : 0,
        JSON.stringify(seo),
        JSON.stringify(routeFallback.stylesheets),
        JSON.stringify(routeFallback.scripts),
        JSON.stringify(routeFallback.inlineStyles),
        JSON.stringify(routeFallback.inlineScripts),
        routeFallback.bodyHtml,
      ]
    );
  } else {
    throw new Error(`Page "${slug}" not found in database.`);
  }
}

export async function createPageSeoInDb(input: {
  slug: string;
  route: string;
  pageType: string;
  seo: PageSeo;
}): Promise<{ slug: string; route: string }> {
  await ensureContentTables();
  const pool = getPool();

  const cleanSlug =
    input.slug
      .toLowerCase()
      .trim()
      .replace(/^\/+|\/+$/g, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-{2,}/g, "-") || "index";

  const cleanRoute =
    input.route.trim() ||
    (cleanSlug === "index" ? "/" : `/${cleanSlug}/`);
  const normalizedRoute = cleanRoute.startsWith("/")
    ? cleanRoute
    : `/${cleanRoute}`;
  const url = `https://alldaymovers.ca${normalizedRoute}`;
  const pageType = input.pageType?.trim() || "core";

  const [existing] = await pool.execute<RowDataPacket[]>(
    `SELECT slug FROM pages WHERE slug = ? LIMIT 1`,
    [cleanSlug]
  );
  if (existing.length > 0) {
    throw new Error(`A page with slug "${cleanSlug}" already exists. Use Edit instead.`);
  }

  await pool.execute(
    `INSERT INTO pages (
      slug, route, url, page_type, title, description, canonical, h1,
      main_id, main_class, is_main_wrapper,
      seo_json, stylesheets_json, scripts_json, inline_styles_json, inline_scripts_json,
      body_html, lastmod, priority, changefreq
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'mainContent', NULL, 1, ?, '[]', '[]', '[]', '[]', ?, ?, 0.80, 'weekly')`,
    [
      cleanSlug,
      normalizedRoute,
      url,
      pageType,
      input.seo.title,
      input.seo.description || null,
      input.seo.canonical || url,
      input.seo.title,
      JSON.stringify({
        ...input.seo,
        canonical: input.seo.canonical || url,
      }),
      `<section style="padding: 80px 0;"><div class="site-container"><h1>${escapeHtml(input.seo.title)}</h1><p>${escapeHtml(input.seo.description || "")}</p></div></section>`,
      new Date().toISOString().split("T")[0],
    ]
  );

  return { slug: cleanSlug, route: normalizedRoute };
}

export async function deletePageFromDb(slug: string): Promise<number> {
  await ensureContentTables();
  const pool = getPool();
  const [res] = await pool.execute<RowDataPacket[] & { affectedRows?: number }>(
    `DELETE FROM pages WHERE slug = ?`,
    [slug]
  );
  return Number((res as unknown as { affectedRows?: number }).affectedRows || 0);
}
