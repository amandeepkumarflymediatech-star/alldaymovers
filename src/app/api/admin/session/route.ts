import { NextResponse } from "next/server";
import { getAdminPassword, isAdminAuthenticated } from "@/lib/admin-auth";
import { isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    adminConfigured: Boolean(getAdminPassword()),
    dbConfigured: isDatabaseConfigured(),
  });
}
