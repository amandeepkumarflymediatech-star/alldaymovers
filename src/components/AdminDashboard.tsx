"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PageSeo } from "@/types/site";

type TabKey = "blogs" | "seo" | "scripts" | "inquiries";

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
}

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

function slugify(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function AdminDashboard() {
  const [session, setSession] = useState<SessionState>({
    loading: true,
    authenticated: false,
    adminConfigured: true,
    dbConfigured: true,
  });
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("blogs");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Blogs state
  const [blogs, setBlogs] = useState<BlogListItem[]>([]);
  const [blogSearch, setBlogSearch] = useState("");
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
  const contentTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // SEO Manager state
  const [seoPages, setSeoPages] = useState<SeoPageItem[]>([]);
  const [seoSearch, setSeoSearch] = useState("");
  const [seoTypeFilter, setSeoTypeFilter] = useState("all");
  const [selectedSeoSlug, setSelectedSeoSlug] = useState<string | null>(null);
  const [seoDraft, setSeoDraft] = useState<PageSeo | null>(null);
  const [seoJsonLdText, setSeoJsonLdText] = useState("[]");
  const [savingSeo, setSavingSeo] = useState(false);

  // Global Scripts state
  const [globalHeadScripts, setGlobalHeadScripts] = useState("");
  const [globalFooterScripts, setGlobalFooterScripts] = useState("");
  const [savingScripts, setSavingScripts] = useState(false);

  // Inquiries state
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState("");

  const loadAllData = useCallback(async () => {
    const [blogsRes, seoRes, scriptsRes, inqRes] = await Promise.all([
      fetch("/api/admin/blogs/"),
      fetch("/api/admin/seo/"),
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch("/api/admin/login/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = (await res.json()) as { success?: boolean; message?: string };
    if (!res.ok || !data.success) {
      setLoginError(data.message || "Login failed.");
      return;
    }
    setPassword("");
    await checkSession();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout/", { method: "POST" });
    setSession((prev) => ({ ...prev, authenticated: false }));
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
    setBlogContentHtml("<h2>Introduction</h2>\n<p>Write your article content here...</p>");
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
    setNotice(null);
  };

  const openEditBlog = async (slug: string) => {
    setNotice(null);
    const res = await fetch(`/api/admin/blogs/${encodeURIComponent(slug)}/`);
    if (!res.ok) {
      setNotice({ type: "error", text: "Failed to load blog post details." });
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

  const insertHtmlTag = (snippet: string) => {
    const ta = contentTextareaRef.current;
    if (!ta) {
      setBlogContentHtml((prev) => prev + "\n" + snippet);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const next =
      blogContentHtml.slice(0, start) + snippet + blogContentHtml.slice(end);
    setBlogContentHtml(next);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload/", { method: "POST", body: fd });
      const data = (await res.json()) as { success?: boolean; url?: string; message?: string };
      if (res.ok && data.success && data.url) {
        setBlogFeaturedImage(data.url);
        if (!blogOgImage) setBlogOgImage(data.url);
        setNotice({ type: "success", text: `Uploaded image: ${data.url}` });
      } else {
        setNotice({ type: "error", text: data.message || "Image upload failed." });
      }
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    let parsedJsonLd: Array<Record<string, unknown>> | undefined;
    if (blogJsonLdText.trim()) {
      try {
        const parsed = JSON.parse(blogJsonLdText);
        parsedJsonLd = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        setNotice({
          type: "error",
          text: "Invalid JSON-LD syntax in Blog SEO JSON-LD field.",
        });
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
        setNotice({ type: "error", text: data.message || "Failed to save blog." });
        return;
      }
      setShowBlogEditor(false);
      setNotice({
        type: "success",
        text: `Blog post saved & published at ${data.route}`,
      });
      await loadAllData();
    } finally {
      setSavingBlog(false);
    }
  };

  const handleDeleteBlog = async (slug: string) => {
    if (!confirm(`Delete blog post "/${slug}/" from MySQL?`)) return;
    const res = await fetch(`/api/admin/blogs/${encodeURIComponent(slug)}/`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { success?: boolean; message?: string };
    if (res.ok && data.success) {
      setNotice({ type: "success", text: `Deleted "/${slug}/" from MySQL.` });
      await loadAllData();
    } else {
      setNotice({ type: "error", text: data.message || "Delete failed." });
    }
  };

  // SEO Manager Actions
  const openSeoEditor = async (slug: string) => {
    setNotice(null);
    const res = await fetch(`/api/admin/seo/?slug=${encodeURIComponent(slug)}`);
    if (!res.ok) {
      setNotice({ type: "error", text: "Failed to load page SEO data." });
      return;
    }
    const data = (await res.json()) as { page: { slug: string; seo: PageSeo } };
    setSelectedSeoSlug(slug);
    setSeoDraft(data.page.seo);
    setSeoJsonLdText(JSON.stringify(data.page.seo.jsonLd || [], null, 2));
  };

  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeoSlug || !seoDraft) return;
    setNotice(null);

    let parsedJsonLd: Array<Record<string, unknown>> = [];
    if (seoJsonLdText.trim()) {
      try {
        const parsed = JSON.parse(seoJsonLdText);
        parsedJsonLd = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        setNotice({ type: "error", text: "Invalid JSON-LD format." });
        return;
      }
    }

    setSavingSeo(true);
    try {
      const updatedSeo: PageSeo = {
        ...seoDraft,
        jsonLd: parsedJsonLd,
      };
      const res = await fetch("/api/admin/seo/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: selectedSeoSlug, seo: updatedSeo }),
      });
      const data = (await res.json()) as { success?: boolean; route?: string; message?: string };
      if (!res.ok || !data.success) {
        setNotice({ type: "error", text: data.message || "Failed to save SEO." });
        return;
      }
      setNotice({
        type: "success",
        text: `Saved SEO metadata for ${data.route}`,
      });
      await loadAllData();
    } finally {
      setSavingSeo(false);
    }
  };

  // Global Scripts Actions
  const handleSaveScripts = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSavingScripts(true);
    try {
      const res = await fetch("/api/admin/scripts/", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ globalHeadScripts, globalFooterScripts }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        setNotice({ type: "error", text: data.message || "Failed to save scripts." });
        return;
      }
      setNotice({
        type: "success",
        text: "Global Header & Footer scripts saved and activated across the site.",
      });
    } finally {
      setSavingScripts(false);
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
      setNotice({ type: "success", text: `Updated inquiry #${id} to "${status}".` });
    }
  };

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

  const filteredInquiries = useMemo(() => {
    if (!inquiryFilter) return inquiries;
    return inquiries.filter((i) => i.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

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

          {loginError && (
            <div className="adm-alert adm-alert-error">{loginError}</div>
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
              disabled={!session.adminConfigured}
            >
              Sign In to Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="adm-admin-shell">
      <header className="adm-admin-topbar">
        <div className="adm-admin-brand">
          <img src="/assets/images/logo.png" alt="AllDay Movers" />
          <div>
            <h1>AllDay Movers CMS</h1>
            <span>Blogs • Dynamic SEO • Global Scripts • MySQL Leads</span>
          </div>
        </div>
        <div className="adm-admin-actions">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="adm-btn adm-btn-dark"
          >
            View Live Site &nearr;
          </a>
          <button
            type="button"
            className="adm-btn adm-btn-secondary"
            onClick={handleLogout}
          >
            Logout
          </button>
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

        {notice && (
          <div
            className={`adm-alert ${
              notice.type === "success" ? "adm-alert-success" : "adm-alert-error"
            }`}
          >
            {notice.text}
          </div>
        )}

        <div className="adm-tabs">
          <button
            type="button"
            className={`adm-tab-btn${activeTab === "blogs" ? " active" : ""}`}
            onClick={() => {
              setActiveTab("blogs");
              setNotice(null);
            }}
          >
            Blog Posts ({blogs.length})
          </button>
          <button
            type="button"
            className={`adm-tab-btn${activeTab === "seo" ? " active" : ""}`}
            onClick={() => {
              setActiveTab("seo");
              setNotice(null);
            }}
          >
            SEO Manager ({seoPages.length} Pages)
          </button>
          <button
            type="button"
            className={`adm-tab-btn${activeTab === "scripts" ? " active" : ""}`}
            onClick={() => {
              setActiveTab("scripts");
              setNotice(null);
            }}
          >
            Global Header &amp; Footer Scripts
          </button>
          <button
            type="button"
            className={`adm-tab-btn${activeTab === "inquiries" ? " active" : ""}`}
            onClick={() => {
              setActiveTab("inquiries");
              setNotice(null);
            }}
          >
            Booking &amp; Contact Inquiries ({inquiries.length})
          </button>
        </div>

        {/* ============================================================
            TAB 1: BLOG POSTS
            ============================================================ */}
        {activeTab === "blogs" && (
          <div className="adm-card">
            {!showBlogEditor ? (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    marginBottom: 16,
                  }}
                >
                  <input
                    type="search"
                    placeholder="Search blog posts by title, slug, or category..."
                    value={blogSearch}
                    onChange={(e) => setBlogSearch(e.target.value)}
                    style={{
                      flex: "1 1 280px",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                    }}
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn-primary"
                    onClick={openNewBlog}
                  >
                    + Add New Blog Post
                  </button>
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
                      {filteredBlogs.map((post) => (
                        <tr key={post.slug}>
                          <td>
                            <div style={{ fontWeight: 700, marginBottom: 4 }}>
                              {post.title}
                            </div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                              {post.route}
                            </div>
                          </td>
                          <td>
                            <span className="adm-badge adm-badge-gold">
                              {post.category || "Moving Guides"}
                            </span>
                          </td>
                          <td>{post.lastmod}</td>
                          <td>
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
                          <td>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              <button
                                type="button"
                                className="adm-btn adm-btn-secondary"
                                onClick={() => void openEditBlog(post.slug)}
                              >
                                Edit
                              </button>
                              <a
                                href={post.route}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="adm-btn adm-btn-secondary"
                              >
                                View
                              </a>
                              {post.source === "mysql" && (
                                <button
                                  type="button"
                                  className="adm-btn adm-btn-danger"
                                  onClick={() => void handleDeleteBlog(post.slug)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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
                  <h2 style={{ margin: 0, fontSize: 20 }}>
                    {editingBlogSlug
                      ? `Edit Blog: /${editingBlogSlug}/`
                      : "Create New Blog Post"}
                  </h2>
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
                    <>
                      <div className="adm-toolbar">
                        <button
                          type="button"
                          onClick={() => insertHtmlTag("<h2>Section Heading</h2>\n")}
                        >
                          + H2
                        </button>
                        <button
                          type="button"
                          onClick={() => insertHtmlTag("<h3>Subheading</h3>\n")}
                        >
                          + H3
                        </button>
                        <button
                          type="button"
                          onClick={() => insertHtmlTag("<p>Paragraph text</p>\n")}
                        >
                          + Paragraph
                        </button>
                        <button
                          type="button"
                          onClick={() => insertHtmlTag("<strong>Bold text</strong>")}
                        >
                          + Bold
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertHtmlTag("<ul>\n  <li>Item 1</li>\n  <li>Item 2</li>\n</ul>\n")
                          }
                        >
                          + List
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertHtmlTag('<a href="/contact-us/">Get a Free Quote</a>')
                          }
                        >
                          + Link
                        </button>
                      </div>
                      <textarea
                        ref={contentTextareaRef}
                        rows={14}
                        className="code"
                        value={blogContentHtml}
                        onChange={(e) => setBlogContentHtml(e.target.value)}
                        required
                      />
                    </>
                  ) : (
                    <div
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: 8,
                        padding: 20,
                        background: "#ffffff",
                        minHeight: 260,
                      }}
                      dangerouslySetInnerHTML={{ __html: blogContentHtml }}
                    />
                  )}
                </div>

                <hr style={{ margin: "24px 0", border: "none", borderTop: "1px solid #e2e8f0" }} />
                <h3 style={{ margin: "0 0 14px", fontSize: 17 }}>
                  Dynamic SEO &amp; Structured Data for This Post
                </h3>

                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label>
                      Meta Title ({blogSeoTitle.length} chars)
                    </label>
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
                  <label>
                    Meta Description ({blogSeoDesc.length} chars)
                  </label>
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
                    rows={6}
                    className="code"
                    value={blogJsonLdText}
                    onChange={(e) => setBlogJsonLdText(e.target.value)}
                    placeholder='[{"@context":"https://schema.org","@type":"BlogPosting"}]'
                  />
                </div>

                <div style={{ display: "flex", gap: 10 }}>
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
            TAB 2: SEO MANAGER (ALL PAGES)
            ============================================================ */}
        {activeTab === "seo" && (
          <div className="adm-grid-2" style={{ alignItems: "start" }}>
            <div className="adm-card">
              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <input
                  type="search"
                  placeholder="Search route or title..."
                  value={seoSearch}
                  onChange={(e) => setSeoSearch(e.target.value)}
                  style={{
                    flex: 1,
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                  }}
                />
                <select
                  value={seoTypeFilter}
                  onChange={(e) => setSeoTypeFilter(e.target.value)}
                  style={{
                    padding: "9px 10px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                  }}
                >
                  <option value="all">All Types</option>
                  <option value="home">Home</option>
                  <option value="core">Core</option>
                  <option value="service">Services</option>
                  <option value="location">Locations</option>
                  <option value="blog-post">Blog Posts</option>
                </select>
              </div>

              <div style={{ maxHeight: 620, overflowY: "auto" }}>
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Route</th>
                      <th>Type</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSeoPages.map((p) => (
                      <tr
                        key={p.slug}
                        style={{
                          background:
                            selectedSeoSlug === p.slug ? "#fef9c3" : undefined,
                        }}
                      >
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.route}</div>
                          <div style={{ fontSize: 12, color: "#64748b" }}>
                            {p.title}
                          </div>
                        </td>
                        <td>
                          <span className="adm-badge adm-badge-blue">
                            {p.pageType}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="adm-btn adm-btn-secondary"
                            onClick={() => void openSeoEditor(p.slug)}
                          >
                            Edit SEO
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="adm-card">
              {!seoDraft || !selectedSeoSlug ? (
                <div style={{ color: "#64748b", padding: "40px 10px", textAlign: "center" }}>
                  Select any page on the left to dynamically edit its Meta Title,
                  Description, Canonical, Open Graph, Twitter Cards, and JSON-LD
                  structured data.
                </div>
              ) : (
                <form onSubmit={handleSaveSeo}>
                  <h2 style={{ margin: "0 0 14px", fontSize: 18 }}>
                    SEO Settings: <code>{selectedSeoSlug}</code>
                  </h2>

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
                          setSeoDraft({ ...seoDraft, robots: e.target.value || null })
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
                        setSeoDraft({ ...seoDraft, keywords: e.target.value || null })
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
                        value={seoDraft.twitter["twitter:card"] || "summary_large_image"}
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
                      rows={10}
                      className="code"
                      value={seoJsonLdText}
                      onChange={(e) => setSeoJsonLdText(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    className="adm-btn adm-btn-primary"
                    disabled={savingSeo}
                  >
                    {savingSeo ? "Saving SEO..." : "Save SEO Metadata to MySQL"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: GLOBAL HEADER & FOOTER SCRIPTS
            ============================================================ */}
        {activeTab === "scripts" && (
          <div className="adm-card">
            <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>
              Global Header &amp; Footer Scripts
            </h2>
            <p style={{ margin: "0 0 20px", color: "#475569", fontSize: 14 }}>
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
                  rows={10}
                  className="code"
                  value={globalHeadScripts}
                  onChange={(e) => setGlobalHeadScripts(e.target.value)}
                  placeholder={`<!-- Example: Google Tag Manager / Google Analytics / Meta Pixel -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>\n<script>\n  window.dataLayer = window.dataLayer || [];\n  function gtag(){dataLayer.push(arguments);}\n  gtag('js', new Date());\n  gtag('config', 'G-XXXXXXXXXX');\n</script>`}
                />
              </div>

              <div className="adm-field">
                <label>
                  Global Footer Scripts (Injected before <code>&lt;/body&gt;</code>)
                </label>
                <textarea
                  rows={10}
                  className="code"
                  value={globalFooterScripts}
                  onChange={(e) => setGlobalFooterScripts(e.target.value)}
                  placeholder={`<!-- Example: Live Chat Widget / GTM noscript / Conversion Scripts -->\n<script>\n  console.log('Global footer script loaded');\n</script>`}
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
        )}

        {/* ============================================================
            TAB 4: INQUIRIES (BOOKING & CONTACT LEADS)
            ============================================================ */}
        {activeTab === "inquiries" && (
          <div className="adm-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <h2 style={{ margin: 0, fontSize: 20 }}>
                Booking &amp; Contact Inquiries (MySQL)
              </h2>
              <div style={{ display: "flex", gap: 8 }}>
                <select
                  value={inquiryFilter}
                  onChange={(e) => setInquiryFilter(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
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
                  {filteredInquiries.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", color: "#64748b", padding: 30 }}>
                        No inquiries found in MySQL yet.
                      </td>
                    </tr>
                  ) : (
                    filteredInquiries.map((inq) => (
                      <tr key={inq.id}>
                        <td>
                          <strong>#{inq.id}</strong>
                          <div style={{ fontSize: 12, color: "#64748b" }}>
                            {new Date(inq.created_at).toLocaleString()}
                          </div>
                        </td>
                        <td>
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
                        <td>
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
                            <div
                              style={{
                                fontSize: 12.5,
                                color: "#334155",
                                marginTop: 4,
                                maxWidth: 320,
                              }}
                            >
                              {inq.message}
                            </div>
                          )}
                        </td>
                        <td>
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
                        <td>
                          <select
                            value={inq.status}
                            onChange={(e) =>
                              void handleStatusChange(inq.id, e.target.value)
                            }
                            style={{
                              padding: "6px 8px",
                              borderRadius: 6,
                              border: "1px solid #cbd5e1",
                            }}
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
          </div>
        )}
      </div>
    </div>
  );
}
