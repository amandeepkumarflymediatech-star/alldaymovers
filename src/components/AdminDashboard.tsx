"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { PageSeo } from "@/types/site";
import { Pagination } from "./Pagination";
import {
  showConfirmDialog,
  showErrorAlert,
  showSuccessAlert,
  showSuccessToast,
} from "@/lib/swal";

const BlogCkEditor = dynamic(
  () => import("./BlogCkEditor").then((m) => m.BlogCkEditor),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          padding: 20,
          border: "1px solid #cbd5e1",
          borderRadius: 8,
          background: "#f8fafc",
          color: "#64748b",
          fontSize: 13.5,
        }}
      >
        Loading rich text editor...
      </div>
    ),
  }
);

type TabKey = "blogs" | "seo" | "faqs" | "scripts" | "inquiries";

interface SessionState {
  loading: boolean;
  authenticated: boolean;
  adminConfigured: boolean;
  dbConfigured: boolean;
}

interface BlogListItem {
  slug: string;
  route: string;
  title: string;
  seoTitle: string;
  description: string;
  featuredImage: string;
  excerpt: string;
  category: string;
  readTime: string;
  lastmod: string;
  source: "mysql" | "json";
}

interface SeoPageItem {
  slug: string;
  route: string;
  pageType: string;
  title: string;
  description: string;
  source?: "mysql" | "json";
}

interface FaqItemRow {
  id: number;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  showOnHome: boolean;
  showOnFaqPage: boolean;
  showOnOtherPages?: boolean;
  isActive: boolean;
}

type FaqPositionSetting = "top" | "bottom";
type FaqScopeSetting = "missing_faq_pages" | "all_pages" | "home_and_faqs";

interface InquiryRow {
  id: number;
  form_type: string;
  full_name: string | null;
  company_name: string | null;
  phone: string | null;
  email: string | null;
  service: string | null;
  moving_from: string | null;
  moving_to: string | null;
  move_date: string | null;
  message: string | null;
  email_sent: number;
  status: string;
  created_at: string;
}

interface ScriptPreset {
  id: string;
  name: string;
  target: "head" | "footer";
  description: string;
  snippet: string;
}

const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: "ga4",
    name: "Google Analytics 4 (gtag.js)",
    target: "head",
    description: "Standard GA4 tracking script for <head>.",
    snippet: `<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n  gtag('config', 'G-XXXXXXXXXX');\n</script>`,
  },
  {
    id: "gtm-head",
    name: "Google Tag Manager (Head)",
    target: "head",
    description: "GTM container loader for <head>.",
    snippet: `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':\nnew Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],\nj=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=\n'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);\n})(window,document,'script','dataLayer','GTM-XXXXXXX');</script>`,
  },
  {
    id: "gtm-footer",
    name: "Google Tag Manager (NoScript Footer)",
    target: "footer",
    description: "Fallback noscript iframe for GTM.",
    snippet: `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-XXXXXXX" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`,
  },
  {
    id: "meta-pixel",
    name: "Meta (Facebook) Pixel",
    target: "head",
    description: "Facebook Pixel base code for <head>.",
    snippet: `<script>\n!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?\nn.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;\nn.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;\nt.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,\ndocument,'script','https://connect.facebook.net/en_US/fbevents.js');\nfbq('init', 'YOUR_PIXEL_ID');\nfbq('track', 'PageView');\n</script>`,
  },
  {
    id: "clarity",
    name: "Microsoft Clarity",
    target: "head",
    description: "Heatmaps and session recordings.",
    snippet: `<script type="text/javascript">\n(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};\nt=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;\ny=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);\n})(window, document, "clarity", "script", "YOUR_CLARITY_ID");\n</script>`,
  },
  {
    id: "gsc-verify",
    name: "Google Site Verification Meta Tag",
    target: "head",
    description: "Search Console HTML meta verification.",
    snippet: `<meta name="google-site-verification" content="YOUR_VERIFICATION_TOKEN" />`,
  },
  {
    id: "tawk",
    name: "Tawk.to Live Chat Widget",
    target: "footer",
    description: "Live chat widget injected before </body>.",
    snippet: `<script type="text/javascript">\nvar Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();\n(function(){var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];\ns1.async=true;s1.src='https://embed.tawk.to/YOUR_PROPERTY_ID/default';s1.charset='UTF-8';\ns1.setAttribute('crossorigin','*');s0.parentNode.insertBefore(s1,s0);})();\n</script>`,
  },
  {
    id: "custom-style",
    name: "Custom Global CSS Block",
    target: "head",
    description: "Override site-wide styles from Admin.",
    snippet: `<style>\n/* Custom global styles */\n</style>`,
  },
];

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const TAB_META: Record<TabKey, { title: string; subtitle: string }> = {
  blogs: {
    title: "Blog Posts",
    subtitle: "Create, edit, publish, and manage blog SEO in MySQL",
  },
  seo: {
    title: "SEO Manager",
    subtitle: "Create, edit & manage meta tags, Open Graph, Twitter cards & JSON-LD",
  },
  faqs: {
    title: "FAQs Manager",
    subtitle: "Manage dynamic FAQ accordions, FAQPage schema, and Top/Bottom page position",
  },
  scripts: {
    title: "Global Header & Footer Scripts",
    subtitle: "Paste analytics, pixels, verification tags & chat widgets site-wide",
  },
  inquiries: {
    title: "Booking & Contact Inquiries",
    subtitle: "Review customer quote bookings and contact requests stored in MySQL",
  },
};

