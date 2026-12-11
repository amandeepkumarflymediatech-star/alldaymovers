import { NextResponse, type NextRequest } from "next/server";
import {
  URL_GUARD_CONFIG,
  isBypassedUrlPath,
  isMalformedUrlPath,
  isMalformedUrlQuery,
} from "@/config/url-guard";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  requestHeaders.set("x-search", request.nextUrl.search || "");

  if (isBypassedUrlPath(pathname)) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  if (pathname === "/404" || pathname === URL_GUARD_CONFIG.notFoundPath) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  const originalUrl = request.headers.get("x-original-url");
  if (
    isMalformedUrlPath(request.url, pathname) ||
    isMalformedUrlQuery(request.url) ||
    (originalUrl &&
      (isMalformedUrlPath(originalUrl, pathname) ||
        isMalformedUrlQuery(originalUrl)))
  ) {
    return NextResponse.redirect(
      new URL(URL_GUARD_CONFIG.notFoundPath, request.url)
    );
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: [
    "/((?!_next/|api/|assets/|\\.well-known/|favicon\\.ico$|favicon\\.png$|robots\\.txt$|sitemap\\.xml$).*)",
  ],
};
