import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/discover",
  "/cafes",
  "/validator",
  "/friends",
  "/saved",
  "/settings",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow static image assets (e.g. /cafes/*.jpg) on public pages like Landing
  if (/\.(jpg|jpeg|png|webp|gif|svg|ico)$/i.test(pathname)) {
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/discover/:path*",
    "/cafes/:path*",
    "/validator/:path*",
    "/friends/:path*",
    "/saved/:path*",
    "/settings/:path*",
  ],
};
