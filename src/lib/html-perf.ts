const LOCAL_IMAGE_DIMENSIONS: Record<string, { w: number; h: number }> = {
  "/assets/images/boxes-isolated.jpg": { w: 1024, h: 1024 },
  "/assets/images/consultation-moving-quote.png": { w: 740, h: 494 },
  "/assets/images/floor-protection-runners.png": { w: 450, h: 400 },
  "/assets/images/freight-shipping-logistics.png": { w: 524, h: 740 },
  "/assets/images/gallery/equipment-appliance-moving.png": { w: 450, h: 400 },
  "/assets/images/gallery/floor-carpet-protection.png": { w: 450, h: 400 },
  "/assets/images/gallery/moving-truck-fleet.png": { w: 450, h: 400 },
  "/assets/images/gallery/office-relocation-packers.png": { w: 450, h: 400 },
  "/assets/images/gallery/storage-packing-supplies.png": { w: 450, h: 400 },
  "/assets/images/gallery/truck-loading-boxes.png": { w: 450, h: 400 },
  "/assets/images/hero-movers.jpg": { w: 610, h: 408 },
  "/assets/images/img/imgi_2_all-day-movers-work.jpg": { w: 610, h: 408 },
  "/assets/images/img/imgi_39_Allday-Movers-Works-2-768x576.webp": { w: 768, h: 576 },
  "/assets/images/img/imgi_3_house-moving-Alldaymovers.jpg": { w: 406, h: 271 },
  "/assets/images/img/imgi_40_Allday-Movers-Works-6.webp": { w: 1126, h: 2000 },
  "/assets/images/img/imgi_42_Allday-Movers-Works-11.webp": { w: 1126, h: 2000 },
  "/assets/images/img/imgi_43_Allday-Movers-Works-8.webp": { w: 934, h: 2000 },
  "/assets/images/img/imgi_44_Allday-Movers-Works-3.webp": { w: 695, h: 1398 },
  "/assets/images/img/imgi_45_Allday-Movers-Works-7.webp": { w: 1536, h: 2048 },
  "/assets/images/img/imgi_4_Long-Distance-Moving-AlldayMovers.jpg": { w: 406, h: 271 },
  "/assets/images/img/imgi_50_Allday-Movers-Works-5.webp": { w: 1300, h: 1600 },
  "/assets/images/img/imgi_5_Office-Moving-AlldayMovers.jpg": { w: 406, h: 271 },
  "/assets/images/img/imgi_7_Seniors-Moving_-AllDayMovers.jpg": { w: 406, h: 271 },
  "/assets/images/img/imgi_8_Junk-Removal-AllDayMovers.jpg": { w: 406, h: 271 },
  "/assets/images/logo.png": { w: 881, h: 201 },
  "/assets/images/logos/imgi_21_HomeStars-Logo.jpg": { w: 294, h: 171 },
  "/assets/images/logos/imgi_22_yelpicon-1.png": { w: 294, h: 171 },
  "/assets/images/logos/imgi_23_bbb.png": { w: 274, h: 171 },
  "/assets/images/logos/imgi_24_yellow-pages-logo.png": { w: 294, h: 171 },
  "/assets/images/logos/imgi_25_trustpilot-logo.png": { w: 294, h: 171 },
  "/assets/images/moving-cost-calculation.png": { w: 740, h: 519 },
  "/assets/images/truck-loading-boxes.png": { w: 450, h: 400 },
  "/assets/images/work.jpg": { w: 610, h: 408 },
};

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getAttr(tag: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  const m = re.exec(tag);
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
}

/**
 * Deterministic HTML optimizer (safe for SSR + Client hydration):
 * 1. Converts eager YouTube <iframe> embeds into click-to-play thumbnail facades.
 * 2. Fixes sequential heading order on Homepage quote card (h3 -> h2).
 * 3. Stamps explicit width/height, decoding="async", and loading="lazy" on offscreen images.
 */
export function optimizePageBodyHtml(html: string, slug: string): string {
  if (!html) return html;

  let out = html;

  // 1. Replace YouTube iframes with click-to-play lightweight facade buttons
  out = out.replace(
    /<iframe\b([^>]*)>\s*<\/iframe>/gi,
    (fullMatch, attrs: string) => {
      const src = getAttr(attrs, "src") || "";
      const ytMatch =
        /https?:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com)\/embed\/([a-zA-Z0-9_-]{6,})/i.exec(
          src
        );
      if (!ytMatch) return fullMatch;

      const videoId = ytMatch[1];
      const title = getAttr(attrs, "title") || "Play video";
      const safeTitle = escapeAttr(title);

      return `<button type="button" class="yt-facade-btn" data-yt-id="${escapeAttr(
        videoId
      )}" data-yt-title="${safeTitle}" aria-label="Play video: ${safeTitle}"><img src="https://i.ytimg.com/vi/${escapeAttr(
        videoId
      )}/hqdefault.jpg" alt="${safeTitle}" width="480" height="360" loading="lazy" decoding="async" /><span class="yt-facade-play" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg></span></button>`;
    }
  );

  // 2. Fix heading hierarchy on homepage hero quote card (h1 -> h2 -> h3)
  if (slug === "index") {
    out = out.replace(
      /(<div\s+class="hero-quote-card-header"[^>]*>\s*)<h3>([\s\S]*?)<\/h3>/i,
      "$1<h2>$2</h2>"
    );
  }

  // 3. Add intrinsic width/height, decoding="async", and lazy loading on below-the-fold images
  let imgIndex = 0;
  out = out.replace(/<img\b([^>]*)>/gi, (fullMatch, attrs: string) => {
    const idx = imgIndex++;
    const src = getAttr(attrs, "src") || "";
    const normalizedSrc = src.split("?")[0];
    const dims = LOCAL_IMAGE_DIMENSIONS[normalizedSrc];

    let nextAttrs = attrs;

    if (dims) {
      if (!/\bwidth\s*=/i.test(nextAttrs)) {
        nextAttrs += ` width="${dims.w}"`;
      }
      if (!/\bheight\s*=/i.test(nextAttrs)) {
        nextAttrs += ` height="${dims.h}"`;
      }
    }

    if (!/\bdecoding\s*=/i.test(nextAttrs)) {
      nextAttrs += ' decoding="async"';
    }

    // On homepage, hero has no image so all images are below hero;
    // on other pages, keep the first image eager in case it sits above the fold.
    const shouldLazy = slug === "index" ? idx >= 5 : idx >= 1;
    if (shouldLazy && !/\bloading\s*=/i.test(nextAttrs)) {
      nextAttrs += ' loading="lazy"';
    }

    return `<img${nextAttrs}>`;
  });

  return out;
}
