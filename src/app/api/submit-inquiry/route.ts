import { NextRequest, NextResponse } from "next/server";
import { DatabaseConfigError } from "@/lib/db";
import { insertInquiry, updateInquiryEmailStatus } from "@/lib/inquiries-db";
import { sendInquiryEmail } from "@/lib/mailer";
import { isTurnstileConfigured, verifyTurnstileToken } from "@/lib/turnstile";

const KNOWN_KEYS = new Set([
  "form_type",
  "formType",
  "fullName",
  "name",
  "contactPerson",
  "companyName",
  "phone",
  "phoneNum",
  "email",
  "service",
  "serviceType",
  "movingFrom",
  "fromAddress",
  "movingTo",
  "toAddress",
  "moveDate",
  "message",
  "pageUrl",
  "form_load_time",
  "cf-turnstile-response",
]);

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    const payload: Record<string, string> = {};

    if (contentType.includes("application/json")) {
      const json = (await request.json()) as Record<string, unknown>;
      for (const [k, v] of Object.entries(json)) {
        if (v !== undefined && v !== null) {
          payload[k] = String(v);
        }
      }
    } else {
      const formData = await request.formData();
      for (const [k, v] of formData.entries()) {
        if (typeof v === "string") {
          payload[k] = v;
        }
      }
    }

    const fullName = (
      payload.fullName ||
      payload.name ||
      payload.contactPerson ||
      ""
    ).trim();
    const companyName = (payload.companyName || "").trim();
    const phone = (payload.phone || payload.phoneNum || "").trim();
    const email = (payload.email || "").trim();
    const service = (payload.service || payload.serviceType || "").trim();
    const movingFrom = (payload.movingFrom || payload.fromAddress || "").trim();
    const movingTo = (payload.movingTo || payload.toAddress || "").trim();
    const moveDate = (payload.moveDate || "").trim();
    const message = (payload.message || "").trim();
    const formType = (
      payload.form_type ||
      payload.formType ||
      "Website Inquiry"
    ).trim();
    const pageUrl = (
      payload.pageUrl ||
      request.headers.get("referer") ||
      ""
    ).trim();

    if (!phone && !email) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid phone number or email address.",
        },
        { status: 400 }
      );
    }

    const turnstileToken = (payload["cf-turnstile-response"] || "").trim();
    const requiresTurnstile =
      isTurnstileConfigured() &&
      (formType === "Contact Page Form" || Boolean(turnstileToken));

    if (requiresTurnstile) {
      const forwardedFor = request.headers.get("x-forwarded-for");
      const remoteIp =
        forwardedFor?.split(",")[0]?.trim() ||
        request.headers.get("x-real-ip") ||
        null;
      const verifyResult = await verifyTurnstileToken(turnstileToken, remoteIp);
      if (!verifyResult.success) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Security verification failed. Please complete the Turnstile check and try again.",
          },
          { status: 400 }
        );
      }
    }

    const extraFields: Record<string, string> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (!KNOWN_KEYS.has(k) && v.trim()) {
        extraFields[k] = v.trim();
      }
    }

    const inquiryData = {
      formType,
      fullName,
      companyName,
      phone,
      email,
      service,
      movingFrom,
      movingTo,
      moveDate,
      message,
      pageUrl,
      extraFields: Object.keys(extraFields).length ? extraFields : undefined,
    };

    // 1. Save inquiry in MySQL
    const inquiryId = await insertInquiry(inquiryData);

    // 2. Send email via Nodemailer and record email status in MySQL
    let emailSent = false;
    let messageId: string | null = null;
    let confirmationSent = false;

    try {
      const mailResult = await sendInquiryEmail(inquiryData);
      emailSent = true;
      messageId = mailResult.messageId;
      confirmationSent = mailResult.confirmationSent;
      await updateInquiryEmailStatus(inquiryId, {
        emailSent: true,
        emailMessageId: messageId,
      });
    } catch (mailError) {
      const errMsg =
        mailError instanceof Error ? mailError.message : String(mailError);
      console.error("[Inquiry Mail Error]", mailError);
      await updateInquiryEmailStatus(inquiryId, {
        emailSent: false,
        emailError: errMsg,
      });
    }

    return NextResponse.json({
      success: true,
      inquiryId,
      savedToDatabase: true,
      emailSent,
      messageId,
      confirmationSent,
      message:
        "Thank you! Your moving inquiry has been saved. Our Calgary dispatch team will contact you shortly.",
    });
  } catch (error) {
    console.error("[Inquiry Submission Error]", error);
    if (error instanceof DatabaseConfigError) {
      return NextResponse.json(
        {
          success: false,
          message:
            "MySQL database is not configured yet. Please call 587-839-9052 or configure MYSQL_* / DATABASE_URL.",
        },
        { status: 500 }
      );
    }
    return NextResponse.json(
      {
        success: false,
        message: "Unable to process inquiry right now. Please call 587-839-9052.",
      },
      { status: 500 }
    );
  }
}
