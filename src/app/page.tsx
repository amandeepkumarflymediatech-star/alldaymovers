import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildNextMetadata, getPageDataAsync } from "@/lib/site-data";
import { applyDynamicFaqsToPage } from "@/lib/faqs-db";
import { PageContentRenderer } from "@/components/PageContentRenderer";
import { HeadJsonLdSync } from "@/components/HeadJsonLdSync";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageDataAsync("index");
  if (!page) return {};
  return buildNextMetadata(page);
}

export default async function HomePage() {
  const rawPage = await getPageDataAsync("index");
  if (!rawPage) {
    notFound();
  }
  const page = await applyDynamicFaqsToPage(rawPage, "home");

  return (
    <>
      <HeadJsonLdSync schemas={page.seo.jsonLd} />
      <PageContentRenderer page={page} />
    </>
  );
}
