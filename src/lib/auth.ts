import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "wp_air_tanah_session";

export interface SessionPayload {
  userId: string;
  role: "WP" | "SUPER_ADMIN";
  email: string;
  fullName: string;
  businessId?: string;
}

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "sulbar-air-tanah-default-dev-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+62")) {
    return "0" + cleaned.slice(3);
  }
  if (cleaned.startsWith("62")) {
    return "0" + cleaned.slice(2);
  }
  return cleaned;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      role: payload.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "WP",
      email: String(payload.email || ""),
      fullName: String(payload.fullName || ""),
      businessId: payload.businessId ? String(payload.businessId) : undefined,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
