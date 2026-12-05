import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { DatabaseConfigError, ensureInquiriesTable, getPool, isDatabaseConfigured } from "@/lib/db";
import { listInquiries } from "@/lib/inquiries-db";

const VALID_STATUSES = new Set(["new", "contacted", "quoted", "booked", "archived"]);

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ success: true, inquiries: [], dbConfigured: false });
  }

  try {
    const status = request.nextUrl.searchParams.get("status") || undefined;
    const inquiries = await listInquiries({ limit: 100, status });
    return NextResponse.json({ success: true, inquiries, dbConfigured: true });
  } catch (error) {
    console.error("[GET /api/admin/inquiries]", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch inquiries." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { id?: number; status?: string };
    const id = Number(body.id);
    const status = String(body.status || "").trim();

    if (!Number.isFinite(id) || !VALID_STATUSES.has(status)) {
      return NextResponse.json(
        { success: false, message: "Valid id and status are required." },
        { status: 400 }
      );
    }

    await ensureInquiriesTable();
    const pool = getPool();
    await pool.execute(`UPDATE inquiries SET status = ? WHERE id = ?`, [status, id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[PATCH /api/admin/inquiries]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update inquiry status." },
      { status: 500 }
    );
  }
}
