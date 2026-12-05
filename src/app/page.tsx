import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildNextMetadata, getPageDataAsync } from "@/lib/site-data";
import { PageContentRenderer } from "@/components/PageContentRenderer";
import { JsonLd } from "@/components/JsonLd";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageDataAsync("index");
  if (!page) return {};
  return buildNextMetadata(page);
}

export default async function HomePage() {
  const page = await getPageDataAsync("index");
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
