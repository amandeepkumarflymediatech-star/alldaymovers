import mysql from "mysql2/promise";

declare global {
  var __mysqlPool: mysql.Pool | undefined;
  var __inquiriesTableReady: Promise<void> | undefined;
}

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

export function isDatabaseConfigured(): boolean {
  if (process.env.DATABASE_URL?.trim()) return true;
  return Boolean(
    process.env.MYSQL_HOST?.trim() &&
      process.env.MYSQL_USER?.trim() &&
      process.env.MYSQL_DATABASE?.trim()
  );
}

export function getPool(): mysql.Pool {
  if (!isDatabaseConfigured()) {
    throw new DatabaseConfigError(
      "MySQL is not configured. Set DATABASE_URL or MYSQL_HOST, MYSQL_USER, and MYSQL_DATABASE."
    );
  }

  if (globalThis.__mysqlPool) {
    return globalThis.__mysqlPool;
  }

  const databaseUrl = process.env.DATABASE_URL?.trim();
  const allowPublicKeyRetrieval =
    process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== "false";

  let poolOptions: mysql.PoolOptions;
  if (databaseUrl) {
    const u = new URL(databaseUrl);
    poolOptions = {
      host: u.hostname,
      port: Number(u.port || "3306"),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      database: u.pathname.replace(/^\//, ""),
      allowPublicKeyRetrieval,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: "utf8mb4",
    };
  } else {
    poolOptions = {
      host: process.env.MYSQL_HOST?.trim() || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || "3306"),
      user: process.env.MYSQL_USER?.trim() || "root",
      password: process.env.MYSQL_PASSWORD ?? "",
      database: process.env.MYSQL_DATABASE?.trim() || "alldaymovers",
      allowPublicKeyRetrieval,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: "utf8mb4",
    };
  }

  const pool = mysql.createPool(poolOptions);

  globalThis.__mysqlPool = pool;
  return pool;
}

export async function ensureInquiriesTable(): Promise<void> {
  if (!globalThis.__inquiriesTableReady) {
    const pool = getPool();
    globalThis.__inquiriesTableReady = pool
      .query(
        `CREATE TABLE IF NOT EXISTS inquiries (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
          form_type VARCHAR(150) NOT NULL DEFAULT 'Website Inquiry',
          full_name VARCHAR(200) NULL,
          company_name VARCHAR(200) NULL,
          phone VARCHAR(64) NULL,
          email VARCHAR(255) NULL,
          service VARCHAR(200) NULL,
          moving_from VARCHAR(255) NULL,
          moving_to VARCHAR(255) NULL,
          move_date VARCHAR(64) NULL,
          message TEXT NULL,
          page_url VARCHAR(500) NULL,
          extra_fields JSON NULL,
          email_sent TINYINT(1) NOT NULL DEFAULT 0,
          email_message_id VARCHAR(255) NULL,
          email_error TEXT NULL,
          status ENUM('new', 'contacted', 'quoted', 'booked', 'archived') NOT NULL DEFAULT 'new',
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id),
          INDEX idx_inquiries_status (status),
          INDEX idx_inquiries_created_at (created_at),
          INDEX idx_inquiries_phone (phone),
          INDEX idx_inquiries_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
      )
      .then(() => undefined)
      .catch((err) => {
        globalThis.__inquiriesTableReady = undefined;
        throw err;
      });
  }
  return globalThis.__inquiriesTableReady;
}
