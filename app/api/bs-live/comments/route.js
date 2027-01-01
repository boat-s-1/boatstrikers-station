import { NextResponse } from "next/server";
import { clientIp, hashIp } from "../../../../lib/bsLive/auth";
import { postComment } from "../../../../lib/bsLive/store";

export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const comment = await postComment({
      nickname: body?.nickname,
      text: body?.text,
      ipHash: hashIp(clientIp(request)),
    });
    return NextResponse.json({ comment }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "送信に失敗しました。" }, { status: error.status || 500 });
  }
}
