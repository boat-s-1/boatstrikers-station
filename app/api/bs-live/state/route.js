import { NextResponse } from "next/server";
import { getStoreMode } from "../../../../lib/bsLive/backend";
import { NO_STORE_HEADERS } from "../../../../lib/bsLive/http";
import { getPublicSnapshot } from "../../../../lib/bsLive/store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET(request) {
  try {
    if (getStoreMode() === "unconfigured") {
      return NextResponse.json({ error: "BS LIVEの保存先が未設定です。", configured: false }, { status: 503, headers: NO_STORE_HEADERS });
    }
    const archiveId = new URL(request.url).searchParams.get("archiveId");
    const snapshot = await getPublicSnapshot({ archiveId: archiveId || undefined });
    return NextResponse.json(snapshot, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error.message || "取得に失敗しました。" }, { status: error.status || 500, headers: NO_STORE_HEADERS });
  }
}
