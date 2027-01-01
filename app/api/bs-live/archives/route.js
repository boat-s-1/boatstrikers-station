import { NextResponse } from "next/server";
import { listArchives } from "../../../../lib/bsLive/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const archives = await listArchives();
    return NextResponse.json({ archives }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error.message || "取得に失敗しました。" }, { status: error.status || 500 });
  }
}
