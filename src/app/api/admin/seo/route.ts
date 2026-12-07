import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { RowDataPacket } from "mysql2";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { DatabaseConfigError, getPool, isDatabaseConfigured } from "@/lib/db";
import {
  createPageSeoInDb,
  deletePageFromDb,
  updatePageSeoInDb,
} from "@/lib/admin-content-db";
import { getAllRoutes, getPageData, getPageDataAsync } from "@/lib/site-data";
import type { PageSeo } from "@/types/site";

interface DbSeoRow extends RowDataPacket {
  slug: string;
  route: string;
  page_type: string;
  title: string;
  description: string | null;
}

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const slug = request.nextUrl.searchParams.get("slug");
  if (slug) {
    const page = await getPageDataAsync(slug);
    if (!page) {
      return NextResponse.json({ success: false, message: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({
      success: true,
      page: {
        slug: page.slug,
        route: page.route,
        pageType: page.pageType,
        seo: page.seo,
      },
    });
  }

  const routes = getAllRoutes();
  const bySlug = new Map<
    string,
    {
      slug: string;
      route: string;
      pageType: string;
      title: string;
      description: string;
      source: "mysql" | "json";
    }
  >(
    routes.map((r) => [
      r.slug,
      {
        slug: r.slug,
        route: r.route,
        pageType: r.pageType,
        title: r.title,
        description: r.description,
        source: "json" as const,
      },
    ])
  );

  if (isDatabaseConfigured()) {
    try {
      const pool = getPool();
      const [rows] = await pool.query<DbSeoRow[]>(
        `SELECT slug, route, page_type, title, description FROM pages`
      );
      for (const r of rows) {
        bySlug.set(r.slug, {
          slug: r.slug,
          route: r.route,
          pageType: r.page_type,
          title: r.title,
          description: r.description || "",
          source: "mysql",
        });
      }
    } catch {
      // Ignore if table not yet created
    }
  }

  const pages = [...bySlug.values()].sort((a, b) => a.route.localeCompare(b.route));
  return NextResponse.json({ success: true, pages });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      slug?: string;
      route?: string;
      pageType?: string;
      seo?: PageSeo;
    };

    const slug = (body.slug || "").trim();
    if (!slug || !body.seo || !body.seo.title?.trim()) {
      return NextResponse.json(
        { success: false, message: "Slug and Meta Title are required." },
        { status: 400 }
      );
    }

    const created = await createPageSeoInDb({
      slug,
      route: body.route || `/${slug}/`,
      pageType: body.pageType || "core",
      seo: body.seo,
    });

    revalidatePath(created.route);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({
      success: true,
      slug: created.slug,
      route: created.route,
    });
  } catch (error) {
    console.error("[POST /api/admin/seo]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : "Failed to create SEO entry.",
      },
      { status: 400 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      slug?: string;
      seo?: PageSeo;
    };

    const slug = (body.slug || "").trim();
    if (!slug || !body.seo) {
      return NextResponse.json(
        { success: false, message: "slug and seo object are required." },
        { status: 400 }
      );
    }

    const existingJson = getPageData(slug);
    const existingDb = await getPageDataAsync(slug);
    const base = existingDb || existingJson;

    await updatePageSeoInDb(
      slug,
      body.seo,
      base
        ? {
            route: base.route,
            url: base.url,
            pageType: base.pageType,
            bodyHtml: base.bodyHtml,
            stylesheets: base.stylesheets,
            scripts: base.scripts,
            inlineStyles: base.inlineStyles,
            inlineScripts: base.inlineScripts,
            mainId: base.mainId,
            mainClass: base.mainClass,
            isMainWrapper: base.isMainWrapper,
            h1: body.seo.title,
          }
        : undefined
    );

    const routeToRevalidate = base?.route || (slug === "index" ? "/" : `/${slug}/`);
    revalidatePath(routeToRevalidate);

    return NextResponse.json({
      success: true,
      slug,
      route: routeToRevalidate,
    });
  } catch (error) {
    console.error("[PUT /api/admin/seo]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to save SEO data." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const slug = (request.nextUrl.searchParams.get("slug") || "").trim();
    if (!slug) {
      return NextResponse.json(
        { success: false, message: "slug query parameter is required." },
        { status: 400 }
      );
    }

    const affected = await deletePageFromDb(slug);
    if (affected === 0) {
      return NextResponse.json(
        { success: false, message: `No MySQL SEO record found for "${slug}".` },
        { status: 404 }
      );
    }

    const routeToRevalidate = slug === "index" ? "/" : `/${slug}/`;
    revalidatePath(routeToRevalidate);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true, slug });
  } catch (error) {
    console.error("[DELETE /api/admin/seo]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to delete SEO entry." },
      { status: 500 }
    );
  }
}
