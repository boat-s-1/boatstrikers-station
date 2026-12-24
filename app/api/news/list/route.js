import { NextResponse } from "next/server";
import { newsEditorialEnabled } from "../../../../lib/newsEditorial.mjs";
import { newsDayKey, normalizeNewsCharacter, normalizeNewsTab } from "../../../../lib/newsTaxonomy";
import { getNewsListing, normalizeNewsEvent, parseNewsPage } from "../../../news/newsQueries";

export const dynamic = "force-dynamic";

// /news の「もっと見る」用。公開記事の一覧表示データだけを返す読み取り専用 API。
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const requestedCategory = normalizeNewsTab(searchParams.get("category"));
  const category = requestedCategory === "editorial" && !newsEditorialEnabled(process.env) ? "all" : requestedCategory;
  const character = normalizeNewsCharacter(searchParams.get("character"));
  const event = normalizeNewsEvent(searchParams.get("event"));
  const q = String(searchParams.get("q") || "").slice(0, 200);
  const page = parseNewsPage(searchParams.get("page"));
  const listing = await getNewsListing({ category, character, event, q, page });
  const last = listing.items[listing.items.length - 1];
  return NextResponse.json(
    { items: listing.items, page: listing.page, totalPages: listing.totalPages, hasMore: listing.hasMore, total: listing.total, lastDayKey: last ? newsDayKey(last.publishedAt) : "" },
    { headers: { "Cache-Control": listing.editorialEnabled ? "private, no-store" : "public, s-maxage=60, stale-while-revalidate=120" } },
  );
}
