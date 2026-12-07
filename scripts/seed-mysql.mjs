import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  const rootDir = process.cwd();
  loadEnvFile(path.join(rootDir, ".env.local"));
  loadEnvFile(path.join(rootDir, ".env"));

  const databaseUrl = process.env.DATABASE_URL?.trim();
  let connConfig;
  let dbName;

  const allowPublicKeyRetrieval =
    process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== "false";

  if (databaseUrl) {
    const u = new URL(databaseUrl);
    dbName = u.pathname.replace(/^\//, "");
    connConfig = {
      host: u.hostname,
      port: Number(u.port || 3306),
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
      allowPublicKeyRetrieval,
      multipleStatements: true,
    };
  } else {
    dbName = process.env.MYSQL_DATABASE?.trim() || "alldaymovers";
    connConfig = {
      host: process.env.MYSQL_HOST?.trim() || "127.0.0.1",
      port: Number(process.env.MYSQL_PORT || "3306"),
      user: process.env.MYSQL_USER?.trim() || "root",
      password: process.env.MYSQL_PASSWORD ?? "",
      allowPublicKeyRetrieval,
      multipleStatements: true,
    };
  }

  console.log(`Connecting to MySQL at ${connConfig.host}:${connConfig.port}...`);
  const conn = await mysql.createConnection(connConfig);

  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${dbName.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
  );
  await conn.changeUser({ database: dbName });

  const schemaSql = fs.readFileSync(
    path.join(rootDir, "database", "schema.sql"),
    "utf8"
  );
  await conn.query(schemaSql);
  console.log(`Schema ensured on database "${dbName}".`);

  const dataRoot = path.join(rootDir, "src", "data");
  const routesList = JSON.parse(
    fs.readFileSync(path.join(dataRoot, "routes.json"), "utf8")
  );
  const routeMetaBySlug = new Map(routesList.map((r) => [r.slug, r]));

  const pagesDir = path.join(dataRoot, "pages");
  const pageFiles = fs.readdirSync(pagesDir).filter((f) => f.endsWith(".json"));

  let pagesCount = 0;
  for (const file of pageFiles) {
    const page = JSON.parse(
      fs.readFileSync(path.join(pagesDir, file), "utf8")
    );
    const meta = routeMetaBySlug.get(page.slug) || {};

    await conn.execute(
      `INSERT INTO pages (
        slug, route, url, page_type, title, description, canonical, h1,
        main_id, main_class, is_main_wrapper,
        seo_json, stylesheets_json, scripts_json, inline_styles_json, inline_scripts_json,
        body_html, lastmod, priority, changefreq
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        route = VALUES(route),
        url = VALUES(url),
        page_type = VALUES(page_type),
        title = VALUES(title),
        description = VALUES(description),
        canonical = VALUES(canonical),
        h1 = VALUES(h1),
        main_id = VALUES(main_id),
        main_class = VALUES(main_class),
        is_main_wrapper = VALUES(is_main_wrapper),
        seo_json = VALUES(seo_json),
        stylesheets_json = VALUES(stylesheets_json),
        scripts_json = VALUES(scripts_json),
        inline_styles_json = VALUES(inline_styles_json),
        inline_scripts_json = VALUES(inline_scripts_json),
        body_html = VALUES(body_html),
        lastmod = VALUES(lastmod),
        priority = VALUES(priority),
        changefreq = VALUES(changefreq)`,
      [
        page.slug,
        page.route,
        page.url,
        page.pageType,
        page.seo?.title || "",
        page.seo?.description || null,
        page.seo?.canonical || null,
        meta.h1 || page.seo?.title || null,
        page.mainId || null,
        page.mainClass || null,
        page.isMainWrapper ? 1 : 0,
        JSON.stringify(page.seo || {}),
        JSON.stringify(page.stylesheets || []),
        JSON.stringify(page.scripts || []),
        JSON.stringify(page.inlineStyles || []),
        JSON.stringify(page.inlineScripts || []),
        page.bodyHtml || "",
        meta.lastmod || null,
        meta.priority ?? 0.8,
        meta.changefreq || "weekly",
      ]
    );
    pagesCount++;
  }

  const locations = JSON.parse(
    fs.readFileSync(path.join(dataRoot, "locations.json"), "utf8")
  );
  for (const loc of locations) {
    await conn.execute(
      `INSERT INTO locations (slug, route, city, is_long_distance, h1, description)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         route = VALUES(route),
         city = VALUES(city),
         is_long_distance = VALUES(is_long_distance),
         h1 = VALUES(h1),
         description = VALUES(description)`,
      [
        loc.slug,
        loc.route,
        loc.city,
        loc.isLongDistance ? 1 : 0,
        loc.h1 || null,
        loc.description || null,
      ]
    );
  }

  const blogPosts = JSON.parse(
    fs.readFileSync(path.join(dataRoot, "blog-posts.json"), "utf8")
  );
  for (const post of blogPosts) {
    await conn.execute(
      `INSERT INTO blog_posts (slug, route, title, seo_title, description, featured_image, excerpt, lastmod)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         route = VALUES(route),
         title = VALUES(title),
         seo_title = VALUES(seo_title),
         description = VALUES(description),
         featured_image = VALUES(featured_image),
         excerpt = VALUES(excerpt),
         lastmod = VALUES(lastmod)`,
      [
        post.slug,
        post.route,
        post.title,
        post.seoTitle || null,
        post.description || null,
        post.featuredImage || null,
        post.excerpt || null,
        post.lastmod || null,
      ]
    );
  }

  let faqsSeeded = 0;
  const defaultFaqsPath = path.join(dataRoot, "default-faqs.json");
  if (fs.existsSync(defaultFaqsPath)) {
    const [cntRows] = await conn.query("SELECT COUNT(*) AS cnt FROM faqs");
    if (Number(cntRows[0]?.cnt || 0) === 0) {
      const defaultFaqs = JSON.parse(fs.readFileSync(defaultFaqsPath, "utf8"));
      for (const f of defaultFaqs) {
        await conn.execute(
          `INSERT INTO faqs (question, answer, category, sort_order, show_on_home, show_on_faq_page, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            f.question,
            f.answer,
            f.category || "General",
            f.sortOrder ?? 0,
            f.showOnHome === false ? 0 : 1,
            f.showOnFaqPage === false ? 0 : 1,
            f.isActive === false ? 0 : 1,
          ]
        );
        faqsSeeded++;
      }
    }
  }

  await conn.end();
  console.log(
    `Seeded MySQL successfully: ${pagesCount} pages, ${locations.length} locations, ${blogPosts.length} blog posts, ${faqsSeeded} new FAQs.`
  );
}

main().catch((err) => {
  console.error("MySQL seed failed:", err);
  process.exit(1);
});
