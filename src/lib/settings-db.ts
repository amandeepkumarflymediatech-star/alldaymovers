import type { RowDataPacket } from "mysql2";
import { getPool, isDatabaseConfigured } from "./db";

declare global {
  var __siteSettingsTableReady: Promise<void> | undefined;
}

export interface GlobalScriptsData {
  globalHeadScripts: string;
  globalFooterScripts: string;
}

async function ensureSiteSettingsTable(): Promise<void> {
  if (!globalThis.__siteSettingsTableReady) {
    const pool = getPool();
    globalThis.__siteSettingsTableReady = pool
      .query(
        `CREATE TABLE IF NOT EXISTS site_settings (
          setting_key VARCHAR(128) NOT NULL,
          setting_value LONGTEXT NULL,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (setting_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
      )
      .then(() => undefined)
      .catch((err) => {
        globalThis.__siteSettingsTableReady = undefined;
        throw err;
      });
  }
  return globalThis.__siteSettingsTableReady;
}

interface SettingRow extends RowDataPacket {
  setting_key: string;
  setting_value: string | null;
}

export async function getGlobalScripts(): Promise<GlobalScriptsData> {
  if (!isDatabaseConfigured()) {
    return { globalHeadScripts: "", globalFooterScripts: "" };
  }

  try {
    await ensureSiteSettingsTable();
    const pool = getPool();
    const [rows] = await pool.query<SettingRow[]>(
      `SELECT setting_key, setting_value
       FROM site_settings
       WHERE setting_key IN ('global_head_scripts', 'global_footer_scripts')`
    );

    let globalHeadScripts = "";
    let globalFooterScripts = "";
    for (const row of rows) {
      if (row.setting_key === "global_head_scripts") {
        globalHeadScripts = row.setting_value || "";
      } else if (row.setting_key === "global_footer_scripts") {
        globalFooterScripts = row.setting_value || "";
      }
    }
    return { globalHeadScripts, globalFooterScripts };
  } catch (err) {
    console.warn("[getGlobalScripts fallback]", err);
    return { globalHeadScripts: "", globalFooterScripts: "" };
  }
}

export async function saveGlobalScripts(
  data: GlobalScriptsData
): Promise<GlobalScriptsData> {
  await ensureSiteSettingsTable();
  const pool = getPool();

  const entries: Array<[string, string]> = [
    ["global_head_scripts", data.globalHeadScripts ?? ""],
    ["global_footer_scripts", data.globalFooterScripts ?? ""],
  ];

  for (const [key, val] of entries) {
    await pool.execute(
      `INSERT INTO site_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, val]
    );
  }

  return data;
}
