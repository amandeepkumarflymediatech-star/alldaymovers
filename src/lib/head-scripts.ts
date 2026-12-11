export interface ParsedHeadTag {
  tag: "script" | "meta" | "link" | "style";
  attrs: Record<string, string | boolean>;
  content: string;
}

export interface ParsedGlobalSnippets {
  headTags: ParsedHeadTag[];
  bodyNonScriptHtml: string;
}

const ATTR_NAME_MAP: Record<string, string> = {
  charset: "charSet",
  class: "className",
  crossorigin: "crossOrigin",
  "http-equiv": "httpEquiv",
  nomodule: "noModule",
  referrerpolicy: "referrerPolicy",
  fetchpriority: "fetchPriority",
};

const BOOLEAN_ATTRS = new Set(["async", "defer", "nomodule", "noModule"]);

function parseAttributes(attrString: string): Record<string, string | boolean> {
  const attrs: Record<string, string | boolean> = {};
  const attrRegex =
    /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(attrString)) !== null) {
    const rawName = match[1];
    if (!rawName) continue;
    const lower = rawName.toLowerCase();
    const mappedName = ATTR_NAME_MAP[lower] || rawName;
    const value = match[2] ?? match[3] ?? match[4];

    if (BOOLEAN_ATTRS.has(lower)) {
      attrs[mappedName] = value === undefined ? true : value !== "false";
    } else if (value !== undefined) {
      attrs[mappedName] = value;
    } else {
      attrs[mappedName] = "";
    }
  }

  return attrs;
}

function stripHtmlComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, "");
}

/**
 * Extracts <script>, <meta>, <link>, and <style> elements from admin-managed
 * snippet HTML so they can be rendered directly inside <head> during SSR.
 * Any raw JS without <script> tags in headHtml is wrapped as an inline <script>.
 */
export function parseGlobalSnippets(
  headHtml: string,
  footerHtml: string
): ParsedGlobalSnippets {
  const headTags: ParsedHeadTag[] = [];
  const bodyChunks: string[] = [];

  const extractTags = (raw: string, wrapPlainTextAsScript: boolean) => {
    const cleaned = stripHtmlComments(raw || "").trim();
    if (!cleaned) return;

    const tagRegex =
      /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>|<(meta|link)\b([^>]*?)\s*\/?>/gi;

    let lastIndex = 0;
    let matchedAnyTag = false;
    let match: RegExpExecArray | null;

    while ((match = tagRegex.exec(cleaned)) !== null) {
      matchedAnyTag = true;
      const between = cleaned.slice(lastIndex, match.index).trim();
      if (between) {
        if (wrapPlainTextAsScript && !/<\s*[a-z]/i.test(between)) {
          headTags.push({ tag: "script", attrs: {}, content: between });
        } else {
          bodyChunks.push(between);
        }
      }

      if (match[1]) {
        const tagName = match[1].toLowerCase() as "script" | "style";
        headTags.push({
          tag: tagName,
          attrs: parseAttributes(match[2] || ""),
          content: match[3] || "",
        });
      } else if (match[4]) {
        const tagName = match[4].toLowerCase() as "meta" | "link";
        headTags.push({
          tag: tagName,
          attrs: parseAttributes(match[5] || ""),
          content: "",
        });
      }

      lastIndex = tagRegex.lastIndex;
    }

    const trailing = cleaned.slice(lastIndex).trim();
    if (trailing) {
      if (
        (!matchedAnyTag || wrapPlainTextAsScript) &&
        !/<\s*[a-z]/i.test(trailing)
      ) {
        headTags.push({ tag: "script", attrs: {}, content: trailing });
      } else {
        bodyChunks.push(trailing);
      }
    }
  };

  extractTags(headHtml, true);
  // Move all <script>, <meta>, <link>, <style> tags from footer snippets into <head> too;
  // only non-script tags (e.g. <noscript><iframe>) stay in body.
  extractTags(footerHtml, true);

  return {
    headTags,
    bodyNonScriptHtml: bodyChunks.join("\n").trim(),
  };
}
