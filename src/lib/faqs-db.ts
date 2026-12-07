import fs from "fs";
import path from "path";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool, isDatabaseConfigured } from "./db";

declare global {
  var __faqsTableReady: Promise<void> | undefined;
}

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  showOnHome: boolean;
  showOnFaqPage: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface FaqRow extends RowDataPacket {
  id: number;
  question: string;
  answer: string;
  category: string;
  sort_order: number;
  show_on_home: number;
  show_on_faq_page: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface DefaultFaqSeed {
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  showOnHome: boolean;
  showOnFaqPage: boolean;
  isActive: boolean;
}

function getDefaultFaqsFromJson(): FaqItem[] {
  const fp = path.join(process.cwd(), "src", "data", "default-faqs.json");
  if (!fs.existsSync(fp)) return [];
  const raw = JSON.parse(fs.readFileSync(fp, "utf8")) as DefaultFaqSeed[];
  return raw.map((item, idx) => ({
    id: idx + 1,
    question: item.question,
    answer: item.answer,
    category: item.category || "General",
    sortOrder: item.sortOrder ?? idx + 1,
    showOnHome: item.showOnHome ?? true,
    showOnFaqPage: item.showOnFaqPage ?? true,
    isActive: item.isActive ?? true,
  }));
}

export async function ensureFaqsTable(): Promise<void> {
  if (!globalThis.__faqsTableReady) {
    const pool = getPool();
    globalThis.__faqsTableReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS faqs (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          question VARCHAR(500) NOT NULL,
          answer TEXT NOT NULL,
          category VARCHAR(120) NOT NULL DEFAULT 'General',
          sort_order INT NOT NULL DEFAULT 0,
          show_on_home TINYINT(1) NOT NULL DEFAULT 1,
          show_on_faq_page TINYINT(1) NOT NULL DEFAULT 1,
          is_active TINYINT(1) NOT NULL DEFAULT 1,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          INDEX idx_faqs_order (sort_order, id),
          INDEX idx_faqs_active (is_active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      const [countRows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM faqs`
      );
      const count = Number(countRows[0]?.cnt || 0);
      if (count === 0) {
        const defaults = getDefaultFaqsFromJson();
        for (const f of defaults) {
          await pool.execute(
            `INSERT INTO faqs (question, answer, category, sort_order, show_on_home, show_on_faq_page, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              f.question,
              f.answer,
              f.category,
              f.sortOrder,
              f.showOnHome ? 1 : 0,
              f.showOnFaqPage ? 1 : 0,
              f.isActive ? 1 : 0,
            ]
          );
        }
      }
    })().catch((err) => {
      globalThis.__faqsTableReady = undefined;
      throw err;
    });
  }
  return globalThis.__faqsTableReady;
}

