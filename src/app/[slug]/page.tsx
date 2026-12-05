import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  buildNextMetadata,
  getAllRoutes,
  getPageDataAsync,
} from "@/lib/site-data";
import { PageContentRenderer } from "@/components/PageContentRenderer";
import { JsonLd } from "@/components/JsonLd";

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
  const page = await getPageDataAsync(slug);

  if (!page) {
    notFound();
  }

  return (
    <>
      <JsonLd schemas={page.seo.jsonLd} />
      <PageContentRenderer page={page} />
    </>
  );
}
