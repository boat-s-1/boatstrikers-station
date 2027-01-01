import { NextResponse } from "next/server";
import { NO_STORE_HEADERS } from "../../../../lib/bsLive/http";
import { listArchives } from "../../../../lib/bsLive/store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

export async function GET() {
  try {
    const archives = await listArchives();
    return NextResponse.json({ archives }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error.message || "取得に失敗しました。" }, { status: error.status || 500, headers: NO_STORE_HEADERS });
  }
}
