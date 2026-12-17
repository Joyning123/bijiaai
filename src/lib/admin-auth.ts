import crypto from "node:crypto";
import type { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "airadar_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getAdminSecret(): string {
  return process.env.ADMIN_TOKEN || "admin888";
}

function signSession(expSec: number): string {
  const secret = getAdminSecret();
  const payload = `v1.${expSec}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function createAdminSessionCookieValue(): string {
  const expSec = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE;
  return signSession(expSec);
}

export function verifyAdminSessionCookie(cookieVal: string | undefined): boolean {
  if (!cookieVal) return false;
  const parts = cookieVal.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expSec = Number(parts[1]);
  if (!Number.isFinite(expSec) || expSec < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = signSession(expSec);
  const a = Buffer.from(cookieVal);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRawAdminToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const expected = getAdminSecret();
  const a = Buffer.from(token.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Dual-mode admin verification:
 * 1) Existing `x-admin-token` header (100% compatible with CLI/cron scripts)
 * 2) Signed HttpOnly 7-day session cookie (`airadar_admin_session`)
 */
export function isAdminRequest(req: NextRequest): boolean {
  const headerToken = req.headers.get("x-admin-token");
  if (verifyRawAdminToken(headerToken)) return true;
  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionCookie(cookieVal);
}
