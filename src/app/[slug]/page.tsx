import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  buildNextMetadata,
  getAllRoutes,
  getPageDataAsync,
} from "@/lib/site-data";
import { applyDynamicFaqsToPage } from "@/lib/faqs-db";
import { PageContentRenderer } from "@/components/PageContentRenderer";
import { HeadJsonLdSync } from "@/components/HeadJsonLdSync";

export const dynamic = "force-dynamic";

const DEDICATED_SLUGS = new Set(["index", "blog", "locations"]);

export function generateStaticParams() {
  return getAllRoutes()
    .filter((r) => !DEDICATED_SLUGS.has(r.slug))
    .map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug.includes(".")) return {};
  const page = await getPageDataAsync(slug);
  if (!page) return {};
  return buildNextMetadata(page);
}

export default async function DynamicSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug.includes(".")) {
    notFound();
  }
  const rawPage = await getPageDataAsync(slug);

  if (!rawPage) {
    notFound();
  }

  const page = await applyDynamicFaqsToPage(
    rawPage,
    slug === "faqs" ? "faqs" : "other",
    { slug, pageType: rawPage.pageType }
  );

  return (
    <>
      <HeadJsonLdSync schemas={page.seo.jsonLd} />
      <PageContentRenderer page={page} />
    </>
  );
}
