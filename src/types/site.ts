export interface RouteSummary {
  slug: string;
  route: string;
  pageType: string;
  title: string;
  description: string;
  h1: string;
  lastmod: string;
  priority: number;
  changefreq: string;
}

export interface LocationItem {
  slug: string;
  route: string;
  city: string;
  isLongDistance: boolean;
  h1: string;
  description: string;
}

export interface BlogPostSummary {
  slug: string;
  route: string;
  title: string;
  seoTitle: string;
  description: string;
  featuredImage: string;
  excerpt: string;
  lastmod: string;
}

export interface PageSeo {
  title: string;
  description: string;
  canonical: string;
  robots: string | null;
  keywords: string | null;
  openGraph: Record<string, string>;
  twitter: Record<string, string>;
  jsonLd: Array<Record<string, unknown>>;
}

export interface PageData {
  slug: string;
  route: string;
  url: string;
  pageType: string;
  mainId: string | null;
  mainClass: string | null;
  isMainWrapper: boolean;
  seo: PageSeo;
  stylesheets: string[];
  scripts: string[];
  inlineStyles: string[];
  inlineScripts: string[];
  bodyHtml: string;
}