export function AdminDashboard() {
  const [session, setSession] = useState<SessionState>({
    loading: true,
    authenticated: false,
    adminConfigured: true,
    dbConfigured: true,
  });
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("blogs");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Blogs state + pagination
  const [blogs, setBlogs] = useState<BlogListItem[]>([]);
  const [blogSearch, setBlogSearch] = useState("");
  const [blogPage, setBlogPage] = useState(1);
  const [blogPageSize, setBlogPageSize] = useState(10);
  const [editingBlogSlug, setEditingBlogSlug] = useState<string | null>(null);
  const [showBlogEditor, setShowBlogEditor] = useState(false);
  const [blogTitle, setBlogTitle] = useState("");
  const [blogSlug, setBlogSlug] = useState("");
  const [blogCategory, setBlogCategory] = useState("Moving Guides");
  const [blogReadTime, setBlogReadTime] = useState("4 min read");
  const [blogLastmod, setBlogLastmod] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [blogFeaturedImage, setBlogFeaturedImage] = useState(
    "/assets/images/logo.png"
  );
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogContentHtml, setBlogContentHtml] = useState("<p></p>");
  const [blogPreviewMode, setBlogPreviewMode] = useState(false);
  const [blogSeoTitle, setBlogSeoTitle] = useState("");
  const [blogSeoDesc, setBlogSeoDesc] = useState("");
  const [blogSeoCanonical, setBlogSeoCanonical] = useState("");
  const [blogSeoRobots, setBlogSeoRobots] = useState("");
  const [blogSeoKeywords, setBlogSeoKeywords] = useState("");
  const [blogOgTitle, setBlogOgTitle] = useState("");
  const [blogOgDesc, setBlogOgDesc] = useState("");
  const [blogOgImage, setBlogOgImage] = useState("");
  const [blogJsonLdText, setBlogJsonLdText] = useState("");
  const [savingBlog, setSavingBlog] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // SEO Manager state + pagination
  const [seoPages, setSeoPages] = useState<SeoPageItem[]>([]);
  const [seoSearch, setSeoSearch] = useState("");
  const [seoTypeFilter, setSeoTypeFilter] = useState("all");
  const [seoPage, setSeoPage] = useState(1);
  const [seoPageSize, setSeoPageSize] = useState(10);
  const [selectedSeoSlug, setSelectedSeoSlug] = useState<string | null>(null);
  const [seoCreateMode, setSeoCreateMode] = useState(false);
  const [newSeoSlug, setNewSeoSlug] = useState("");
  const [newSeoRoute, setNewSeoRoute] = useState("");
  const [newSeoPageType, setNewSeoPageType] = useState("core");
  const [seoDraft, setSeoDraft] = useState<PageSeo | null>(null);
  const [seoJsonLdText, setSeoJsonLdText] = useState("[]");
  const [savingSeo, setSavingSeo] = useState(false);
  const seoEditorRef = useRef<HTMLDivElement | null>(null);

  // FAQs state + pagination
  const [faqs, setFaqs] = useState<FaqItemRow[]>([]);
  const [faqSearch, setFaqSearch] = useState("");
  const [faqPage, setFaqPage] = useState(1);
  const [faqPageSize, setFaqPageSize] = useState(10);
  const [showFaqEditor, setShowFaqEditor] = useState(false);
  const [editingFaqId, setEditingFaqId] = useState<number | null>(null);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [faqCategory, setFaqCategory] = useState("General");
  const [faqSortOrder, setFaqSortOrder] = useState(0);
  const [faqShowOnHome, setFaqShowOnHome] = useState(true);
  const [faqShowOnFaqPage, setFaqShowOnFaqPage] = useState(true);
  const [faqShowOnOtherPages, setFaqShowOnOtherPages] = useState(true);
  const [faqIsActive, setFaqIsActive] = useState(true);
  const [savingFaq, setSavingFaq] = useState(false);

  // FAQ Display Position & Scope Settings
  const [faqPosition, setFaqPosition] = useState<FaqPositionSetting>("bottom");
  const [faqScope, setFaqScope] = useState<FaqScopeSetting>("missing_faq_pages");
  const [faqSectionSubtitle, setFaqSectionSubtitle] = useState("Frequently Asked Questions");
  const [faqSectionTitle, setFaqSectionTitle] = useState("Complete FAQs");
  const [faqSectionDescription, setFaqSectionDescription] = useState(
    "Find immediate answers to all common questions regarding pricing, booking, packing, and long-distance moving."
  );
  const [savingFaqSettings, setSavingFaqSettings] = useState(false);

  // Global Scripts state + preset pagination
  const [globalHeadScripts, setGlobalHeadScripts] = useState("");
  const [globalFooterScripts, setGlobalFooterScripts] = useState("");
  const [savingScripts, setSavingScripts] = useState(false);
  const [scriptPresetPage, setScriptPresetPage] = useState(1);
  const [scriptPresetPageSize, setScriptPresetPageSize] = useState(4);

  // Inquiries state + pagination
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState("");
  const [inquirySearch, setInquirySearch] = useState("");
  const [inqPage, setInqPage] = useState(1);
  const [inqPageSize, setInqPageSize] = useState(10);

  const loadAllData = useCallback(async () => {
    const [blogsRes, seoRes, faqsRes, scriptsRes, inqRes] = await Promise.all([
      fetch("/api/admin/blogs/"),
      fetch("/api/admin/seo/"),
      fetch("/api/admin/faqs/"),
      fetch("/api/admin/scripts/"),
      fetch("/api/admin/inquiries/"),
    ]);

    if (blogsRes.ok) {
      const b = (await blogsRes.json()) as { posts?: BlogListItem[] };
      setBlogs(b.posts || []);
    }
    if (seoRes.ok) {
      const s = (await seoRes.json()) as { pages?: SeoPageItem[] };
      setSeoPages(s.pages || []);
    }
    if (faqsRes.ok) {
      const f = (await faqsRes.json()) as {
        faqs?: FaqItemRow[];
        settings?: {
          position?: FaqPositionSetting;
          scope?: FaqScopeSetting;
          sectionSubtitle?: string;
          sectionTitle?: string;
          sectionDescription?: string;
        };
      };
      setFaqs(f.faqs || []);
      if (f.settings) {
        setFaqPosition(f.settings.position === "top" ? "top" : "bottom");
        setFaqScope(
          f.settings.scope === "all_pages" || f.settings.scope === "home_and_faqs"
            ? f.settings.scope
            : "missing_faq_pages"
        );
        if (f.settings.sectionSubtitle) {
          setFaqSectionSubtitle(f.settings.sectionSubtitle);
        }
        if (f.settings.sectionTitle) {
          setFaqSectionTitle(f.settings.sectionTitle);
        }
        if (f.settings.sectionDescription) {
          setFaqSectionDescription(f.settings.sectionDescription);
        }
      }
    }
    if (scriptsRes.ok) {
      const sc = (await scriptsRes.json()) as {
        globalHeadScripts?: string;
        globalFooterScripts?: string;
      };
      setGlobalHeadScripts(sc.globalHeadScripts || "");
      setGlobalFooterScripts(sc.globalFooterScripts || "");
    }
    if (inqRes.ok) {
      const iq = (await inqRes.json()) as { inquiries?: InquiryRow[] };
      setInquiries(iq.inquiries || []);
    }
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session/");
      const data = (await res.json()) as {
        authenticated: boolean;
        adminConfigured: boolean;
        dbConfigured: boolean;
      };
      setSession({
        loading: false,
        authenticated: data.authenticated,
        adminConfigured: data.adminConfigured,
        dbConfigured: data.dbConfigured,
      });
      if (data.authenticated) {
        await loadAllData();
      }
    } catch {
      setSession((prev) => ({ ...prev, loading: false }));
    }
  }, [loadAllData]);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const prevMargin = document.body.style.margin;
    document.body.style.margin = "0";
    return () => {
      document.body.style.margin = prevMargin;
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        await showErrorAlert("Login Failed", data.message || "Invalid admin password.");
        return;
      }
      setPassword("");
      await checkSession();
      void showSuccessToast("Signed in to Admin Panel");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    const ok = await showConfirmDialog({
      title: "Sign Out?",
      text: "You will need to re-enter your admin password to return.",
      confirmText: "Sign Out",
    });
    if (!ok) return;

    await fetch("/api/admin/logout/", { method: "POST" });
    setSession((prev) => ({ ...prev, authenticated: false }));
    void showSuccessToast("Signed out");
  };

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  // Blog Editor Actions
  const openNewBlog = () => {
    setEditingBlogSlug(null);
    setBlogTitle("");
    setBlogSlug("");
    setBlogCategory("Moving Guides");
    setBlogReadTime("4 min read");
    setBlogLastmod(new Date().toISOString().split("T")[0]);
    setBlogFeaturedImage("/assets/images/logo.png");
    setBlogExcerpt("");
    setBlogContentHtml(
      "<h2>Introduction</h2>\n<p>Write your article content here...</p>"
    );
    setBlogSeoTitle("");
    setBlogSeoDesc("");
    setBlogSeoCanonical("");
    setBlogSeoRobots("index, follow");
    setBlogSeoKeywords("");
    setBlogOgTitle("");
    setBlogOgDesc("");
    setBlogOgImage("");
    setBlogJsonLdText("");
    setBlogPreviewMode(false);
    setShowBlogEditor(true);
  };

  const openEditBlog = async (slug: string) => {
    const res = await fetch(`/api/admin/blogs/${encodeURIComponent(slug)}/`);
    if (!res.ok) {
      await showErrorAlert("Error", "Failed to load blog post details.");
      return;
    }
    const data = (await res.json()) as {
      post: {
        slug: string;
        title: string;
        category: string;
        readTime: string;
        featuredImage: string;
        excerpt: string;
        lastmod: string;
        contentHtml: string;
        seo: PageSeo | null;
      };
    };
    const p = data.post;
    setEditingBlogSlug(p.slug);
    setBlogTitle(p.title);
    setBlogSlug(p.slug);
    setBlogCategory(p.category || "Moving Guides");
    setBlogReadTime(p.readTime || "4 min read");
    setBlogLastmod(p.lastmod || new Date().toISOString().split("T")[0]);
    setBlogFeaturedImage(p.featuredImage || "/assets/images/logo.png");
    setBlogExcerpt(p.excerpt || "");
    setBlogContentHtml(p.contentHtml || "");
    setBlogSeoTitle(p.seo?.title || p.title);
    setBlogSeoDesc(p.seo?.description || p.excerpt || "");
    setBlogSeoCanonical(p.seo?.canonical || `https://alldaymovers.ca/${p.slug}/`);
    setBlogSeoRobots(p.seo?.robots || "");
    setBlogSeoKeywords(p.seo?.keywords || "");
    setBlogOgTitle(p.seo?.openGraph?.["og:title"] || "");
    setBlogOgDesc(p.seo?.openGraph?.["og:description"] || "");
    setBlogOgImage(p.seo?.openGraph?.["og:image"] || "");
    setBlogJsonLdText(
      p.seo?.jsonLd && p.seo.jsonLd.length > 0
        ? JSON.stringify(p.seo.jsonLd, null, 2)
        : ""
    );
    setBlogPreviewMode(false);
    setShowBlogEditor(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload/", { method: "POST", body: fd });
      const data = (await res.json()) as {
        success?: boolean;
        url?: string;
        message?: string;
      };
      if (res.ok && data.success && data.url) {
        setBlogFeaturedImage(data.url);
        if (!blogOgImage) setBlogOgImage(data.url);
        void showSuccessToast("Image uploaded", data.url);
      } else {
        await showErrorAlert("Upload Failed", data.message || "Image upload failed.");
      }
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();

    let parsedJsonLd: Array<Record<string, unknown>> | undefined;
    if (blogJsonLdText.trim()) {
      try {
        const parsed = JSON.parse(blogJsonLdText);
        parsedJsonLd = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        await showErrorAlert(
          "Invalid JSON-LD",
          "Please fix the JSON syntax in the Blog JSON-LD field."
        );
        return;
      }
    }

    setSavingBlog(true);
    try {
      const targetSlug = editingBlogSlug || slugify(blogSlug || blogTitle);
      const endpoint = editingBlogSlug
        ? `/api/admin/blogs/${encodeURIComponent(editingBlogSlug)}/`
        : "/api/admin/blogs/";
      const method = editingBlogSlug ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: targetSlug,
          title: blogTitle,
          category: blogCategory,
          readTime: blogReadTime,
          featuredImage: blogFeaturedImage,
          excerpt: blogExcerpt,
          contentHtml: blogContentHtml,
          lastmod: blogLastmod,
          seo: {
            title: blogSeoTitle || `${blogTitle} | All Day Movers`,
            description: blogSeoDesc || blogExcerpt,
            canonical:
              blogSeoCanonical || `https://alldaymovers.ca/${targetSlug}/`,
            robots: blogSeoRobots || null,
            keywords: blogSeoKeywords || null,
            ogTitle: blogOgTitle || blogSeoTitle || blogTitle,
            ogDescription: blogOgDesc || blogSeoDesc || blogExcerpt,
            ogImage: blogOgImage || blogFeaturedImage,
            jsonLd: parsedJsonLd,
          },
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        route?: string;
        message?: string;
      };
      if (!res.ok || !data.success) {
        await showErrorAlert("Save Failed", data.message || "Failed to save blog.");
        return;
      }
      setShowBlogEditor(false);
      await loadAllData();
      await showSuccessAlert(
        "Blog Published!",
        `Saved to MySQL and live at ${data.route}`
      );
    } finally {
      setSavingBlog(false);
    }
  };

  const handleDeleteBlog = async (slug: string) => {
    const confirmed = await showConfirmDialog({
      title: "Delete Blog Post?",
      text: `Are you sure you want to delete "/${slug}/" from MySQL? This cannot be undone.`,
      confirmText: "Yes, Delete",
      danger: true,
    });
    if (!confirmed) return;

    const res = await fetch(`/api/admin/blogs/${encodeURIComponent(slug)}/`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { success?: boolean; message?: string };
    if (res.ok && data.success) {
      await loadAllData();
      void showSuccessToast("Blog deleted", `/${slug}/ removed`);
    } else {
      await showErrorAlert("Delete Failed", data.message || "Unable to delete blog post.");
    }
  };

  // SEO Manager Actions
  const openNewSeo = () => {
    setSeoCreateMode(true);
    setSelectedSeoSlug("__new__");
    setNewSeoSlug("");
    setNewSeoRoute("/");
    setNewSeoPageType("core");
    setSeoDraft({
      title: "",
      description: "",
      canonical: "https://alldaymovers.ca/",
      robots: "index, follow",
      keywords: "",
      openGraph: {
        "og:title": "",
        "og:description": "",
        "og:image": "https://alldaymovers.ca/assets/images/logo.png",
        "og:type": "website",
      },
      twitter: {
        "twitter:card": "summary_large_image",
        "twitter:image": "https://alldaymovers.ca/assets/images/logo.png",
      },
      jsonLd: [],
    });
    setSeoJsonLdText("[]");
    if (window.innerWidth <= 1100) {
      setTimeout(() => {
        seoEditorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const openSeoEditor = async (slug: string) => {
    const res = await fetch(`/api/admin/seo/?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) {
      await showErrorAlert("Error", "Failed to load page SEO data.");
      return;
    }
    const data = (await res.json()) as { page: { slug: string; seo: PageSeo } };
    setSeoCreateMode(false);
    setSelectedSeoSlug(slug);
    setSeoDraft(data.page.seo);
    setSeoJsonLdText(JSON.stringify(data.page.seo.jsonLd || [], null, 2));
    if (window.innerWidth <= 1100) {
      setTimeout(() => {
        seoEditorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeoSlug || !seoDraft) return;

    let parsedJsonLd: Array<Record<string, unknown>> = [];
    if (seoJsonLdText.trim()) {
      try {
        const parsed = JSON.parse(seoJsonLdText);
        parsedJsonLd = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        await showErrorAlert(
          "Invalid JSON-LD",
          "Please fix the JSON syntax in the JSON-LD Structured Data box."
        );
        return;
      }
    }

    setSavingSeo(true);
    try {
      const updatedSeo: PageSeo = {
        ...seoDraft,
        jsonLd: parsedJsonLd,
      };
      const cleanSlug = seoCreateMode ? slugify(newSeoSlug) : selectedSeoSlug;
      if (!cleanSlug) {
        await showErrorAlert("Slug Required", "Please enter a valid URL slug.");
        return;
      }
      const res = await fetch("/api/admin/seo/", {
        method: seoCreateMode ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          seoCreateMode
            ? {
                slug: cleanSlug,
                route: newSeoRoute.trim() || `/${cleanSlug}/`,
                pageType: newSeoPageType,
                seo: updatedSeo,
              }
            : { slug: cleanSlug, seo: updatedSeo }
        ),
      });
      const data = (await res.json()) as {
        success?: boolean;
        slug?: string;
        route?: string;
        message?: string;
      };
      if (!res.ok || !data.success) {
        await showErrorAlert("Save Failed", data.message || "Failed to save SEO data.");
        return;
      }
      await loadAllData();
      setSeoCreateMode(false);
      setSelectedSeoSlug(data.slug || cleanSlug);
      await showSuccessAlert(
        seoCreateMode ? "SEO Entry Created!" : "SEO Saved!",
        `Saved SEO metadata for ${data.route}`
      );
    } finally {
      setSavingSeo(false);
    }
  };

  const handleDeleteSeo = async (slug: string, route: string) => {
    const confirmed = await showConfirmDialog({
      title: `Delete SEO entry "${route}"?`,
      text: "This removes the MySQL SEO record for this page (Seed JSON routes will revert to their built-in defaults).",
      confirmText: "Yes, Delete",
    });
    if (!confirmed) return;

    const res = await fetch(
      `/api/admin/seo/?slug=${encodeURIComponent(slug)}`,
      { method: "DELETE" }
    );
    const data = (await res.json()) as { success?: boolean; message?: string };
    if (res.ok && data.success) {
      if (selectedSeoSlug === slug) {
        setSelectedSeoSlug(null);
        setSeoDraft(null);
      }
      await loadAllData();
      void showSuccessToast("SEO entry deleted", route);
    } else {
      await showErrorAlert(
        "Delete Failed",
        data.message || "Unable to delete SEO record."
      );
    }
  };

  // FAQs Actions
  const openNewFaq = () => {
    setEditingFaqId(null);
    setFaqQuestion("");
    setFaqAnswer("");
    setFaqCategory("General");
    setFaqSortOrder(faqs.length + 1);
    setFaqShowOnHome(true);
    setFaqShowOnFaqPage(true);
    setFaqShowOnOtherPages(true);
    setFaqIsActive(true);
    setShowFaqEditor(true);
  };

  const openEditFaq = (faq: FaqItemRow) => {
    setEditingFaqId(faq.id);
    setFaqQuestion(faq.question);
    setFaqAnswer(faq.answer);
    setFaqCategory(faq.category || "General");
    setFaqSortOrder(faq.sortOrder ?? 0);
    setFaqShowOnHome(faq.showOnHome);
    setFaqShowOnFaqPage(faq.showOnFaqPage);
    setFaqShowOnOtherPages(faq.showOnOtherPages !== false);
    setFaqIsActive(faq.isActive);
    setShowFaqEditor(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFaq(true);
    try {
      const payload = {
        id: editingFaqId ?? undefined,
        question: faqQuestion,
        answer: faqAnswer,
        category: faqCategory,
        sortOrder: Number(faqSortOrder) || 0,
        showOnHome: faqShowOnHome,
        showOnFaqPage: faqShowOnFaqPage,
        showOnOtherPages: faqShowOnOtherPages,
        isActive: faqIsActive,
      };
      const res = await fetch("/api/admin/faqs/", {
        method: editingFaqId !== null ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        await showErrorAlert("Save Failed", data.message || "Failed to save FAQ.");
        return;
      }
      await loadAllData();
      setShowFaqEditor(false);
      await showSuccessAlert(
        editingFaqId !== null ? "FAQ Updated!" : "FAQ Created!",
        "Changes and FAQPage schema are now live on the website."
      );
    } finally {
      setSavingFaq(false);
    }
  };

  const handleSaveFaqSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFaqSettings(true);
    try {
      const res = await fetch("/api/admin/faqs/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveSettings",
          position: faqPosition,
          scope: faqScope,
          sectionSubtitle: faqSectionSubtitle,
          sectionTitle: faqSectionTitle,
          sectionDescription: faqSectionDescription,
        }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        await showErrorAlert(
          "Save Failed",
          data.message || "Failed to save FAQ placement settings."
        );
        return;
      }
      await loadAllData();
      await showSuccessAlert(
        "FAQ Placement Saved!",
        `Dynamic FAQs are now positioned at the ${faqPosition.toUpperCase()} of pages with FAQPage schema in <head>.`
      );
    } finally {
      setSavingFaqSettings(false);
    }
  };

  const handleDeleteFaq = async (faq: FaqItemRow) => {
    const confirmed = await showConfirmDialog({
      title: "Delete this FAQ?",
      text: faq.question,
      confirmText: "Yes, Delete",
    });
    if (!confirmed) return;

    const res = await fetch(`/api/admin/faqs/?id=${faq.id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { success?: boolean; message?: string };
    if (res.ok && data.success) {
      await loadAllData();
      void showSuccessToast("FAQ deleted", `Removed FAQ #${faq.id}`);
    } else {
      await showErrorAlert("Delete Failed", data.message || "Unable to delete FAQ.");
    }
  };

  // Global Scripts Actions
  const handleSaveScripts = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingScripts(true);
    try {
      const res = await fetch("/api/admin/scripts/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ globalHeadScripts, globalFooterScripts }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        await showErrorAlert("Save Failed", data.message || "Failed to save global scripts.");
        return;
      }
      await showSuccessAlert(
        "Global Scripts Saved!",
        "Header & Footer scripts are now active across all public pages."
      );
    } finally {
      setSavingScripts(false);
    }
  };

  const appendScriptPreset = (preset: ScriptPreset) => {
    if (preset.target === "head") {
      setGlobalHeadScripts((prev) =>
        prev.trim() ? `${prev.trim()}\n\n${preset.snippet}` : preset.snippet
      );
      void showSuccessToast("Added to Header Scripts", preset.name);
    } else {
      setGlobalFooterScripts((prev) =>
        prev.trim() ? `${prev.trim()}\n\n${preset.snippet}` : preset.snippet
      );
      void showSuccessToast("Added to Footer Scripts", preset.name);
    }
  };

  // Inquiries Actions
  const handleStatusChange = async (id: number, status: string) => {
    const res = await fetch("/api/admin/inquiries/", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setInquiries((prev) =>
        prev.map((row) => (row.id === id ? { ...row, status } : row))
      );
      void showSuccessToast(`Inquiry #${id} updated`, `Status: ${status}`);
    } else {
      await showErrorAlert("Update Failed", "Could not update inquiry status in MySQL.");
    }
  };

  // Filtered & paginated datasets
  const filteredBlogs = useMemo(() => {
    const q = blogSearch.toLowerCase().trim();
    if (!q) return blogs;
    return blogs.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q) ||
        (b.category || "").toLowerCase().includes(q)
    );
  }, [blogs, blogSearch]);

  const paginatedBlogs = useMemo(() => {
    const start = (blogPage - 1) * blogPageSize;
    return filteredBlogs.slice(start, start + blogPageSize);
  }, [filteredBlogs, blogPage, blogPageSize]);

  const filteredSeoPages = useMemo(() => {
    const q = seoSearch.toLowerCase().trim();
    return seoPages.filter((p) => {
      if (seoTypeFilter !== "all" && p.pageType !== seoTypeFilter) return false;
      if (!q) return true;
      return (
        p.route.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [seoPages, seoSearch, seoTypeFilter]);

  const paginatedSeoPages = useMemo(() => {
    const start = (seoPage - 1) * seoPageSize;
    return filteredSeoPages.slice(start, start + seoPageSize);
  }, [filteredSeoPages, seoPage, seoPageSize]);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.toLowerCase().trim();
    if (!q) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        (f.category || "").toLowerCase().includes(q)
    );
  }, [faqs, faqSearch]);

  const paginatedFaqs = useMemo(() => {
    const start = (faqPage - 1) * faqPageSize;
    return filteredFaqs.slice(start, start + faqPageSize);
  }, [filteredFaqs, faqPage, faqPageSize]);

  const paginatedPresets = useMemo(() => {
    const start = (scriptPresetPage - 1) * scriptPresetPageSize;
    return SCRIPT_PRESETS.slice(start, start + scriptPresetPageSize);
  }, [scriptPresetPage, scriptPresetPageSize]);

  const filteredInquiries = useMemo(() => {
    const q = inquirySearch.toLowerCase().trim();
    return inquiries.filter((i) => {
      if (inquiryFilter && i.status !== inquiryFilter) return false;
      if (!q) return true;
      return (
        (i.full_name || "").toLowerCase().includes(q) ||
        (i.company_name || "").toLowerCase().includes(q) ||
        (i.phone || "").toLowerCase().includes(q) ||
        (i.email || "").toLowerCase().includes(q) ||
        (i.service || "").toLowerCase().includes(q) ||
        (i.form_type || "").toLowerCase().includes(q)
      );
    });
  }, [inquiries, inquiryFilter, inquirySearch]);

  const paginatedInquiries = useMemo(() => {
    const start = (inqPage - 1) * inqPageSize;
    return filteredInquiries.slice(start, start + inqPageSize);
  }, [filteredInquiries, inqPage, inqPageSize]);

  if (session.loading) {
    return (
      <div className="adm-login-wrap">
        <div className="adm-login-card" style={{ textAlign: "center" }}>
          Loading Admin Panel...
        </div>
      </div>
    );
  }

  if (!session.authenticated) {
    return (
      <div className="adm-login-wrap">
        <div className="adm-login-card">
          <div style={{ textAlign: "center", marginBottom: 20 }}>
            <img
              src="/assets/images/logo.png"
              alt="AllDay Movers"
              style={{ height: 48, marginBottom: 10 }}
            />
            <h1 style={{ fontSize: 22, margin: "0 0 4px", color: "#0f172a" }}>
              AllDay Movers Admin
            </h1>
            <p style={{ fontSize: 13.5, color: "#64748b", margin: 0 }}>
              Manage Blogs, Dynamic SEO &amp; Global Header/Footer Scripts
            </p>
          </div>

          {!session.adminConfigured && (
            <div className="adm-alert adm-alert-warn">
              Set <code>ADMIN_PASSWORD</code> in <code>.env.local</code> and
              restart the server to enable admin login.
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="adm-field">
              <label htmlFor="adminPassword">Admin Password</label>
              <input
                id="adminPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter ADMIN_PASSWORD"
                required
              />
            </div>
            <button
              type="submit"
              className="adm-btn adm-btn-primary"
              style={{ width: "100%", padding: "11px 16px" }}
              disabled={!session.adminConfigured || loggingIn}
            >
              {loggingIn ? "Signing In..." : "Sign In to Admin Panel"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-admin-shell">
      {/* Mobile Drawer Backdrop */}
      <div
        className={`adm-sidebar-backdrop${sidebarOpen ? " open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Responsive Sidebar */}
      <aside
        className={`adm-sidebar${sidebarOpen ? " open" : ""}`}
        aria-label="Admin Navigation Sidebar"
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div className="adm-sidebar-brand">
            <div className="adm-sidebar-brand-left">
              <img src="/assets/images/logo.png" alt="AllDay Movers" />
              <div>
                <h1>AllDay CMS</h1>
                <span>Admin Dashboard</span>
              </div>
            </div>
            <button
              type="button"
              className="adm-sidebar-close"
              aria-label="Close Sidebar"
              onClick={() => setSidebarOpen(false)}
            >
              &times;
            </button>
          </div>

          <nav className="adm-sidebar-nav">
            <div className="adm-nav-section-label">Content &amp; SEO</div>

            <button
              type="button"
              className={`adm-nav-item${activeTab === "blogs" ? " active" : ""}`}
              onClick={() => switchTab("blogs")}
            >
              <span className="adm-nav-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
                <span>Blog Posts</span>
              </span>
              <span className="adm-nav-count">{blogs.length}</span>
            </button>

            <button
              type="button"
              className={`adm-nav-item${activeTab === "seo" ? " active" : ""}`}
              onClick={() => switchTab("seo")}
            >
              <span className="adm-nav-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <span>SEO Manager</span>
              </span>
              <span className="adm-nav-count">{seoPages.length}</span>
            </button>

            <button
              type="button"
              className={`adm-nav-item${activeTab === "faqs" ? " active" : ""}`}
              onClick={() => switchTab("faqs")}
            >
              <span className="adm-nav-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span>FAQs</span>
              </span>
              <span className="adm-nav-count">{faqs.length}</span>
            </button>

            <button
              type="button"
              className={`adm-nav-item${activeTab === "scripts" ? " active" : ""}`}
              onClick={() => switchTab("scripts")}
            >
              <span className="adm-nav-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="16 18 22 12 16 6" />
                  <polyline points="8 6 2 12 8 18" />
                </svg>
                <span>Global Scripts</span>
              </span>
            </button>

            <div className="adm-nav-section-label" style={{ marginTop: 10 }}>
              Leads &amp; Bookings
            </div>

            <button
              type="button"
              className={`adm-nav-item${activeTab === "inquiries" ? " active" : ""}`}
              onClick={() => switchTab("inquiries")}
            >
              <span className="adm-nav-item-left">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                <span>Inquiries</span>
              </span>
              <span className="adm-nav-count">{inquiries.length}</span>
            </button>
          </nav>
        </div>

        <div className="adm-sidebar-footer">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="adm-btn adm-btn-dark"
            style={{ width: "100%", boxSizing: "border-box" }}
          >
            View Live Site &nearr;
          </a>
          <button
            type="button"
            className="adm-btn adm-btn-secondary"
            style={{ width: "100%" }}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="adm-main-wrap">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-menu-toggle"
              aria-label="Open Menu"
              onClick={() => setSidebarOpen(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div style={{ minWidth: 0 }}>
              <h2 className="adm-topbar-title">{TAB_META[activeTab].title}</h2>
              <p className="adm-topbar-sub">{TAB_META[activeTab].subtitle}</p>
            </div>
          </div>

          <div className="adm-topbar-actions">
            {activeTab === "blogs" && !showBlogEditor && (
              <button
                type="button"
                className="adm-btn adm-btn-primary adm-hide-sm"
                onClick={openNewBlog}
              >
                + New Blog
              </button>
            )}
            {activeTab === "seo" && (
              <button
                type="button"
                className="adm-btn adm-btn-primary adm-hide-sm"
                onClick={openNewSeo}
              >
                + Add SEO Entry
              </button>
            )}
            {activeTab === "faqs" && !showFaqEditor && (
              <button
                type="button"
                className="adm-btn adm-btn-primary adm-hide-sm"
                onClick={openNewFaq}
              >
                + Add FAQ
              </button>
            )}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="adm-btn adm-btn-secondary adm-hide-sm"
            >
              Live Site &nearr;
            </a>
          </div>
        </header>

        <div className="adm-admin-container">
          {!session.dbConfigured && (
            <div className="adm-alert adm-alert-warn">
              <strong>MySQL is not configured yet.</strong> Set{" "}
              <code>DATABASE_URL</code> or <code>MYSQL_HOST</code>,{" "}
              <code>MYSQL_USER</code>, <code>MYSQL_PASSWORD</code>, and{" "}
              <code>MYSQL_DATABASE</code> in <code>.env.local</code> so blog
              writes, SEO updates, global scripts, and booking inquiries persist
              in MySQL.
            </div>
          )}

          {/* ============================================================
              TAB 1: BLOG POSTS (PAGINATED)
              ============================================================ */}
          {activeTab === "blogs" && (
            <div className="adm-card">
              {!showBlogEditor ? (
                <>
                  <div className="adm-filter-bar">
                    <input
                      type="search"
                      className="adm-filter-input"
                      placeholder="Search blog posts by title, slug, or category..."
                      value={blogSearch}
                      onChange={(e) => {
                        setBlogSearch(e.target.value);
                        setBlogPage(1);
                      }}
                    />
                    <div className="adm-filter-actions">
                      <button
                        type="button"
                        className="adm-btn adm-btn-primary"
                        onClick={openNewBlog}
                      >
                        + Add New Blog Post
                      </button>
                    </div>
                  </div>

                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Post</th>
                          <th>Category</th>
                          <th>Updated</th>
                          <th>Source</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedBlogs.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="adm-empty-cell" style={{ textAlign: "center", color: "#64748b", padding: 28 }}>
                              No matching blog posts found.
                            </td>
                          </tr>
                        ) : (
                          paginatedBlogs.map((post) => (
                            <tr key={post.slug}>
                              <td data-label="Post">
                                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                                  {post.title}
                                </div>
                                <div style={{ fontSize: 12, color: "#64748b" }}>
                                  {post.route}
                                </div>
                              </td>
                              <td data-label="Category">
                                <span className="adm-badge adm-badge-gold">
                                  {post.category || "Moving Guides"}
                                </span>
                              </td>
                              <td data-label="Updated">{post.lastmod}</td>
                              <td data-label="Source">
                                <span
                                  className={`adm-badge ${
                                    post.source === "mysql"
                                      ? "adm-badge-green"
                                      : "adm-badge-gray"
                                  }`}
                                >
                                  {post.source === "mysql" ? "MySQL" : "Seed JSON"}
                                </span>
                              </td>
                              <td data-label="Actions">
                                <div className="adm-action-group">
                                  <button
                                    type="button"
                                    className="adm-icon-btn adm-icon-edit"
                                    title="Edit Blog Post"
                                    aria-label={`Edit ${post.title}`}
                                    onClick={() => void openEditBlog(post.slug)}
                                  >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M12 20h9" />
                                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                    </svg>
                                  </button>
                                  <a
                                    href={post.route}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="adm-icon-btn adm-icon-view"
                                    title="View Live Post"
                                    aria-label={`View ${post.title}`}
                                  >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                      <circle cx="12" cy="12" r="3" />
                                    </svg>
                                  </a>
                                  {post.source === "mysql" && (
                                    <button
                                      type="button"
                                      className="adm-icon-btn adm-icon-delete"
                                      title="Delete Blog Post"
                                      aria-label={`Delete ${post.title}`}
                                      onClick={() => void handleDeleteBlog(post.slug)}
                                    >
                                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="3 6 5 6 21 6" />
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                        <line x1="10" y1="11" x2="10" y2="17" />
                                        <line x1="14" y1="11" x2="14" y2="17" />
                                      </svg>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    currentPage={blogPage}
                    totalItems={filteredBlogs.length}
                    pageSize={blogPageSize}
                    onPageChange={setBlogPage}
                    onPageSizeChange={(size) => {
                      setBlogPageSize(size);
                      setBlogPage(1);
                    }}
                  />
                </>
              ) : (
                <form onSubmit={handleSaveBlog}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 18,
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: 19 }}>
                      {editingBlogSlug
                        ? `Edit Blog: /${editingBlogSlug}/`
                        : "Create New Blog Post"}
                    </h3>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => setShowBlogEditor(false)}
                    >
                      &larr; Back to Blog List
                    </button>
                  </div>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Post Title *</label>
                      <input
                        type="text"
                        value={blogTitle}
                        onChange={(e) => {
                          setBlogTitle(e.target.value);
                          if (!editingBlogSlug) {
                            setBlogSlug(slugify(e.target.value));
                          }
                        }}
                        placeholder="e.g. Winter Moving Checklist for Calgary Homeowners"
                        required
                      />
                    </div>
                    <div className="adm-field">
                      <label>URL Slug *</label>
                      <input
                        type="text"
                        value={blogSlug}
                        onChange={(e) => setBlogSlug(slugify(e.target.value))}
                        disabled={Boolean(editingBlogSlug)}
                        placeholder="winter-moving-checklist-calgary"
                        required
                      />
                    </div>
                  </div>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Category</label>
                      <input
                        type="text"
                        value={blogCategory}
                        onChange={(e) => setBlogCategory(e.target.value)}
                        placeholder="Moving Guides"
                      />
                    </div>
                    <div className="adm-grid-2" style={{ marginBottom: 0 }}>
                      <div className="adm-field">
                        <label>Read Time</label>
                        <input
                          type="text"
                          value={blogReadTime}
                          onChange={(e) => setBlogReadTime(e.target.value)}
                        />
                      </div>
                      <div className="adm-field">
                        <label>Publish / Lastmod Date</label>
                        <input
                          type="date"
                          value={blogLastmod}
                          onChange={(e) => setBlogLastmod(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Featured Image URL</label>
                      <input
                        type="text"
                        value={blogFeaturedImage}
                        onChange={(e) => setBlogFeaturedImage(e.target.value)}
                        placeholder="/assets/uploads/blog/..."
                      />
                    </div>
                    <div className="adm-field">
                      <label>Upload Featured Image</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploadingImg}
                      />
                    </div>
                  </div>

                  {blogFeaturedImage && (
                    <div className="adm-field">
                      <label>Featured Image Preview</label>
                      <div
                        style={{
                          maxWidth: 320,
                          borderRadius: 10,
                          overflow: "hidden",
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                        }}
                      >
                        <img
                          src={blogFeaturedImage}
                          alt={blogTitle || "Featured image preview"}
                          style={{
                            display: "block",
                            width: "100%",
                            height: "auto",
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="adm-field">
                    <label>Short Excerpt</label>
                    <textarea
                      rows={2}
                      value={blogExcerpt}
                      onChange={(e) => setBlogExcerpt(e.target.value)}
                      placeholder="Concise summary displayed on the blog index card and article lead..."
                    />
                  </div>

                  <div className="adm-field">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 6,
                      }}
                    >
                      <label style={{ margin: 0 }}>Article Content (HTML)</label>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary"
                        style={{ padding: "4px 10px", fontSize: 12 }}
                        onClick={() => setBlogPreviewMode((v) => !v)}
                      >
                        {blogPreviewMode ? "Edit HTML" : "Preview Rendered"}
                      </button>
                    </div>

                    {!blogPreviewMode ? (
                      <BlogCkEditor
                        value={blogContentHtml}
                        onChange={setBlogContentHtml}
                      />
                    ) : (
                      <div
                        className="adm-preview-box"
                        dangerouslySetInnerHTML={{ __html: blogContentHtml }}
                      />
                    )}
                  </div>

                  <hr
                    style={{
                      margin: "24px 0",
                      border: "none",
                      borderTop: "1px solid #e2e8f0",
                    }}
                  />
                  <h4 style={{ margin: "0 0 14px", fontSize: 16 }}>
                    Dynamic SEO &amp; Structured Data for This Post
                  </h4>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Meta Title ({blogSeoTitle.length} chars)</label>
                      <input
                        type="text"
                        value={blogSeoTitle}
                        onChange={(e) => setBlogSeoTitle(e.target.value)}
                        placeholder="Defaults to Post Title | All Day Movers"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Canonical URL</label>
                      <input
                        type="text"
                        value={blogSeoCanonical}
                        onChange={(e) => setBlogSeoCanonical(e.target.value)}
                        placeholder="https://alldaymovers.ca/your-slug/"
                      />
                    </div>
                  </div>

                  <div className="adm-field">
                    <label>Meta Description ({blogSeoDesc.length} chars)</label>
                    <textarea
                      rows={2}
                      value={blogSeoDesc}
                      onChange={(e) => setBlogSeoDesc(e.target.value)}
                      placeholder="Recommended 140-160 characters"
                    />
                  </div>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Robots Directive</label>
                      <input
                        type="text"
                        value={blogSeoRobots}
                        onChange={(e) => setBlogSeoRobots(e.target.value)}
                        placeholder="index, follow"
                      />
                    </div>
                    <div className="adm-field">
                      <label>Meta Keywords</label>
                      <input
                        type="text"
                        value={blogSeoKeywords}
                        onChange={(e) => setBlogSeoKeywords(e.target.value)}
                        placeholder="calgary movers, moving guide"
                      />
                    </div>
                  </div>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Open Graph Title</label>
                      <input
                        type="text"
                        value={blogOgTitle}
                        onChange={(e) => setBlogOgTitle(e.target.value)}
                      />
                    </div>
                    <div className="adm-field">
                      <label>Open Graph Image</label>
                      <input
                        type="text"
                        value={blogOgImage}
                        onChange={(e) => setBlogOgImage(e.target.value)}
                        placeholder="Defaults to Featured Image"
                      />
                    </div>
                  </div>

                  <div className="adm-field">
                    <label>Open Graph Description</label>
                    <textarea
                      rows={2}
                      value={blogOgDesc}
                      onChange={(e) => setBlogOgDesc(e.target.value)}
                    />
                  </div>

                  <div className="adm-field">
                    <label>
                      Custom JSON-LD Schema (Optional — auto-generates BlogPosting schema if blank)
                    </label>
                    <textarea
                      rows={5}
                      className="code"
                      value={blogJsonLdText}
                      onChange={(e) => setBlogJsonLdText(e.target.value)}
                      placeholder='[{"@context":"https://schema.org","@type":"BlogPosting"}]'
                    />
                  </div>

                  <div className="adm-form-actions">
                    <button
                      type="submit"
                      className="adm-btn adm-btn-primary"
                      disabled={savingBlog}
                    >
                      {savingBlog ? "Saving to MySQL..." : "Save & Publish Blog Post"}
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => setShowBlogEditor(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ============================================================
              TAB 2: SEO MANAGER (PAGINATED)
              ============================================================ */}
          {activeTab === "seo" && (
            <div className="adm-seo-layout">
              <div className="adm-card">
                <div className="adm-filter-bar">
                  <input
                    type="search"
                    className="adm-filter-input"
                    placeholder="Search route or title..."
                    value={seoSearch}
                    onChange={(e) => {
                      setSeoSearch(e.target.value);
                      setSeoPage(1);
                    }}
                  />
                  <select
                    className="adm-filter-select"
                    value={seoTypeFilter}
                    onChange={(e) => {
                      setSeoTypeFilter(e.target.value);
                      setSeoPage(1);
                    }}
                  >
                    <option value="all">All Types</option>
                    <option value="home">Home</option>
                    <option value="core">Core</option>
                    <option value="service">Services</option>
                    <option value="location">Locations</option>
                    <option value="blog-post">Blog Posts</option>
                  </select>
                  <div className="adm-filter-actions">
                    <button
                      type="button"
                      className="adm-btn adm-btn-primary"
                      onClick={openNewSeo}
                    >
                      + Add SEO Entry
                    </button>
                  </div>
                </div>

                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Route</th>
                        <th>Type</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedSeoPages.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="adm-empty-cell" style={{ textAlign: "center", color: "#64748b", padding: 24 }}>
                            No pages match your filter.
                          </td>
                        </tr>
                      ) : (
                        paginatedSeoPages.map((p) => (
                          <tr
                            key={p.slug}
                            style={{
                              background:
                                selectedSeoSlug === p.slug ? "#fef9c3" : undefined,
                            }}
                          >
                            <td data-label="Route">
                              <div style={{ fontWeight: 600 }}>{p.route}</div>
                              <div style={{ fontSize: 12, color: "#64748b" }}>
                                {p.title}
                              </div>
                            </td>
                            <td data-label="Type">
                              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                <span className="adm-badge adm-badge-blue">
                                  {p.pageType}
                                </span>
                                <span
                                  className={`adm-badge ${
                                    p.source === "mysql"
                                      ? "adm-badge-green"
                                      : "adm-badge-gray"
                                  }`}
                                >
                                  {p.source === "mysql" ? "MySQL" : "Seed JSON"}
                                </span>
                              </div>
                            </td>
                            <td data-label="Actions">
                              <div className="adm-action-group">
                                <button
                                  type="button"
                                  className="adm-icon-btn adm-icon-edit"
                                  title="Edit Page SEO"
                                  aria-label={`Edit SEO for ${p.route}`}
                                  onClick={() => void openSeoEditor(p.slug)}
                                >
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M12 20h9" />
                                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                  </svg>
                                </button>
                                <a
                                  href={p.route}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="adm-icon-btn adm-icon-view"
                                  title="View Live Page"
                                  aria-label={`View ${p.route}`}
                                >
                                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                </a>
                                {p.source === "mysql" && (
                                  <button
                                    type="button"
                                    className="adm-icon-btn adm-icon-delete"
                                    title="Delete MySQL SEO Entry"
                                    aria-label={`Delete SEO for ${p.route}`}
                                    onClick={() => void handleDeleteSeo(p.slug, p.route)}
                                  >
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="3 6 5 6 21 6" />
                                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                      <line x1="10" y1="11" x2="10" y2="17" />
                                      <line x1="14" y1="11" x2="14" y2="17" />
                                    </svg>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  currentPage={seoPage}
                  totalItems={filteredSeoPages.length}
                  pageSize={seoPageSize}
                  onPageChange={setSeoPage}
                  onPageSizeChange={(size) => {
                    setSeoPageSize(size);
                    setSeoPage(1);
                  }}
                />
              </div>

              <div className="adm-card" ref={seoEditorRef}>
                {!seoDraft || !selectedSeoSlug ? (
                  <div
                    style={{
                      color: "#64748b",
                      padding: "40px 10px",
                      textAlign: "center",
                    }}
                  >
                    Select any page on the left to dynamically edit its Meta Title,
                    Description, Canonical, Open Graph, Twitter Cards, and JSON-LD
                    structured data.
                  </div>
                ) : (
                  <form onSubmit={handleSaveSeo}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap",
                        marginBottom: 14,
                      }}
                    >
                      <h3 style={{ margin: 0, fontSize: 18 }}>
                        {seoCreateMode ? (
                          "Create New Page SEO Entry"
                        ) : (
                          <>
                            SEO Settings: <code>{selectedSeoSlug}</code>
                          </>
                        )}
                      </h3>
                      <button
                        type="button"
                        className="adm-btn adm-btn-secondary"
                        style={{ padding: "5px 12px", fontSize: 12.5 }}
                        onClick={() => {
                          setSeoCreateMode(false);
                          setSelectedSeoSlug(null);
                          setSeoDraft(null);
                        }}
                      >
                        Close
                      </button>
                    </div>

                    {seoCreateMode && (
                      <div className="adm-grid-2">
                        <div className="adm-field">
                          <label>URL Slug *</label>
                          <input
                            type="text"
                            value={newSeoSlug}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setNewSeoSlug(raw);
                              const clean = slugify(raw);
                              if (clean) {
                                setNewSeoRoute(`/${clean}/`);
                                setSeoDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        canonical: `https://alldaymovers.ca/${clean}/`,
                                      }
                                    : prev
                                );
                              }
                            }}
                            placeholder="e.g. moving-in-calgary"
                            required
                          />
                        </div>
                        <div className="adm-field">
                          <label>Page Type</label>
                          <select
                            value={newSeoPageType}
                            onChange={(e) => setNewSeoPageType(e.target.value)}
                          >
                            <option value="core">Core</option>
                            <option value="service">Service</option>
                            <option value="location">Location</option>
                            <option value="blog-post">Blog Post</option>
                          </select>
                        </div>
                      </div>
                    )}

                    <div className="adm-field">
                      <label>Meta Title ({seoDraft.title.length} chars)</label>
                      <input
                        type="text"
                        value={seoDraft.title}
                        onChange={(e) =>
                          setSeoDraft({ ...seoDraft, title: e.target.value })
                        }
                        required
                      />
                    </div>

                    <div className="adm-field">
                      <label>
                        Meta Description ({(seoDraft.description || "").length} chars)
                      </label>
                      <textarea
                        rows={3}
                        value={seoDraft.description || ""}
                        onChange={(e) =>
                          setSeoDraft({ ...seoDraft, description: e.target.value })
                        }
                      />
                    </div>

                    <div className="adm-grid-2">
                      <div className="adm-field">
                        <label>Canonical URL</label>
                        <input
                          type="text"
                          value={seoDraft.canonical || ""}
                          onChange={(e) =>
                            setSeoDraft({ ...seoDraft, canonical: e.target.value })
                          }
                        />
                      </div>
                      <div className="adm-field">
                        <label>Robots</label>
                        <input
                          type="text"
                          value={seoDraft.robots || ""}
                          onChange={(e) =>
                            setSeoDraft({
                              ...seoDraft,
                              robots: e.target.value || null,
                            })
                          }
                          placeholder="index, follow"
                        />
                      </div>
                    </div>

                    <div className="adm-field">
                      <label>Keywords</label>
                      <input
                        type="text"
                        value={seoDraft.keywords || ""}
                        onChange={(e) =>
                          setSeoDraft({
                            ...seoDraft,
                            keywords: e.target.value || null,
                          })
                        }
                      />
                    </div>

                    <div className="adm-grid-2">
                      <div className="adm-field">
                        <label>OG Title</label>
                        <input
                          type="text"
                          value={seoDraft.openGraph["og:title"] || ""}
                          onChange={(e) =>
                            setSeoDraft({
                              ...seoDraft,
                              openGraph: {
                                ...seoDraft.openGraph,
                                "og:title": e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="adm-field">
                        <label>OG Image</label>
                        <input
                          type="text"
                          value={seoDraft.openGraph["og:image"] || ""}
                          onChange={(e) =>
                            setSeoDraft({
                              ...seoDraft,
                              openGraph: {
                                ...seoDraft.openGraph,
                                "og:image": e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="adm-field">
                      <label>OG Description</label>
                      <textarea
                        rows={2}
                        value={seoDraft.openGraph["og:description"] || ""}
                        onChange={(e) =>
                          setSeoDraft({
                            ...seoDraft,
                            openGraph: {
                              ...seoDraft.openGraph,
                              "og:description": e.target.value,
                            },
                          })
                        }
                      />
                    </div>

                    <div className="adm-grid-2">
                      <div className="adm-field">
                        <label>Twitter Card</label>
                        <select
                          value={
                            seoDraft.twitter["twitter:card"] || "summary_large_image"
                          }
                          onChange={(e) =>
                            setSeoDraft({
                              ...seoDraft,
                              twitter: {
                                ...seoDraft.twitter,
                                "twitter:card": e.target.value,
                              },
                            })
                          }
                        >
                          <option value="summary_large_image">summary_large_image</option>
                          <option value="summary">summary</option>
                        </select>
                      </div>
                      <div className="adm-field">
                        <label>Twitter Image</label>
                        <input
                          type="text"
                          value={seoDraft.twitter["twitter:image"] || ""}
                          onChange={(e) =>
                            setSeoDraft({
                              ...seoDraft,
                              twitter: {
                                ...seoDraft.twitter,
                                "twitter:image": e.target.value,
                              },
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="adm-field">
                      <label>JSON-LD Structured Data (JSON Array)</label>
                      <textarea
                        rows={8}
                        className="code"
                        value={seoJsonLdText}
                        onChange={(e) => setSeoJsonLdText(e.target.value)}
                      />
                    </div>

                    <div className="adm-btn-group">
                      <button
                        type="submit"
                        className="adm-btn adm-btn-primary"
                        disabled={savingSeo}
                      >
                        {savingSeo
                          ? "Saving SEO..."
                          : seoCreateMode
                            ? "Create SEO Entry in MySQL"
                            : "Save SEO Metadata to MySQL"}
                      </button>
                      {!seoCreateMode &&
                        seoPages.find((p) => p.slug === selectedSeoSlug)?.source ===
                          "mysql" && (
                          <button
                            type="button"
                            className="adm-btn adm-btn-danger"
                            onClick={() => {
                              const row = seoPages.find(
                                (p) => p.slug === selectedSeoSlug
                              );
                              if (row) void handleDeleteSeo(row.slug, row.route);
                            }}
                          >
                            Delete MySQL Record
                          </button>
                        )}
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ============================================================
              TAB 3: GLOBAL HEADER & FOOTER SCRIPTS (WITH PAGINATED PRESETS)
              ============================================================ */}
          {activeTab === "scripts" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div className="adm-card">
                <h3 style={{ margin: "0 0 6px", fontSize: 19 }}>
                  Global Header &amp; Footer Scripts
                </h3>
                <p style={{ margin: "0 0 18px", color: "#475569", fontSize: 14 }}>
                  Paste tracking tags, analytics, verification meta tags, chat
                  widgets, or custom scripts below. They are stored in MySQL (
                  <code>site_settings</code>) and injected across every public page.
                </p>

                <form onSubmit={handleSaveScripts}>
                  <div className="adm-field">
                    <label>
                      Global Header Scripts (Injected into <code>&lt;head&gt;</code>)
                    </label>
                    <textarea
                      rows={9}
                      className="code"
                      value={globalHeadScripts}
                      onChange={(e) => setGlobalHeadScripts(e.target.value)}
                      placeholder={`<!-- Example: Google Tag Manager / Google Analytics / Meta Pixel -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>`}
                    />
                  </div>

                  <div className="adm-field">
                    <label>
                      Global Footer Scripts (<code>&lt;script&gt;</code> tags are
                      automatically injected into <code>&lt;head&gt;</code>;{" "}
                      <code>&lt;noscript&gt;</code> fallbacks stay in{" "}
                      <code>&lt;body&gt;</code>)
                    </label>
                    <textarea
                      rows={9}
                      className="code"
                      value={globalFooterScripts}
                      onChange={(e) => setGlobalFooterScripts(e.target.value)}
                      placeholder={`<!-- Example: Live Chat Widget / GTM noscript / Conversion Scripts -->`}
                    />
                  </div>

                  <button
                    type="submit"
                    className="adm-btn adm-btn-primary"
                    disabled={savingScripts}
                  >
                    {savingScripts
                      ? "Saving Global Scripts..."
                      : "Save Global Header & Footer Scripts"}
                  </button>
                </form>
              </div>

              <div className="adm-card">
                <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>
                  Quick Script Templates
                </h3>
                <p style={{ margin: "0 0 14px", color: "#64748b", fontSize: 13 }}>
                  Click to append a ready-to-edit script snippet into Header or Footer above.
                </p>

                <div className="adm-table-wrap">
                  <table className="adm-table">
                    <thead>
                      <tr>
                        <th>Template</th>
                        <th>Placement</th>
                        <th>Description</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedPresets.map((preset) => (
                        <tr key={preset.id}>
                          <td data-label="Template" style={{ fontWeight: 700 }}>{preset.name}</td>
                          <td data-label="Placement">
                            <span
                              className={`adm-badge ${
                                preset.target === "head"
                                  ? "adm-badge-blue"
                                  : "adm-badge-gold"
                              }`}
                            >
                              {preset.target === "head" ? "Header (<head>)" : "Footer (</body>)"}
                            </span>
                          </td>
                          <td data-label="Description" style={{ color: "#475569" }}>{preset.description}</td>
                          <td data-label="Insert">
                            <button
                              type="button"
                              className="adm-icon-btn adm-icon-view"
                              title={`Insert ${preset.name}`}
                              aria-label={`Insert ${preset.name}`}
                              onClick={() => appendScriptPreset(preset)}
                            >
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="12" y1="5" x2="12" y2="19" />
                                <line x1="5" y1="12" x2="19" y2="12" />
                              </svg>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  currentPage={scriptPresetPage}
                  totalItems={SCRIPT_PRESETS.length}
                  pageSize={scriptPresetPageSize}
                  onPageChange={setScriptPresetPage}
                  onPageSizeChange={(size) => {
                    setScriptPresetPageSize(size);
                    setScriptPresetPage(1);
                  }}
                  pageSizeOptions={[4, 8]}
                />
              </div>
            </div>
          )}

          {/* ============================================================
              TAB 4: INQUIRIES (PAGINATED)
              ============================================================ */}
          {activeTab === "inquiries" && (
            <div className="adm-card">
              <div className="adm-filter-bar">
                <input
                  type="search"
                  className="adm-filter-input"
                  placeholder="Search inquiries by name, phone, email, or service..."
                  value={inquirySearch}
                  onChange={(e) => {
                    setInquirySearch(e.target.value);
                    setInqPage(1);
                  }}
                />
                <div className="adm-filter-actions">
                  <select
                    className="adm-filter-select"
                    value={inquiryFilter}
                    onChange={(e) => {
                      setInquiryFilter(e.target.value);
                      setInqPage(1);
                    }}
                  >
                    <option value="">All Statuses</option>
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="quoted">Quoted</option>
                    <option value="booked">Booked</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    className="adm-btn adm-btn-secondary"
                    onClick={() => void loadAllData()}
                  >
                    Refresh
                  </button>
                </div>
              </div>

              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>ID / Date</th>
                      <th>Source &amp; Contact</th>
                      <th>Move Details</th>
                      <th>Email</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedInquiries.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="adm-empty-cell"
                          style={{
                            textAlign: "center",
                            color: "#64748b",
                            padding: 30,
                          }}
                        >
                          No inquiries found matching your criteria.
                        </td>
                      </tr>
                    ) : (
                      paginatedInquiries.map((inq) => (
                        <tr key={inq.id}>
                          <td data-label="ID / Date">
                            <strong>#{inq.id}</strong>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                              {new Date(inq.created_at).toLocaleString()}
                            </div>
                          </td>
                          <td data-label="Source & Contact">
                            <span className="adm-badge adm-badge-blue">
                              {inq.form_type}
                            </span>
                            <div style={{ fontWeight: 700, marginTop: 4 }}>
                              {inq.full_name || inq.company_name || "—"}
                            </div>
                            <div style={{ fontSize: 12.5 }}>{inq.phone}</div>
                            {inq.email && (
                              <div style={{ fontSize: 12.5, color: "#475569" }}>
                                {inq.email}
                              </div>
                            )}
                          </td>
                          <td data-label="Move Details">
                            <div>
                              <strong>Service:</strong> {inq.service || "—"}
                            </div>
                            {(inq.moving_from || inq.moving_to) && (
                              <div style={{ fontSize: 12.5 }}>
                                {inq.moving_from || "?"} &rarr;{" "}
                                {inq.moving_to || "?"}
                              </div>
                            )}
                            {inq.move_date && (
                              <div style={{ fontSize: 12.5 }}>
                                <strong>Date:</strong> {inq.move_date}
                              </div>
                            )}
                            {inq.message && (
                              <div className="adm-inquiry-msg">
                                {inq.message}
                              </div>
                            )}
                          </td>
                          <td data-label="Email">
                            <span
                              className={`adm-badge ${
                                inq.email_sent
                                  ? "adm-badge-green"
                                  : "adm-badge-gray"
                              }`}
                            >
                              {inq.email_sent ? "Sent" : "Not Sent"}
                            </span>
                          </td>
                          <td data-label="Status">
                            <select
                              className="adm-status-select"
                              value={inq.status}
                              onChange={(e) =>
                                void handleStatusChange(inq.id, e.target.value)
                              }
                            >
                              <option value="new">new</option>
                              <option value="contacted">contacted</option>
                              <option value="quoted">quoted</option>
                              <option value="booked">booked</option>
                              <option value="archived">archived</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                currentPage={inqPage}
                totalItems={filteredInquiries.length}
                pageSize={inqPageSize}
                onPageChange={setInqPage}
                onPageSizeChange={(size) => {
                  setInqPageSize(size);
                  setInqPage(1);
                }}
              />
            </div>
          )}

          {/* ============================================================
              TAB 5: FAQs MANAGER (CRUD + PAGINATION)
              ============================================================ */}
          {activeTab === "faqs" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {!showFaqEditor && (
                <div className="adm-card">
                  <h3 style={{ margin: "0 0 6px", fontSize: 18 }}>
                    Dynamic FAQ Placement &amp; Schema Settings
                  </h3>
                  <p style={{ margin: "0 0 16px", color: "#475569", fontSize: 13.5 }}>
                    Choose whether the dynamic FAQ section appears at the{" "}
                    <strong>Top</strong> (right below the hero banner) or{" "}
                    <strong>Bottom</strong> (above the footer) of pages.{" "}
                    <code>FAQPage</code> JSON-LD schema is automatically generated
                    and placed inside <code>&lt;head&gt;</code>.
                  </p>

                  <form onSubmit={handleSaveFaqSettings}>
                    <div className="adm-grid-2">
                      <div className="adm-field">
                        <label>FAQ Section Position</label>
                        <select
                          value={faqPosition}
                          onChange={(e) =>
                            setFaqPosition(
                              e.target.value === "top" ? "top" : "bottom"
                            )
                          }
                        >
                          <option value="bottom">
                            Bottom of Page (Above Footer)
                          </option>
                          <option value="top">
                            Top of Page (Below Hero Banner)
                          </option>
                        </select>
                      </div>
                      <div className="adm-field">
                        <label>Where to Show Dynamic FAQs</label>
                        <select
                          value={faqScope}
                          onChange={(e) =>
                            setFaqScope(e.target.value as FaqScopeSetting)
                          }
                        >
                          <option value="missing_faq_pages">
                            Homepage, /faqs/ &amp; Pages Without Static FAQs
                          </option>
                          <option value="all_pages">
                            All Public Pages (Override Static FAQs Too)
                          </option>
                          <option value="home_and_faqs">
                            Homepage &amp; /faqs/ Only
                          </option>
                        </select>
                      </div>
                    </div>

                    <div className="adm-grid-2">
                      <div className="adm-field">
                        <label>Section Subtitle</label>
                        <input
                          type="text"
                          value={faqSectionSubtitle}
                          onChange={(e) => setFaqSectionSubtitle(e.target.value)}
                          placeholder="Frequently Asked Questions"
                        />
                      </div>
                      <div className="adm-field">
                        <label>Section Title</label>
                        <input
                          type="text"
                          value={faqSectionTitle}
                          onChange={(e) => setFaqSectionTitle(e.target.value)}
                          placeholder="Complete FAQs"
                        />
                      </div>
                    </div>

                    <div className="adm-field">
                      <label>Section Description</label>
                      <input
                        type="text"
                        value={faqSectionDescription}
                        onChange={(e) => setFaqSectionDescription(e.target.value)}
                        placeholder="Find immediate answers to all common questions..."
                      />
                    </div>

                    <button
                      type="submit"
                      className="adm-btn adm-btn-primary"
                      disabled={savingFaqSettings}
                    >
                      {savingFaqSettings
                        ? "Saving Settings..."
                        : "Save FAQ Position & Display Settings"}
                    </button>
                  </form>
                </div>
              )}

              <div className="adm-card">
                {!showFaqEditor ? (
                <>
                  <div className="adm-filter-bar">
                    <input
                      type="search"
                      className="adm-filter-input"
                      placeholder="Search FAQs by question, answer, or category..."
                      value={faqSearch}
                      onChange={(e) => {
                        setFaqSearch(e.target.value);
                        setFaqPage(1);
                      }}
                    />
                    <div className="adm-filter-actions">
                      <button
                        type="button"
                        className="adm-btn adm-btn-primary"
                        onClick={openNewFaq}
                      >
                        + Add FAQ
                      </button>
                    </div>
                  </div>

                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Order</th>
                          <th>Question &amp; Answer</th>
                          <th>Category</th>
                          <th>Visibility</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedFaqs.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="adm-empty-cell"
                              style={{
                                textAlign: "center",
                                color: "#64748b",
                                padding: 28,
                              }}
                            >
                              No matching FAQs found.
                            </td>
                          </tr>
                        ) : (
                          paginatedFaqs.map((faq) => (
                            <tr key={faq.id}>
                              <td data-label="Order">
                                <span className="adm-badge adm-badge-gray">
                                  #{faq.sortOrder}
                                </span>
                              </td>
                              <td data-label="Question">
                                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                                  {faq.question}
                                </div>
                                <div
                                  style={{
                                    fontSize: 12.5,
                                    color: "#475569",
                                    maxWidth: 520,
                                  }}
                                >
                                  {faq.answer.length > 150
                                    ? `${faq.answer.slice(0, 150)}...`
                                    : faq.answer}
                                </div>
                              </td>
                              <td data-label="Category">
                                <span className="adm-badge adm-badge-gold">
                                  {faq.category}
                                </span>
                              </td>
                              <td data-label="Visibility">
                                <div
                                  style={{
                                    display: "flex",
                                    gap: 6,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <span
                                    className={`adm-badge ${
                                      faq.isActive
                                        ? "adm-badge-green"
                                        : "adm-badge-gray"
                                    }`}
                                  >
                                    {faq.isActive ? "Active" : "Hidden"}
                                  </span>
                                  {faq.showOnHome && (
                                    <span className="adm-badge adm-badge-blue">
                                      Home
                                    </span>
                                  )}
                                  {faq.showOnFaqPage && (
                                    <span className="adm-badge adm-badge-blue">
                                      /faqs/
                                    </span>
                                  )}
                                  {faq.showOnOtherPages !== false && (
                                    <span className="adm-badge adm-badge-blue">
                                      Other Pages
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td data-label="Actions">
                                <div className="adm-action-group">
                                  <button
                                    type="button"
                                    className="adm-icon-btn adm-icon-edit"
                                    title="Edit FAQ"
                                    aria-label={`Edit FAQ ${faq.id}`}
                                    onClick={() => openEditFaq(faq)}
                                  >
                                    <svg
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    >
                                      <path d="M12 20h9" />
                                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                    </svg>
                                  </button>
                                  <button
                                    type="button"
                                    className="adm-icon-btn adm-icon-delete"
                                    title="Delete FAQ"
                                    aria-label={`Delete FAQ ${faq.id}`}
                                    onClick={() => void handleDeleteFaq(faq)}
                                  >
                                    <svg
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    >
                                      <polyline points="3 6 5 6 21 6" />
                                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                      <line x1="10" y1="11" x2="10" y2="17" />
                                      <line x1="14" y1="11" x2="14" y2="17" />
                                    </svg>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    currentPage={faqPage}
                    totalItems={filteredFaqs.length}
                    pageSize={faqPageSize}
                    onPageChange={setFaqPage}
                    onPageSizeChange={(size) => {
                      setFaqPageSize(size);
                      setFaqPage(1);
                    }}
                  />
                </>
              ) : (
                <form onSubmit={handleSaveFaq}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 18,
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: 19 }}>
                      {editingFaqId !== null
                        ? `Edit FAQ #${editingFaqId}`
                        : "Create New FAQ"}
                    </h3>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => setShowFaqEditor(false)}
                    >
                      &larr; Back to FAQs List
                    </button>
                  </div>

                  <div className="adm-field">
                    <label>Question *</label>
                    <input
                      type="text"
                      value={faqQuestion}
                      onChange={(e) => setFaqQuestion(e.target.value)}
                      placeholder="e.g. How far in advance should I book movers in Calgary?"
                      required
                    />
                  </div>

                  <div className="adm-field">
                    <label>Answer *</label>
                    <textarea
                      rows={5}
                      value={faqAnswer}
                      onChange={(e) => setFaqAnswer(e.target.value)}
                      placeholder="Write a clear, helpful answer..."
                      required
                    />
                  </div>

                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label>Category</label>
                      <input
                        type="text"
                        value={faqCategory}
                        onChange={(e) => setFaqCategory(e.target.value)}
                        placeholder="General, Pricing, Packing, Booking..."
                      />
                    </div>
                    <div className="adm-field">
                      <label>Display Sort Order</label>
                      <input
                        type="number"
                        value={faqSortOrder}
                        onChange={(e) =>
                          setFaqSortOrder(Number(e.target.value) || 0)
                        }
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 20,
                      flexWrap: "wrap",
                      marginBottom: 18,
                    }}
                  >
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={faqIsActive}
                        onChange={(e) => setFaqIsActive(e.target.checked)}
                      />
                      Active (Visible on Site)
                    </label>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={faqShowOnHome}
                        onChange={(e) => setFaqShowOnHome(e.target.checked)}
                      />
                      Show on Homepage (#faqs)
                    </label>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={faqShowOnFaqPage}
                        onChange={(e) => setFaqShowOnFaqPage(e.target.checked)}
                      />
                      Show on /faqs/ Page
                    </label>
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13.5,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={faqShowOnOtherPages}
                        onChange={(e) => setFaqShowOnOtherPages(e.target.checked)}
                      />
                      Show on Service / Location / Other Pages
                    </label>
                  </div>

                  <div className="adm-btn-group">
                    <button
                      type="submit"
                      className="adm-btn adm-btn-primary"
                      disabled={savingFaq}
                    >
                      {savingFaq
                        ? "Saving to MySQL..."
                        : editingFaqId !== null
                          ? "Save FAQ Changes"
                          : "Create FAQ in MySQL"}
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn-secondary"
                      onClick={() => setShowFaqEditor(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
