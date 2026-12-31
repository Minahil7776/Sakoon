import { createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE = "sakoon_session";
const PASSWORD_CHANGE_COOKIE = "sakoon_password_change";
const MAX_AGE = 60 * 60 * 24; // 24 hours
const PASSWORD_CHANGE_MAX_AGE = 60 * 15;
const key = () => new TextEncoder().encode(process.env.JWT_SECRET);

export function passwordChangeFingerprint(passwordHash) {
  return createHash("sha256").update(passwordHash).digest("base64url");
}

export async function createSession(user) {
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());

  const jar = await cookies();
  jar.delete(PASSWORD_CHANGE_COOKIE);
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function createPasswordChangeSession(user) {
  const token = await new SignJWT({
    purpose: "password-change",
    passwordFingerprint: passwordChangeFingerprint(user.passwordHash),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${PASSWORD_CHANGE_MAX_AGE}s`)
    .sign(key());

  const jar = await cookies();
  jar.delete(COOKIE);
  jar.set(PASSWORD_CHANGE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PASSWORD_CHANGE_MAX_AGE,
  });
}

export async function getPasswordChangeSession() {
  const token = (await cookies()).get(PASSWORD_CHANGE_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (
      payload.purpose !== "password-change" ||
      typeof payload.sub !== "string" ||
      typeof payload.passwordFingerprint !== "string"
    ) return null;
    return { userId: payload.sub, passwordFingerprint: payload.passwordFingerprint };
  } catch {
    return null;
  }
}

export async function getSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (typeof payload.iat !== "number" || payload.iat * 1000 < Date.now() - MAX_AGE * 1000)
      return null;
    return { userId: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
  jar.delete(PASSWORD_CHANGE_COOKIE);
}

export const SESSION_COOKIE = COOKIE;
