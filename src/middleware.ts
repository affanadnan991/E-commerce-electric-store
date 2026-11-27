import { NextRequest, NextResponse } from "next/server";
import { isSameOriginMutationRequest } from "@/modules/security/csrf";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    const ok = isSameOriginMutationRequest({
      method: req.method,
      pathname,
      hostHeader: req.headers.get("host"),
      originHeader: req.headers.get("origin"),
      refererHeader: req.headers.get("referer"),
      appUrl: process.env.APP_URL,
    });

    if (!ok) {
      return NextResponse.json(
        { error: "Cross-origin state-changing request rejected." },
        { status: 403 }
      );
    }
  }

  const res = NextResponse.next();

  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    res.headers.set("Cache-Control", "no-store, max-age=0");
  }

  return res;
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*"],
};
