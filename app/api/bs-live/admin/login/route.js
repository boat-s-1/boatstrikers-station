import { NextResponse } from "next/server";
import {
  createLiveAdminToken,
  isLiveAdminConfigured,
  liveAdminCookie,
  verifyLiveAdminPassword,
} from "../../../../../lib/bsLive/auth";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    if (!isLiveAdminConfigured()) {
      return NextResponse.json({ error: "BS_LIVE_ADMIN_PASSWORD が未設定です。" }, { status: 503 });
    }
    const body = await request.json().catch(() => ({}));
    if (!verifyLiveAdminPassword(body?.password)) {
      return NextResponse.json({ error: "パスワードが違います。" }, { status: 401 });
    }
    const cookie = liveAdminCookie();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(cookie.name, createLiveAdminToken(), cookie.options);
    return response;
  } catch (error) {
    return NextResponse.json({ error: error.message || "ログインに失敗しました。" }, { status: 500 });
  }
}
