import { NextResponse, type NextRequest } from "next/server";
import {
  URL_GUARD_CONFIG,
  isBypassedUrlPath,
  isMalformedUrlPath,
} from "@/config/url-guard";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isBypassedUrlPath(pathname)) {
    return NextResponse.next();
  }

  if (pathname === "/404" || pathname === URL_GUARD_CONFIG.notFoundPath) {
    return NextResponse.next();
  }

  if (isMalformedUrlPath(request.url, pathname)) {
    return NextResponse.redirect(
      new URL(URL_GUARD_CONFIG.notFoundPath, request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|api/|assets/|\\.well-known/|favicon\\.ico$|favicon\\.png$|robots\\.txt$|sitemap\\.xml$).*)",
  ],
};
