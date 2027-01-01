import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "../../../admin/sync/_lib/adminAuth";
import { NO_STORE_HEADERS } from "../../../../lib/bsLive/http";
import { processUpload } from "../../../../lib/bsLive/images";
import { adminSnapshot, runAdminAction, saveUploadedMedia } from "../../../../lib/bsLive/store";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const revalidate = 0;

async function guard() {
  if (!(await isAdminAuthenticated().catch(() => false))) {
    return NextResponse.json({ error: "ログインしてください。" }, { status: 401, headers: NO_STORE_HEADERS });
  }
  return null;
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  try {
    const snapshot = await adminSnapshot();
    return NextResponse.json(snapshot, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error.message || "取得に失敗しました。" }, { status: error.status || 500, headers: NO_STORE_HEADERS });
  }
}

export async function POST(request) {
  const denied = await guard();
  if (denied) return denied;
  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const kind = String(form.get("kind") || "post");
      const backgroundKind = kind === "background" || kind === "backgroundLandscape" || kind === "backgroundPortrait";
      const processed = await processUpload(file, { maxEdge: kind === "avatar" ? 512 : kind === "frame" ? 1400 : kind === "expression" ? 720 : backgroundKind ? 1920 : 1600 });
      const url = await saveUploadedMedia(processed);
      return NextResponse.json({ url }, { headers: NO_STORE_HEADERS });
    }
    const body = await request.json();
    const snapshot = await runAdminAction(body?.action, body || {});
    return NextResponse.json(snapshot, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error.message || "操作に失敗しました。" }, { status: error.status || 500, headers: NO_STORE_HEADERS });
  }
}
