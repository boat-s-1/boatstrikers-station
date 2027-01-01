import { NextResponse } from "next/server";
import { readLocalMedia } from "../../../../../lib/bsLive/backend";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  const { filename } = await params;
  const buffer = await readLocalMedia(filename);
  if (!buffer) return NextResponse.json({ error: "not found" }, { status: 404 });
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
