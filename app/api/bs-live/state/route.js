import { NextResponse } from "next/server";
import { getStoreMode } from "../../../../lib/bsLive/backend";
import { getPublicSnapshot } from "../../../../lib/bsLive/store";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    if (getStoreMode() === "unconfigured") {
      return NextResponse.json({ error: "BS LIVEの保存先が未設定です。", configured: false }, { status: 503 });
    }
    const archiveId = new URL(request.url).searchParams.get("archiveId");
    const snapshot = await getPublicSnapshot({ archiveId: archiveId || undefined });
    return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "取得に失敗しました。" }, { status: error.status || 500 });
  }
}
