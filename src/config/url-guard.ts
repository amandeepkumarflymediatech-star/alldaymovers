/**
 * Shared URL validation configuration for Edge Middleware and Client Router.
 * Any malformed path (double slashes, special characters, bad percent encoding)
 * or invalid URL hash fragment (e.g. ##, #@, #!) redirects to NOT_FOUND_PATH.
 */
export const URL_GUARD_CONFIG = {
  notFoundPath: "/404/",
  allowedPathRegex: /^\/(?:[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/?)?$/,
  allowedHashRegex: /^#[a-zA-Z0-9_-]+$/,
  disallowedQueryCharRegex: /["'{}\[\]<>()*!$^|;:\\`?@#]/,
  bypassExactPaths: [
    "/favicon.ico",
    "/favicon.png",
    "/robots.txt",
    "/sitemap.xml",
  ],
  bypassPrefixes: ["/_next/", "/api/", "/assets/", "/.well-known/"],
} as const;

export function isBypassedUrlPath(pathname: string): boolean {
  if (
    (URL_GUARD_CONFIG.bypassExactPaths as readonly string[]).includes(pathname)
  ) {
    return true;
  }
  return URL_GUARD_CONFIG.bypassPrefixes.some((prefix) =>
    pathname.startsWith(prefix)
  );
}

export function extractRawPathname(rawUrl: string): string {
  const afterOrigin = rawUrl.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/?#]*/, "");
  return afterOrigin.split(/[?#]/)[0] || "/";
}

export function isMalformedUrlPath(rawUrl: string, pathname: string): boolean {
  const rawPath = extractRawPathname(rawUrl);

  if (rawPath.includes("//") || pathname.includes("//")) {
    return true;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    return true;
  }

  if (
    !URL_GUARD_CONFIG.allowedPathRegex.test(rawPath) ||
    !URL_GUARD_CONFIG.allowedPathRegex.test(decodedPath)
  ) {
    return true;
  }

  return false;
}

export function isMalformedUrlQuery(rawUrl: string): boolean {
  const withoutHash = rawUrl.split("#")[0] || "";
  const qIdx = withoutHash.indexOf("?");
  if (qIdx === -1) return false;

  const rawQuery = withoutHash.slice(qIdx + 1);
  if (!rawQuery) return true;

  if (URL_GUARD_CONFIG.disallowedQueryCharRegex.test(rawQuery)) {
    return true;
  }

  let decodedQuery: string;
  try {
    decodedQuery = decodeURIComponent(rawQuery);
  } catch {
    return true;
  }

  return URL_GUARD_CONFIG.disallowedQueryCharRegex.test(decodedQuery);
}

export function isMalformedUrlHash(hash: string, fullHref: string): boolean {
  if (hash) {
    return !URL_GUARD_CONFIG.allowedHashRegex.test(hash);
  }
  return fullHref.endsWith("#");
}
