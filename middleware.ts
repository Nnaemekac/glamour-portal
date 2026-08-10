import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("glamour_token")?.value;
  const role = request.cookies.get("glamour_role")?.value;
  const { pathname } = request.nextUrl;

  if (pathname === "/login") {
    if (token) {
      return NextResponse.redirect(
        new URL(role === "SUPER_ADMIN" ? "/super" : "/dashboard", request.url)
      );
    }
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (pathname.startsWith("/super") && role !== "SUPER_ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/super/:path*",
    "/dashboard",
    "/students/:path*",
    "/teachers/:path*",
    "/parents/:path*",
    "/enrollments/:path*",
    "/classes/:path*",
    "/subjects/:path*",
    "/timetable/:path*",
    "/sessions/:path*",
    "/announcements/:path*",
    "/payments/:path*",
    "/branches/:path*",
    "/reports/:path*",
  ],
};
