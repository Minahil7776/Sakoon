import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req) {
  const token = req.cookies.get("sakoon_session")?.value;
  const passwordChangeToken = req.cookies.get("sakoon_password_change")?.value;
  let role = null;
  let passwordChangeRequired = false;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET));
      role = payload.role;
    } catch {}
  }
  if (passwordChangeToken) {
    try {
      const { payload } = await jwtVerify(passwordChangeToken, new TextEncoder().encode(process.env.JWT_SECRET));
      passwordChangeRequired = payload.purpose === "password-change";
    } catch {}
  }
  const valid = !!role;
  const { pathname } = req.nextUrl;
  const passwordChangePath = pathname === "/change-password";
  const passwordChangeApiPath = pathname === "/api/auth/change-password";

  if (passwordChangeRequired && !passwordChangePath && !passwordChangeApiPath)
    return NextResponse.redirect(new URL("/change-password", req.url));
  if (passwordChangePath && !passwordChangeRequired)
    return NextResponse.redirect(new URL(valid ? "/dashboard" : "/login", req.url));

  const protectedPath = ["/dashboard", "/admin", "/psychologist"].some((p) => pathname.startsWith(p));

  if (protectedPath && !valid) return NextResponse.redirect(new URL("/login", req.url));
  // First line of defence only; every page and action re-checks the role against the database.
  if (pathname.startsWith("/admin") && role !== "admin")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  if (pathname.startsWith("/psychologist") && role !== "psychologist")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  if ((pathname === "/login" || pathname === "/register") && valid)
    return NextResponse.redirect(new URL("/dashboard", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/psychologist/:path*", "/login", "/register", "/change-password", "/api/auth/change-password"],
};
