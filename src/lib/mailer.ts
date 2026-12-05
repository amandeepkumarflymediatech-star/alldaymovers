import nodemailer from "nodemailer";

export interface InquiryPayload {
  formType: string;
  fullName?: string;
  companyName?: string;
  phone?: string;
  email?: string;
  service?: string;
  movingFrom?: string;
  movingTo?: string;
  moveDate?: string;
  message?: string;
  pageUrl?: string;
  extraFields?: Record<string, string>;
}

export class MailerConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MailerConfigError";
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function createTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || "587");
  const secure =
    process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new MailerConfigError(
      "SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in your environment variables."
    );
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

export async function sendInquiryEmail(payload: InquiryPayload): Promise<{
  messageId: string;
  confirmationSent: boolean;
}> {
  const transporter = createTransporter();

  const mailFrom =
    process.env.MAIL_FROM?.trim() ||
    `All Day Movers <${process.env.SMTP_USER?.trim() || "info@alldaymovers.ca"}>`;
  const mailTo = process.env.MAIL_TO?.trim() || "info@alldaymovers.ca";

  const rows: Array<[string, string]> = [
    ["Form Source", payload.formType || "Website Inquiry"],
    ["Full Name / Contact", payload.fullName || ""],
    ["Company Name", payload.companyName || ""],
    ["Phone Number", payload.phone || ""],
    ["Email Address", payload.email || ""],
    ["Service / Move Type", payload.service || ""],
    ["Moving From", payload.movingFrom || ""],
    ["Moving To", payload.movingTo || ""],
    ["Preferred Move Date", payload.moveDate || ""],
    ["Message / Details", payload.message || ""],
    ["Page URL", payload.pageUrl || ""],
  ];

  if (payload.extraFields) {
    for (const [k, v] of Object.entries(payload.extraFields)) {
      if (v) rows.push([k, v]);
    }
  }

  const populatedRows = rows.filter(([, value]) => Boolean(value && value.trim()));

  const textBody = [
    "New Moving Booking / Contact Inquiry",
    "====================================",
    ...populatedRows.map(([label, value]) => `${label}: ${value}`),
    `Received At: ${new Date().toISOString()}`,
  ].join("\n");

  const htmlRows = populatedRows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#1e293b;width:190px;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#334155;white-space:pre-wrap;">${escapeHtml(value)}</td>
        </tr>`
    )
    .join("");

  const htmlBody = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#f8fafc;padding:24px;">
      <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
        <div style="background:#0f172a;color:#ffffff;padding:20px 24px;">
          <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#f3ae0f;font-weight:700;">All Day Movers Calgary</div>
          <h2 style="margin:6px 0 0;font-size:20px;font-weight:700;">New ${escapeHtml(payload.formType || "Booking / Contact Inquiry")}</h2>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${htmlRows}
        </table>
        <div style="padding:14px 24px;background:#f1f5f9;font-size:12px;color:#64748b;">
          Submitted on ${escapeHtml(new Date().toUTCString())}
        </div>
      </div>
    </div>
  `;

  const displayName =
    payload.fullName || payload.companyName || payload.phone || payload.email || "Customer";

  const info = await transporter.sendMail({
    from: mailFrom,
    to: mailTo,
    replyTo: payload.email && isValidEmail(payload.email) ? payload.email.trim() : undefined,
    subject: `[All Day Movers] ${payload.formType} — ${displayName}`,
    text: textBody,
    html: htmlBody,
  });

  let confirmationSent = false;
  if (
    process.env.SEND_CUSTOMER_CONFIRMATION === "true" &&
    payload.email &&
    isValidEmail(payload.email)
  ) {
    await transporter.sendMail({
      from: mailFrom,
      to: payload.email.trim(),
      subject: "We received your inquiry — All Day Movers Calgary",
      text: [
        `Hi ${payload.fullName || "there"},`,
        "",
        "Thank you for contacting All Day Movers! Our Calgary dispatch team has received your inquiry and will reach out to you shortly.",
        "",
        "Need immediate assistance? Call us 24/7 at 587-839-9052.",
        "",
        "Best regards,",
        "All Day Movers Inc.",
        "1207 Martindale Blvd NE, Calgary, AB T3J 3Z9",
      ].join("\n"),
    });
    confirmationSent = true;
  }

  return {
    messageId: info.messageId,
    confirmationSent,
  };
}
