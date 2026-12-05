import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { DatabaseConfigError } from "@/lib/db";
import {
  upsertBlogPostInDb,
  type UpsertBlogInput,
} from "@/lib/admin-content-db";
import { getMergedBlogPostsAsync } from "@/lib/site-data";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const posts = await getMergedBlogPostsAsync();
    return NextResponse.json({ success: true, posts });
  } catch (error) {
    console.error("[GET /api/admin/blogs]", error);
    return NextResponse.json(
      { success: false, message: "Failed to load blog posts." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<UpsertBlogInput>;
    const title = (body.title || "").trim();
    const slug = (body.slug || title)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!title || !slug) {
      return NextResponse.json(
        { success: false, message: "Title and slug are required." },
        { status: 400 }
      );
    }

    const result = await upsertBlogPostInDb({
      slug,
      title,
      category: body.category,
      readTime: body.readTime,
      featuredImage: body.featuredImage,
      excerpt: body.excerpt,
      contentHtml: body.contentHtml || `<p>${body.excerpt || title}</p>`,
      lastmod: body.lastmod,
      seo: body.seo,
    });

    revalidatePath("/blog/");
    revalidatePath(result.route);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({
      success: true,
      slug: result.slug,
      route: result.route,
    });
  } catch (error) {
    console.error("[POST /api/admin/blogs]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to save blog post." },
      { status: 500 }
    );
  }
}
