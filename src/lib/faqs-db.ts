import fs from "fs";
import path from "path";
import { cache } from "react";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool, isDatabaseConfigured } from "./db";

declare global {
  var __faqsTableReady: Promise<void> | undefined;
}

export type FaqPosition = "top" | "bottom";
export type FaqDisplayScope = "missing_faq_pages" | "all_pages" | "home_and_faqs";

export interface FaqDisplaySettings {
  position: FaqPosition;
  scope: FaqDisplayScope;
  sectionSubtitle: string;
  sectionTitle: string;
  sectionDescription: string;
}

export const DEFAULT_FAQ_DISPLAY_SETTINGS: FaqDisplaySettings = {
  position: "bottom",
  scope: "missing_faq_pages",
  sectionSubtitle: "Frequently Asked Questions",
  sectionTitle: "Complete FAQs",
  sectionDescription:
    "Find immediate answers to all common questions regarding pricing, booking, packing, and long-distance moving.",
};

export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  showOnHome: boolean;
  showOnFaqPage: boolean;
  showOnOtherPages: boolean;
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
  show_on_other_pages?: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface SettingRow extends RowDataPacket {
  setting_value: string | null;
}

interface DefaultFaqSeed {
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  showOnHome: boolean;
  showOnFaqPage: boolean;
  showOnOtherPages?: boolean;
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
    showOnOtherPages: item.showOnOtherPages ?? true,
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
          show_on_other_pages TINYINT(1) NOT NULL DEFAULT 1,
          is_active TINYINT(1) NOT NULL DEFAULT 1,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          INDEX idx_faqs_order (sort_order, id),
          INDEX idx_faqs_active (is_active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS site_settings (
          setting_key VARCHAR(128) NOT NULL,
          setting_value LONGTEXT NULL,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (setting_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      const [cols] = await pool.query<RowDataPacket[]>(`SHOW COLUMNS FROM faqs`);
      const colNames = new Set(cols.map((c) => String(c.Field)));
      if (!colNames.has("show_on_other_pages")) {
        await pool.query(
          `ALTER TABLE faqs ADD COLUMN show_on_other_pages TINYINT(1) NOT NULL DEFAULT 1 AFTER show_on_faq_page`
        );
      }

      const [countRows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS cnt FROM faqs`
      );
      const count = Number(countRows[0]?.cnt || 0);
      if (count === 0) {
        const defaults = getDefaultFaqsFromJson();
        for (const f of defaults) {
          await pool.execute(
            `INSERT INTO faqs (question, answer, category, sort_order, show_on_home, show_on_faq_page, show_on_other_pages, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              f.question,
              f.answer,
              f.category,
              f.sortOrder,
              f.showOnHome ? 1 : 0,
              f.showOnFaqPage ? 1 : 0,
              f.showOnOtherPages ? 1 : 0,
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
    showOnOtherPages:
      r.show_on_other_pages === undefined ? true : Boolean(r.show_on_other_pages),
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function normalizeSettings(raw?: Partial<FaqDisplaySettings> | null): FaqDisplaySettings {
  const position: FaqPosition = raw?.position === "top" ? "top" : "bottom";
  const scope: FaqDisplayScope =
    raw?.scope === "all_pages" || raw?.scope === "home_and_faqs"
      ? raw.scope
      : "missing_faq_pages";

  return {
    position,
    scope,
    sectionSubtitle:
      raw?.sectionSubtitle?.trim() || DEFAULT_FAQ_DISPLAY_SETTINGS.sectionSubtitle,
    sectionTitle:
      raw?.sectionTitle?.trim() || DEFAULT_FAQ_DISPLAY_SETTINGS.sectionTitle,
    sectionDescription:
      raw?.sectionDescription?.trim() ||
      DEFAULT_FAQ_DISPLAY_SETTINGS.sectionDescription,
  };
}

export const getFaqDisplaySettings = cache(async (): Promise<FaqDisplaySettings> => {
  if (!isDatabaseConfigured()) {
    return DEFAULT_FAQ_DISPLAY_SETTINGS;
  }

  try {
    await ensureFaqsTable();
    const pool = getPool();
    const [rows] = await pool.query<SettingRow[]>(
      `SELECT setting_value FROM site_settings WHERE setting_key = 'faq_display_settings' LIMIT 1`
    );
    const val = rows[0]?.setting_value;
    if (!val) return DEFAULT_FAQ_DISPLAY_SETTINGS;
    return normalizeSettings(JSON.parse(val) as Partial<FaqDisplaySettings>);
  } catch (err) {
    console.warn("[getFaqDisplaySettings fallback]", err);
    return DEFAULT_FAQ_DISPLAY_SETTINGS;
  }
});

export async function saveFaqDisplaySettings(
  input: Partial<FaqDisplaySettings>
): Promise<FaqDisplaySettings> {
  await ensureFaqsTable();
  const pool = getPool();
  const normalized = normalizeSettings(input);

  await pool.execute(
    `INSERT INTO site_settings (setting_key, setting_value)
     VALUES ('faq_display_settings', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [JSON.stringify(normalized)]
  );

  return normalized;
}

async function listFaqsImpl(options?: {
  activeOnly?: boolean;
  homeOnly?: boolean;
  faqPageOnly?: boolean;
  otherPagesOnly?: boolean;
}): Promise<FaqItem[]> {
  if (!isDatabaseConfigured()) {
    return getDefaultFaqsFromJson().filter((f) => {
      if (options?.activeOnly && !f.isActive) return false;
      if (options?.homeOnly && !f.showOnHome) return false;
      if (options?.faqPageOnly && !f.showOnFaqPage) return false;
      if (options?.otherPagesOnly && !f.showOnOtherPages) return false;
      return true;
    });
  }

  try {
    await ensureFaqsTable();
    const pool = getPool();
    const clauses: string[] = [];
    if (options?.activeOnly) clauses.push("is_active = 1");
    if (options?.homeOnly) clauses.push("show_on_home = 1");
    if (options?.faqPageOnly) clauses.push("show_on_faq_page = 1");
    if (options?.otherPagesOnly) clauses.push("show_on_other_pages = 1");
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

const getCachedFaqsByFlags = cache(
  async (
    activeOnly: boolean,
    homeOnly: boolean,
    faqPageOnly: boolean,
    otherPagesOnly: boolean
  ) =>
    listFaqsImpl({ activeOnly, homeOnly, faqPageOnly, otherPagesOnly })
);

export async function listFaqs(options?: {
  activeOnly?: boolean;
  homeOnly?: boolean;
  faqPageOnly?: boolean;
  otherPagesOnly?: boolean;
}): Promise<FaqItem[]> {
  return getCachedFaqsByFlags(
    Boolean(options?.activeOnly),
    Boolean(options?.homeOnly),
    Boolean(options?.faqPageOnly),
    Boolean(options?.otherPagesOnly)
  );
}

export async function createFaqInDb(input: {
  question: string;
  answer: string;
  category?: string;
  sortOrder?: number;
  showOnHome?: boolean;
  showOnFaqPage?: boolean;
  showOnOtherPages?: boolean;
  isActive?: boolean;
}): Promise<number> {
  await ensureFaqsTable();
  const pool = getPool();
  const [res] = await pool.execute<ResultSetHeader>(
    `INSERT INTO faqs (question, answer, category, sort_order, show_on_home, show_on_faq_page, show_on_other_pages, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.question.trim(),
      input.answer.trim(),
      (input.category || "General").trim(),
      Number(input.sortOrder ?? 0),
      input.showOnHome === false ? 0 : 1,
      input.showOnFaqPage === false ? 0 : 1,
      input.showOnOtherPages === false ? 0 : 1,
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
    showOnOtherPages?: boolean;
    isActive?: boolean;
  }
): Promise<void> {
  await ensureFaqsTable();
  const pool = getPool();
  await pool.execute(
    `UPDATE faqs
     SET question = ?, answer = ?, category = ?, sort_order = ?,
         show_on_home = ?, show_on_faq_page = ?, show_on_other_pages = ?, is_active = ?
     WHERE id = ?`,
    [
      input.question.trim(),
      input.answer.trim(),
      (input.category || "General").trim(),
      Number(input.sortOrder ?? 0),
      input.showOnHome === false ? 0 : 1,
      input.showOnFaqPage === false ? 0 : 1,
      input.showOnOtherPages === false ? 0 : 1,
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

export function renderFullFaqSectionHtml(
  faqs: FaqItem[],
  settings: FaqDisplaySettings
): string {
  return `
    <section class="faqs-section" id="faqs" data-adm-dynamic-faq="true">
      <div class="site-container">
        <div class="section-head">
          <div class="section-subtitle">${escapeHtml(settings.sectionSubtitle)}</div>
          <h2 class="section-title">${escapeHtml(settings.sectionTitle)}</h2>
          <p class="section-desc">${escapeHtml(settings.sectionDescription)}</p>
        </div>
        ${renderFaqTwoColGridHtml(faqs)}
      </div>
    </section>
  `.trim();
}

function findMatchingCloseIndex(
  html: string,
  startIdx: number,
  tagName: string
): number {
  const openToken = `<${tagName}`;
  const closeToken = `</${tagName}>`;
  const lower = html.toLowerCase();
  let depth = 0;
  let pos = startIdx;

  while (pos < lower.length) {
    const nextOpen = lower.indexOf(openToken, pos);
    const nextClose = lower.indexOf(closeToken, pos);
    if (nextClose === -1) return -1;

    if (nextOpen !== -1 && nextOpen < nextClose) {
      const charAfter = lower[nextOpen + openToken.length];
      if (!charAfter || /[\s>]/.test(charAfter)) {
        depth += 1;
      }
      pos = nextOpen + openToken.length;
    } else {
      depth -= 1;
      pos = nextClose + closeToken.length;
      if (depth === 0) {
        return pos;
      }
    }
  }
  return -1;
}

function replaceFaqsGridDiv(bodyHtml: string, replacementGridHtml: string): string {
  const marker = '<div class="faqs-two-cols-grid">';
  const startIdx = bodyHtml.indexOf(marker);
  if (startIdx === -1) return bodyHtml;
  const endIdx = findMatchingCloseIndex(bodyHtml, startIdx, "div");
  if (endIdx === -1) return bodyHtml;
  return bodyHtml.slice(0, startIdx) + replacementGridHtml + bodyHtml.slice(endIdx);
}

function extractTopLevelFaqSection(bodyHtml: string): {
  sectionHtml: string | null;
  remainingHtml: string;
} {
  const lower = bodyHtml.toLowerCase();
  let searchFrom = 0;

  while (searchFrom < lower.length) {
    const secStart = lower.indexOf("<section", searchFrom);
    if (secStart === -1) break;
    const secEnd = findMatchingCloseIndex(bodyHtml, secStart, "section");
    if (secEnd === -1) break;

    const candidate = bodyHtml.slice(secStart, secEnd);
    const openTagEnd = candidate.indexOf(">");
    const openTag = openTagEnd !== -1 ? candidate.slice(0, openTagEnd + 1) : "";

    if (
      /faqs-section|adm-dynamic-faq/i.test(openTag) ||
      /faqs-two-cols-grid|loc-faq-container/i.test(candidate)
    ) {
      return {
        sectionHtml: candidate,
        remainingHtml:
          bodyHtml.slice(0, secStart).trimEnd() +
          "\n" +
          bodyHtml.slice(secEnd).trimStart(),
      };
    }

    searchFrom = secEnd;
  }

  return { sectionHtml: null, remainingHtml: bodyHtml };
}

function insertSectionAtPosition(
  bodyHtml: string,
  sectionHtml: string,
  position: FaqPosition
): string {
  const trimmed = bodyHtml.trim();
  if (!trimmed) return sectionHtml;

  if (position === "bottom") {
    return `${trimmed}\n\n${sectionHtml}`;
  }

  // Insert right after the hero block so <h1> & breadcrumbs stay at the top
  const postHeroIdx = trimmed.search(/<header\b[^>]*class="[^"]*post-hero-wrap[^"]*"/i);
  if (postHeroIdx !== -1) {
    const headerEnd = findMatchingCloseIndex(trimmed, postHeroIdx, "header");
    if (headerEnd !== -1) {
      return (
        trimmed.slice(0, headerEnd) +
        "\n\n" +
        sectionHtml +
        "\n\n" +
        trimmed.slice(headerEnd).trimStart()
      );
    }
  }

  const firstSectionIdx = trimmed.toLowerCase().indexOf("<section");
  if (firstSectionIdx !== -1) {
    const firstSectionEnd = findMatchingCloseIndex(
      trimmed,
      firstSectionIdx,
      "section"
    );
    if (firstSectionEnd !== -1) {
      return (
        trimmed.slice(0, firstSectionEnd) +
        "\n\n" +
        sectionHtml +
        "\n\n" +
        trimmed.slice(firstSectionEnd).trimStart()
      );
    }
  }

  return `${sectionHtml}\n\n${trimmed}`;
}

export function buildFaqMainEntity(
  faqs: Array<{ question: string; answer: string }>
): Array<Record<string, unknown>> {
  return faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  }));
}

function updateExistingFaqSchemaNode(
  node: unknown,
  mainEntity: Array<Record<string, unknown>>,
  state: { updated: boolean }
): unknown {
  if (Array.isArray(node)) {
    return node.map((item) =>
      updateExistingFaqSchemaNode(item, mainEntity, state)
    );
  }
  if (node && typeof node === "object") {
    const record = node as Record<string, unknown>;
    const typeVal = record["@type"];
    const isFaqPage =
      typeVal === "FAQPage" ||
      (Array.isArray(typeVal) && typeVal.includes("FAQPage"));
    if (isFaqPage) {
      state.updated = true;
      return { ...record, mainEntity };
    }
    if (Array.isArray(record["@graph"])) {
      return {
        ...record,
        ["@graph"]: updateExistingFaqSchemaNode(
          record["@graph"],
          mainEntity,
          state
        ),
      };
    }
  }
  return node;
}

export function upsertFaqPageSchema(
  existingJsonLd: Array<Record<string, unknown>> | undefined,
  faqs: Array<{ question: string; answer: string }>
): Array<Record<string, unknown>> {
  const base = Array.isArray(existingJsonLd) ? existingJsonLd : [];
  if (faqs.length === 0) return base;

  const mainEntity = buildFaqMainEntity(faqs);
  const state = { updated: false };
  const next = updateExistingFaqSchemaNode(base, mainEntity, state) as Array<
    Record<string, unknown>
  >;

  if (state.updated) {
    return next;
  }

  return [
    ...next,
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity,
    },
  ];
}

export function hasStaticFaqMarkup(bodyHtml: string): boolean {
  return /faq-item|faqs-two-cols-grid|faq-accordion/i.test(bodyHtml);
}

export async function applyDynamicFaqsToPage<
  T extends {
    slug?: string;
    pageType?: string;
    bodyHtml: string;
    seo: { jsonLd?: Array<Record<string, unknown>> };
  },
>(
  page: T,
  target: "home" | "faqs" | "other",
  options?: { slug?: string; pageType?: string }
): Promise<T> {
  const slug = options?.slug ?? page.slug ?? "";
  const pageType = options?.pageType ?? page.pageType ?? "";

  if (slug === "thank-you" || slug === "404") {
    return page;
  }

  const settings = await getFaqDisplaySettings();

  if (target === "home" || target === "faqs") {
    const faqs = await listFaqs({
      activeOnly: true,
      homeOnly: target === "home",
      faqPageOnly: target === "faqs",
    });

    const replacementGrid =
      faqs.length === 0
        ? '<div class="faqs-two-cols-grid"><p style="color:#64748b;">No FAQs published yet.</p></div>'
        : renderFaqTwoColGridHtml(faqs);

    let nextBodyHtml = replaceFaqsGridDiv(page.bodyHtml, replacementGrid);

    const extracted = extractTopLevelFaqSection(nextBodyHtml);
    if (extracted.sectionHtml) {
      nextBodyHtml = insertSectionAtPosition(
        extracted.remainingHtml,
        extracted.sectionHtml,
        settings.position
      );
    } else if (faqs.length > 0) {
      nextBodyHtml = insertSectionAtPosition(
        nextBodyHtml,
        renderFullFaqSectionHtml(faqs, settings),
        settings.position
      );
    }

    const updatedJsonLd =
      faqs.length > 0
        ? upsertFaqPageSchema(page.seo.jsonLd, faqs)
        : page.seo.jsonLd;

    return {
      ...page,
      bodyHtml: nextBodyHtml,
      seo: {
        ...page.seo,
        jsonLd: updatedJsonLd,
      },
    };
  }

  // target === "other"
  if (settings.scope === "home_and_faqs") {
    return page;
  }

  const isBlogRoute =
    pageType === "blog-index" ||
    pageType === "blog-post" ||
    slug === "blog" ||
    slug.startsWith("blog__q_");

  if (settings.scope === "missing_faq_pages") {
    if (isBlogRoute || hasStaticFaqMarkup(page.bodyHtml)) {
      return page;
    }
  }

  const faqs = await listFaqs({
    activeOnly: true,
    otherPagesOnly: true,
  });

  if (faqs.length === 0) {
    return page;
  }

  let nextBodyHtml = page.bodyHtml;
  if (nextBodyHtml.includes('<div class="faqs-two-cols-grid">')) {
    nextBodyHtml = replaceFaqsGridDiv(nextBodyHtml, renderFaqTwoColGridHtml(faqs));
    const extracted = extractTopLevelFaqSection(nextBodyHtml);
    if (extracted.sectionHtml) {
      nextBodyHtml = insertSectionAtPosition(
        extracted.remainingHtml,
        extracted.sectionHtml,
        settings.position
      );
    }
  } else {
    const extracted = extractTopLevelFaqSection(nextBodyHtml);
    const cleanedBody = extracted.sectionHtml
      ? extracted.remainingHtml
      : nextBodyHtml;
    nextBodyHtml = insertSectionAtPosition(
      cleanedBody,
      renderFullFaqSectionHtml(faqs, settings),
      settings.position
    );
  }

  return {
    ...page,
    bodyHtml: nextBodyHtml,
    seo: {
      ...page.seo,
      jsonLd: upsertFaqPageSchema(page.seo.jsonLd, faqs),
    },
  };
}
