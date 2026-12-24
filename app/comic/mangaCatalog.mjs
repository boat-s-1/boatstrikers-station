// Only explicitly approved, already published works belong in this public catalog.
// Draft images, candidate records, and internal review notes stay outside /public.
export const mangaCatalog = Object.freeze([
  {
    "id": "2026-12-23-GAKUEN-04",
    "title": "霧の日のふなけん研究部",
    "series": "ふなけん研究部の日常",
    "description": "霧で水面が見えない朝。3人は部室で模型を使って研究することにしたけれど……？",
    "status": "published",
    "publishedAt": "2026-12-25",
    "image": "/comic/manga/2026-12-23-GAKUEN-04.webp",
    "width": 1024,
    "height": 1536,
    "alt": "みなも学園の4コマ漫画。霧で水面が見えず、部室で模型研究を始めた3人。初音がプリンを1マーク代わりに置き、キイナが食べようとすると一果がツッコミを入れる。",
    "dialogue": [
      {
        "speaker": "キイナ",
        "text": "水面が霧で見えないよ〜！"
      },
      {
        "speaker": "一果",
        "text": "じゃあ今日は模型で研究ね"
      },
      {
        "speaker": "初音",
        "text": "1マークはこれでいい？"
      },
      {
        "speaker": "キイナ",
        "text": "いただきまーす！"
      },
      {
        "speaker": "一果",
        "text": "食べるなー！！"
      }
    ]
  }
]);

const SAFE_ID = /^[0-9]{4}-[0-9]{2}-[0-9]{2}-GAKUEN-[0-9]{2}$/;
const SAFE_DATE = /^\d{4}-\d{2}-\d{2}$/;
export function selectPublishedManga(entries = mangaCatalog, today = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())) {
  const seen = new Set();
  return entries.filter(entry => {
    if (!entry || entry.status !== "published" || !SAFE_ID.test(entry.id) || seen.has(entry.id)) return false;
    if (!SAFE_DATE.test(entry.publishedAt ?? "") || entry.publishedAt > today) return false;
    const d = new Date(entry.publishedAt + "T00:00:00Z");
    if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10) !== entry.publishedAt) return false;
    if (entry.image !== `/comic/manga/${entry.id}.webp`) return false;
    if (!Number.isInteger(entry.width) || !Number.isInteger(entry.height) || entry.width < 1 || entry.height < 1) return false;
    if (!entry.title || !entry.series || !entry.alt || !Array.isArray(entry.dialogue)) return false;
    seen.add(entry.id);
    return true;
  }).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||b.id.localeCompare(a.id));
}
