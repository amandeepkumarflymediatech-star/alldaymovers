import fsp from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";

const ALLOWED_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]);

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "No image file provided." },
        { status: 400 }
      );
    }

    const origExt = path.extname(file.name).toLowerCase() || ".png";
    if (!ALLOWED_EXT.has(origExt)) {
      return NextResponse.json(
        { success: false, message: "Unsupported image format." },
        { status: 400 }
      );
    }

    const baseName = path
      .basename(file.name, origExt)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "blog-image";

    const fileName = `${baseName}-${Date.now()}${origExt}`;
    const targetDir = path.join(process.cwd(), "public", "assets", "uploads", "blog");
    await fsp.mkdir(targetDir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await fsp.writeFile(path.join(targetDir, fileName), bytes);

    return NextResponse.json({
      success: true,
      url: `/assets/uploads/blog/${fileName}`,
    });
  } catch (error) {
    console.error("[POST /api/admin/upload]", error);
    return NextResponse.json(
      { success: false, message: "Image upload failed." },
      { status: 500 }
    );
  }
}
