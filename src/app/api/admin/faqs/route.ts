import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { DatabaseConfigError } from "@/lib/db";
import {
  createFaqInDb,
  deleteFaqFromDb,
  getFaqDisplaySettings,
  listFaqs,
  saveFaqDisplaySettings,
  updateFaqInDb,
  type FaqDisplayScope,
  type FaqPosition,
} from "@/lib/faqs-db";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const [faqs, settings] = await Promise.all([
      listFaqs(),
      getFaqDisplaySettings(),
    ]);
    return NextResponse.json({ success: true, faqs, settings });
  } catch (error) {
    console.error("[GET /api/admin/faqs]", error);
    return NextResponse.json(
      { success: false, message: "Failed to load FAQs." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      question?: string;
      answer?: string;
      category?: string;
      sortOrder?: number;
      showOnHome?: boolean;
      showOnFaqPage?: boolean;
      showOnOtherPages?: boolean;
      isActive?: boolean;
    };

    if (!body.question?.trim() || !body.answer?.trim()) {
      return NextResponse.json(
        { success: false, message: "Question and Answer are required." },
        { status: 400 }
      );
    }

    const id = await createFaqInDb({
      question: body.question,
      answer: body.answer,
      category: body.category,
      sortOrder: body.sortOrder,
      showOnHome: body.showOnHome,
      showOnFaqPage: body.showOnFaqPage,
      showOnOtherPages: body.showOnOtherPages,
      isActive: body.isActive,
    });

    revalidatePath("/", "layout");
    revalidatePath("/faqs/");

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("[POST /api/admin/faqs]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to create FAQ." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action?: string;
      id?: number;
      question?: string;
      answer?: string;
      category?: string;
      sortOrder?: number;
      showOnHome?: boolean;
      showOnFaqPage?: boolean;
      showOnOtherPages?: boolean;
      isActive?: boolean;
      position?: FaqPosition;
      scope?: FaqDisplayScope;
      sectionSubtitle?: string;
      sectionTitle?: string;
      sectionDescription?: string;
    };

    if (body.action === "saveSettings") {
      const settings = await saveFaqDisplaySettings({
        position: body.position,
        scope: body.scope,
        sectionSubtitle: body.sectionSubtitle,
        sectionTitle: body.sectionTitle,
        sectionDescription: body.sectionDescription,
      });

      revalidatePath("/", "layout");
      revalidatePath("/faqs/");
      revalidatePath("/locations/");

      return NextResponse.json({ success: true, settings });
    }

    const id = Number(body.id);
    if (!Number.isFinite(id) || id <= 0 || !body.question?.trim() || !body.answer?.trim()) {
      return NextResponse.json(
        { success: false, message: "Valid id, Question, and Answer are required." },
        { status: 400 }
      );
    }

    await updateFaqInDb(id, {
      question: body.question,
      answer: body.answer,
      category: body.category,
      sortOrder: body.sortOrder,
      showOnHome: body.showOnHome,
      showOnFaqPage: body.showOnFaqPage,
      showOnOtherPages: body.showOnOtherPages,
      isActive: body.isActive,
    });

    revalidatePath("/", "layout");
    revalidatePath("/faqs/");

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("[PUT /api/admin/faqs]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to update FAQ." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const id = Number(request.nextUrl.searchParams.get("id") || "0");
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json(
        { success: false, message: "Valid id query parameter is required." },
        { status: 400 }
      );
    }

    await deleteFaqFromDb(id);
    revalidatePath("/", "layout");
    revalidatePath("/faqs/");

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("[DELETE /api/admin/faqs]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { success: false, message: "Failed to delete FAQ." },
      { status: 500 }
    );
  }
}
