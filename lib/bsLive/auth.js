import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "bs_live_admin";
const MAX_AGE_SECONDS = 60 * 60 * 18;

function password() {
  return process.env.BS_LIVE_ADMIN_PASSWORD || "";
}

function sign(payload) {
  const secret = password();
  if (!secret) return "";
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function isLiveAdminConfigured() {
  return Boolean(password());
}

export function verifyLiveAdminPassword(input) {
  const secret = password();
  if (!secret) return false;
  const a = crypto.createHash("sha256").update(String(input || "")).digest();
  const b = crypto.createHash("sha256").update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

export function createLiveAdminToken() {
  const expiresAt = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = String(expiresAt);
  return `${payload}.${sign(payload)}`;
}

export function verifyLiveAdminToken(token) {
  if (!password() || !token || typeof token !== "string") return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  if (Number(payload) <= Date.now()) return false;
  const expected = sign(payload);
  if (signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export async function isLiveAdminAuthenticated() {
  const store = await cookies();
  return verifyLiveAdminToken(store.get(COOKIE_NAME)?.value);
}

export function liveAdminCookie() {
  return {
    name: COOKIE_NAME,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: MAX_AGE_SECONDS,
    },
  };
}

export function hashIp(ip) {
  return crypto.createHash("sha256").update(String(ip || "unknown")).digest("hex").slice(0, 24);
}

export function clientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "local";
}
