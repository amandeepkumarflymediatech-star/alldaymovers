import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { DatabaseConfigError } from "@/lib/db";
import { getGlobalScripts, saveGlobalScripts } from "@/lib/settings-db";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const scripts = await getGlobalScripts();
  return NextResponse.json({ success: true, ...scripts });
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      globalHeadScripts?: string;
      globalFooterScripts?: string;
    };

    const saved = await saveGlobalScripts({
      globalHeadScripts: String(body.globalHeadScripts ?? ""),
      globalFooterScripts: String(body.globalFooterScripts ?? ""),
    });

    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, ...saved });
  } catch (error) {
    console.error("[PUT /api/admin/scripts]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to save global scripts." },
      { status: 500 }
    );
  }
}
