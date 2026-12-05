import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { ensureInquiriesTable, getPool } from "./db";
import type { InquiryPayload } from "./mailer";

export interface InquiryRecord extends RowDataPacket {
  id: number;
  form_type: string;
  full_name: string | null;
  company_name: string | null;
  phone: string | null;
  email: string | null;
  service: string | null;
  moving_from: string | null;
  moving_to: string | null;
  move_date: string | null;
  message: string | null;
  page_url: string | null;
  extra_fields: Record<string, string> | null;
  email_sent: number;
  email_message_id: string | null;
  email_error: string | null;
  status: "new" | "contacted" | "quoted" | "booked" | "archived";
  created_at: string;
  updated_at: string;
}

export async function insertInquiry(payload: InquiryPayload): Promise<number> {
  await ensureInquiriesTable();
  const pool = getPool();

  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO inquiries (
      form_type, full_name, company_name, phone, email,
      service, moving_from, moving_to, move_date, message,
      page_url, extra_fields
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.formType || "Website Inquiry",
      payload.fullName || null,
      payload.companyName || null,
      payload.phone || null,
      payload.email || null,
      payload.service || null,
      payload.movingFrom || null,
      payload.movingTo || null,
      payload.moveDate || null,
      payload.message || null,
      payload.pageUrl || null,
      payload.extraFields ? JSON.stringify(payload.extraFields) : null,
    ]
  );

  return result.insertId;
}

export async function updateInquiryEmailStatus(
  id: number,
  status: {
    emailSent: boolean;
    emailMessageId?: string | null;
    emailError?: string | null;
  }
): Promise<void> {
  await ensureInquiriesTable();
  const pool = getPool();

  await pool.execute(
    `UPDATE inquiries
     SET email_sent = ?, email_message_id = ?, email_error = ?
     WHERE id = ?`,
    [
      status.emailSent ? 1 : 0,
      status.emailMessageId || null,
      status.emailError || null,
      id,
    ]
  );
}

export async function listInquiries(options?: {
  limit?: number;
  status?: string;
}): Promise<InquiryRecord[]> {
  await ensureInquiriesTable();
  const pool = getPool();

  const limit = Math.min(Math.max(Number(options?.limit || 50), 1), 200);
  const validStatuses = new Set(["new", "contacted", "quoted", "booked", "archived"]);
  const filterStatus =
    options?.status && validStatuses.has(options.status) ? options.status : null;

  if (filterStatus) {
    const [rows] = await pool.query<InquiryRecord[]>(
      `SELECT * FROM inquiries WHERE status = ? ORDER BY created_at DESC LIMIT ${limit}`,
      [filterStatus]
    );
    return rows;
  }

  const [rows] = await pool.query<InquiryRecord[]>(
    `SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ${limit}`
  );
  return rows;
}
