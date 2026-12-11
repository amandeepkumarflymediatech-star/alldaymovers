import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  buildNextMetadata,
  getBlogIndexSlug,
  getMergedBlogPostsAsync,
  getPageDataAsync,
} from "@/lib/site-data";
import { listBlogPostsFromDb } from "@/lib/admin-content-db";
import {
  applyDynamicFaqsToPage,
  getFaqDisplaySettings,
  listFaqs,
} from "@/lib/faqs-db";
import { PageContentRenderer } from "@/components/PageContentRenderer";
import { HeadJsonLdSync } from "@/components/HeadJsonLdSync";
import { DynamicFaqSection } from "@/components/DynamicFaqSection";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageDataAsync("blog");
  if (!page) return {};
  return buildNextMetadata(page);
}

function formatShortDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; page?: string }>;
}) {
  const resolved = await searchParams;
  const dbPosts = await listBlogPostsFromDb();

  // If MySQL has blog posts (seeded or created via Admin Panel), render dynamically
  if (dbPosts.length > 0) {
    const allPosts = await getMergedBlogPostsAsync();
    const [rawBlogPage, faqSettings] = await Promise.all([
      getPageDataAsync("blog"),
      getFaqDisplaySettings(),
    ]);
    const showDynamicFaqs = faqSettings.scope === "all_pages";
    const blogFaqs = showDynamicFaqs
      ? await listFaqs({ activeOnly: true, otherPagesOnly: true })
      : [];
    const blogPageWithFaqs = rawBlogPage
      ? await applyDynamicFaqsToPage(rawBlogPage, "other", {
          slug: rawBlogPage.slug,
          pageType: rawBlogPage.pageType,
        })
      : null;
    const categories = Array.from(
      new Set(allPosts.map((p) => p.category || "Moving Guides"))
    );
    const activeCat = resolved.cat?.trim() || "";
    const filtered = activeCat
      ? allPosts.filter(
          (p) => (p.category || "Moving Guides").toLowerCase() === activeCat.toLowerCase()
        )
      : allPosts;

    const perPage = 9;
    const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
    const currentPage = Math.min(
      Math.max(Number(resolved.page || "1") || 1, 1),
      totalPages
    );
    const pagePosts = filtered.slice(
      (currentPage - 1) * perPage,
      currentPage * perPage
    );

    return (
      <>
        {blogPageWithFaqs && (
          <HeadJsonLdSync schemas={blogPageWithFaqs.seo.jsonLd} />
        )}
        <link rel="stylesheet" href="/assets/css/blog.css" precedence="medium" />

        <section className="blog-hero">
          <div className="site-container">
            <h1>Moving Guides &amp; Insights</h1>
            <p>
              Expert packing advice, cost-saving relocation checklists, and
              insider tips from Calgary&apos;s most trusted moving team.
            </p>

            <div className="blog-filter">
              <Link href="/blog/" className={!activeCat ? "active" : ""}>
                All Articles
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/blog/?cat=${encodeURIComponent(cat)}`}
                  className={
                    activeCat.toLowerCase() === cat.toLowerCase() ? "active" : ""
                  }
                >
                  {cat}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {showDynamicFaqs && blogFaqs.length > 0 && faqSettings.position === "top" && (
          <DynamicFaqSection faqs={blogFaqs} settings={faqSettings} />
        )}

        <section className="blog-section">
          <div className="site-container">
            <div className="blog-grid">
              {pagePosts.map((post) => (
                <article key={post.slug} className="blog-card">
                  <Link href={post.route} className="blog-card-img-wrap">
                    <img
                      src={post.featuredImage || "/assets/images/logo.png"}
                      alt={post.title}
                      className="blog-card-img"
                      loading="lazy"
                    />
                  </Link>

                  <div className="blog-card-body">
                    <span className="blog-card-cat">
                      {post.category || "Moving Guides"}
                    </span>

                    <h2 className="blog-card-title">
                      <Link href={post.route}>{post.title}</Link>
                    </h2>

                    {post.excerpt && (
                      <p className="blog-card-excerpt">{post.excerpt}</p>
                    )}

                    <div className="blog-card-footer">
                      <div className="blog-card-meta">
                        <span>{formatShortDate(post.lastmod)}</span>
                        <span>• {post.readTime || "4 min read"}</span>
                      </div>
                      <Link href={post.route} className="blog-card-read-more">
                        <span>Read Article</span> →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "10px",
                  marginTop: "40px",
                }}
              >
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                  (num) => {
                    const href = activeCat
                      ? `/blog/?cat=${encodeURIComponent(activeCat)}&page=${num}`
                      : `/blog/?page=${num}`;
                    const isActive = num === currentPage;
                    return (
                      <Link
                        key={num}
                        href={href}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          background: isActive ? "#0f172a" : "#ffffff",
                          color: isActive ? "#f3ae0f" : "#0f172a",
                          fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        {num}
                      </Link>
                    );
                  }
                )}
              </div>
            )}
          </div>
        </section>

        {showDynamicFaqs &&
          blogFaqs.length > 0 &&
          faqSettings.position === "bottom" && (
            <DynamicFaqSection faqs={blogFaqs} settings={faqSettings} />
          )}
      </>
    );
  }

  // Fallback to pre-extracted blog index HTML when MySQL has no blog rows yet
  const slug = getBlogIndexSlug(resolved.cat, resolved.page);
  const rawPage =
    (await getPageDataAsync(slug)) || (await getPageDataAsync("blog"));

  if (!rawPage) {
    notFound();
  }

  const page = await applyDynamicFaqsToPage(rawPage, "other", {
    slug: rawPage.slug,
    pageType: rawPage.pageType,
  });

  return (
    <>
      <HeadJsonLdSync schemas={page.seo.jsonLd} />
      <PageContentRenderer page={page} />
    </>
  );
}
