import { NextRequest, NextResponse } from "next/server";
import { DatabaseConfigError } from "@/lib/db";
import { listInquiries } from "@/lib/inquiries-db";

export async function GET(request: NextRequest) {
  const configuredKey = process.env.ADMIN_API_KEY?.trim();
  const providedKey =
    request.headers.get("x-admin-key")?.trim() ||
    request.nextUrl.searchParams.get("key")?.trim();

  if (!configuredKey || providedKey !== configuredKey) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const limitParam = Number(request.nextUrl.searchParams.get("limit") || "50");
    const statusParam = request.nextUrl.searchParams.get("status") || undefined;

    const inquiries = await listInquiries({
      limit: Number.isFinite(limitParam) ? limitParam : 50,
      status: statusParam,
    });

    return NextResponse.json({
      success: true,
      count: inquiries.length,
      inquiries,
    });
  } catch (error) {
    console.error("[GET /api/inquiries Error]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to fetch inquiries from MySQL." },
      { status: 500 }
    );
  }
}