function mapRow(r: FaqRow): FaqItem {
  return {
    id: r.id,
    question: r.question,
    answer: r.answer,
    category: r.category || "General",
    sortOrder: r.sort_order,
    showOnHome: Boolean(r.show_on_home),
    showOnFaqPage: Boolean(r.show_on_faq_page),
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listFaqs(options?: {
  activeOnly?: boolean;
  homeOnly?: boolean;
  faqPageOnly?: boolean;
}): Promise<FaqItem[]> {
  if (!isDatabaseConfigured()) {
    return getDefaultFaqsFromJson();
  }

  try {
    await ensureFaqsTable();
    const pool = getPool();
    const clauses: string[] = [];
    if (options?.activeOnly) clauses.push("is_active = 1");
    if (options?.homeOnly) clauses.push("show_on_home = 1");
    if (options?.faqPageOnly) clauses.push("show_on_faq_page = 1");
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const [rows] = await pool.query<FaqRow[]>(
      `SELECT * FROM faqs ${where} ORDER BY sort_order ASC, id ASC`
    );
    return rows.map(mapRow);
  } catch (err) {
    console.warn("[listFaqs fallback]", err);
    return getDefaultFaqsFromJson();
  }
}

export async function createFaqInDb(input: {
  question: string;
  answer: string;
  category?: string;
  sortOrder?: number;
  showOnHome?: boolean;
  showOnFaqPage?: boolean;
  isActive?: boolean;
}): Promise<number> {
  await ensureFaqsTable();
  const pool = getPool();
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO faqs (question, answer, category, sort_order, show_on_home, show_on_faq_page, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.question.trim(),
      input.answer.trim(),
      (input.category || "General").trim(),
      Number(input.sortOrder ?? 0),
      input.showOnHome === false ? 0 : 1,
      input.showOnFaqPage === false ? 0 : 1,
      input.isActive === false ? 0 : 1,
    ]
  );
  return res.insertId;
}

export async function updateFaqInDb(
  id: number,
  input: {
    question: string;
    answer: string;
    category?: string;
    sortOrder?: number;
    showOnHome?: boolean;
    showOnFaqPage?: boolean;
    isActive?: boolean;
  }
): Promise<void> {
  await ensureFaqsTable();
  const pool = getPool();
  await pool.execute(
    `UPDATE faqs
     SET question = ?, answer = ?, category = ?, sort_order = ?,
         show_on_home = ?, show_on_faq_page = ?, is_active = ?
     WHERE id = ?`,
    [
      input.question.trim(),
      input.answer.trim(),
      (input.category || "General").trim(),
      Number(input.sortOrder ?? 0),
      input.showOnHome === false ? 0 : 1,
      input.showOnFaqPage === false ? 0 : 1,
      input.isActive === false ? 0 : 1,
      id,
    ]
  );
}

export async function deleteFaqFromDb(id: number): Promise<void> {
  await ensureFaqsTable();
  const pool = getPool();
  await pool.execute(`DELETE FROM faqs WHERE id = ?`, [id]);
}

function escapeHtml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderFaqTwoColGridHtml(faqs: FaqItem[]): string {
  const mid = Math.ceil(faqs.length / 2);
  const col1 = faqs.slice(0, mid);
  const col2 = faqs.slice(mid);

  const renderCol = (items: FaqItem[], offset: number) =>
    items
      .map(
        (faq, idx) => `
          <div class="faq-item${offset === 0 && idx === 0 ? " active" : ""}">
            <button type="button" class="faq-question-btn">
              <h3>${escapeHtml(faq.question)}</h3>
              <span class="faq-indicator">+</span>
            </button>
            <div class="faq-answer-content">
              ${escapeHtml(faq.answer)}
            </div>
          </div>`
      )
      .join("");

  return `
    <div class="faqs-two-cols-grid">
      <div class="faq-column">${renderCol(col1, 0)}</div>
      <div class="faq-column">${renderCol(col2, mid)}</div>
    </div>
  `.trim();
}

function replaceFaqsGridDiv(bodyHtml: string, replacementGridHtml: string): string {
  const marker = '<div class="faqs-two-cols-grid">';
  const startIdx = bodyHtml.indexOf(marker);
  if (startIdx === -1) return bodyHtml;

  let depth = 0;
  let pos = startIdx;
  while (pos < bodyHtml.length) {
    const nextOpen = bodyHtml.indexOf("<div", pos);
    const nextClose = bodyHtml.indexOf("</div>", pos);
    if (nextClose === -1) break;

    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      pos = nextOpen + 4;
    } else {
      depth -= 1;
      pos = nextClose + 6;
      if (depth === 0) {
        return (
          bodyHtml.slice(0, startIdx) +
          replacementGridHtml +
          bodyHtml.slice(pos)
        );
      }
    }
  }
  return bodyHtml;
}

function updateFaqPageSchemaNode(
  node: unknown,
  mainEntity: Array<Record<string, unknown>>
): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => updateFaqPageSchemaNode(item, mainEntity));
  }
  if (node && typeof node === "object") {
    const record = node as Record<string, unknown>;
    if (record["@type"] === "FAQPage") {
      return { ...record, mainEntity };
    }
    if (Array.isArray(record["@graph"])) {
      return {
        ...record,
        ["@graph"]: updateFaqPageSchemaNode(record["@graph"], mainEntity),
      };
    }
  }
  return node;
}

export async function applyDynamicFaqsToPage<
  T extends {
    bodyHtml: string;
    seo: { jsonLd?: Array<Record<string, unknown>> };
  },
>(page: T, target: "home" | "faqs"): Promise<T> {
  const faqs = await listFaqs({
    activeOnly: true,
    homeOnly: target === "home",
    faqPageOnly: target === "faqs",
  });

  if (faqs.length === 0) {
    return {
      ...page,
      bodyHtml: replaceFaqsGridDiv(
        page.bodyHtml,
        '<div class="faqs-two-cols-grid"><p style="color:#64748b;">No FAQs published yet.</p></div>'
      ),
    };
  }

  const gridHtml = renderFaqTwoColGridHtml(faqs);
  const mainEntity = faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  }));

  const updatedJsonLd = Array.isArray(page.seo.jsonLd)
    ? (updateFaqPageSchemaNode(
        page.seo.jsonLd,
        mainEntity
      ) as Array<Record<string, unknown>>)
    : page.seo.jsonLd;

  return {
    ...page,
    bodyHtml: replaceFaqsGridDiv(page.bodyHtml, gridHtml),
    seo: {
      ...page.seo,
      jsonLd: updatedJsonLd,
    },
  };
}
