import fsp from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

const UPLOAD_ROOT = path.resolve(process.cwd(), "public", "assets", "uploads");

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
};

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ message: "File not found" }, { status: 404 });
  }

  const cleanSegments = segments.filter(Boolean);
  const resolved = path.resolve(UPLOAD_ROOT, ...cleanSegments);

  // Prevent directory traversal outside public/assets/uploads
  if (
    resolved !== UPLOAD_ROOT &&
    !resolved.startsWith(`${UPLOAD_ROOT}${path.sep}`)
  ) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ message: "Unsupported file type" }, { status: 404 });
  }

  try {
    const fileBuffer = await fsp.readFile(resolved);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ message: "File not found" }, { status: 404 });
  }
}
