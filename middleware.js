import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { homeForRole } from "./lib/role-routes";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24;

export async function middleware(req) {
  const token = req.cookies.get("sakoon_session")?.value;
  const passwordChangeToken = req.cookies.get("sakoon_password_change")?.value;
  let role = null;
  let passwordChangeRequired = false;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET));
      if (
        typeof payload.iat === "number" &&
        payload.iat * 1000 >= Date.now() - SESSION_MAX_AGE_SECONDS * 1000
      )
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
  const roleHome = homeForRole(role);

  if (passwordChangeRequired && !passwordChangePath && !passwordChangeApiPath)
    return NextResponse.redirect(new URL("/change-password", req.url));
  if (passwordChangePath && !passwordChangeRequired)
    return NextResponse.redirect(new URL(valid ? roleHome : "/login", req.url));

  const psychologistArea = pathname === "/psychologist" || pathname.startsWith("/psychologist/");
  const protectedPath = ["/dashboard", "/admin"].some((p) => pathname.startsWith(p)) || psychologistArea;

  if (protectedPath && !valid) return NextResponse.redirect(new URL("/login", req.url));
  // First line of defence only; every page and action re-checks the role against the database.
  if (pathname.startsWith("/admin") && role !== "admin")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  if (psychologistArea && role !== "psychologist")
    return NextResponse.redirect(new URL("/dashboard", req.url));
  if ((pathname === "/login" || pathname === "/register") && valid)
    return NextResponse.redirect(new URL(roleHome, req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/psychologist/:path*", "/login", "/register", "/change-password", "/api/auth/change-password"],
};
