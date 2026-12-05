import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { DatabaseConfigError } from "@/lib/db";
import {
  deleteBlogPostFromDb,
  listBlogPostsFromDb,
  upsertBlogPostInDb,
  type UpsertBlogInput,
} from "@/lib/admin-content-db";
import { getPageDataAsync } from "@/lib/site-data";

function extractPostContentInner(bodyHtml: string): string {
  const marker = '<div class="post-content">';
  const start = bodyHtml.indexOf(marker);
  if (start === -1) return bodyHtml;
  const after = bodyHtml.slice(start + marker.length);
  const endMarker = "<!-- Lead Callout";
  const shareIdx = after.indexOf('<div class="post-share-bar"');
  const authorIdx = after.indexOf('<div class="post-author-card"');
  const articleEnd = after.indexOf("</article>");
  const candidates = [shareIdx, authorIdx, articleEnd].filter((i) => i > 0);
  const cutAt = candidates.length > 0 ? Math.min(...candidates) : after.length;
  let inner = after.slice(0, cutAt).trim();
  if (inner.endsWith("</div>")) {
    inner = inner.slice(0, -6).trim();
  }
  void endMarker;
  return inner;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const { slug } = await params;
  const page = await getPageDataAsync(slug);
  const dbBlogs = await listBlogPostsFromDb();
  const dbPost = dbBlogs.find((b) => b.slug === slug);

  if (!page && !dbPost) {
    return NextResponse.json(
      { success: false, message: "Blog post not found." },
      { status: 404 }
    );
  }

  const contentHtml =
    dbPost?.contentHtml || (page ? extractPostContentInner(page.bodyHtml) : "");

  return NextResponse.json({
    success: true,
    post: {
      slug,
      title: dbPost?.title || page?.seo.title || slug,
      category: dbPost?.category || "Moving Guides",
      readTime: dbPost?.readTime || "4 min read",
      featuredImage:
        dbPost?.featuredImage ||
        page?.seo.openGraph["og:image"] ||
        "/assets/images/logo.png",
      excerpt: dbPost?.excerpt || page?.seo.description || "",
      lastmod: dbPost?.lastmod || new Date().toISOString().split("T")[0],
      contentHtml,
      seo: page?.seo || null,
    },
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { slug } = await params;
    const body = (await request.json()) as Partial<UpsertBlogInput>;
    const title = (body.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { success: false, message: "Title is required." },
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
    console.error("[PUT /api/admin/blogs/[slug]]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update blog post." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { slug } = await params;
    await deleteBlogPostFromDb(slug);
    revalidatePath("/blog/");
    revalidatePath(`/${slug}/`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/admin/blogs/[slug]]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to delete blog post." },
      { status: 500 }
    );
  }
}
