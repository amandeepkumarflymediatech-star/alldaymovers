import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  getAdminPassword,
} from "@/lib/admin-auth";

export async function POST(request: NextRequest) {
  const configuredPassword = getAdminPassword();
  if (!configuredPassword) {
    return NextResponse.json(
      {
        success: false,
        message:
          "ADMIN_PASSWORD is not configured in environment variables (.env.local).",
      },
      { status: 500 }
    );
  }

  try {
    const body = (await request.json()) as { password?: string };
    const provided = String(body.password || "");

    const a = Buffer.from(provided, "utf8");
    const b = Buffer.from(configuredPassword, "utf8");
    const valid =
      a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!valid) {
      return NextResponse.json(
        { success: false, message: "Invalid admin password." },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    const res = NextResponse.json({ success: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body." },
      { status: 400 }
    );
  }
}
