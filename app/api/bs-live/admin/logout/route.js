import { NextResponse } from "next/server";
import { liveAdminCookie } from "../../../../../lib/bsLive/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const cookie = liveAdminCookie();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookie.name, "", { ...cookie.options, maxAge: 0 });
  return response;
}
