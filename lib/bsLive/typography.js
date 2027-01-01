export const FONT_OPTIONS = [
  { id: "gothic", label: "標準ゴシック" },
  { id: "mplus", label: "M PLUS Rounded 1c" },
  { id: "kosugi", label: "Kosugi Maru" },
  { id: "zen", label: "Zen Maru Gothic" },
  { id: "kiwi", label: "Kiwi Maru" },
  { id: "yusei", label: "Yusei Magic" },
  { id: "klee", label: "Klee One" },
  { id: "dela", label: "Dela Gothic One" },
  { id: "rocknroll", label: "RocknRoll One" },
  { id: "hachi", label: "Hachi Maru Pop" },
  { id: "dot", label: "DotGothic16" },
];

export const FONT_IDS = FONT_OPTIONS.map((item) => item.id);

export const TYPE_AREAS = [
  { id: "feed", label: "メイン投稿", min: 12, max: 22, preview: "今日の予想、いくよ！" },
  { id: "comments", label: "コメント欄", min: 12, max: 22, preview: "応援してます！" },
  { id: "speech", label: "吹き出し", min: 11, max: 18, preview: "蒲郡11R予想中！" },
  { id: "title", label: "企画名", min: 18, max: 34, preview: "夜の舟券ライブ" },
];

export const SIZE_STEPS = {
  feed: { S: 12, M: 14, L: 17, XL: 20 },
  comments: { S: 12, M: 14, L: 17, XL: 20 },
  speech: { S: 11, M: 13, L: 15, XL: 18 },
  title: { S: 20, M: 24, L: 28, XL: 32 },
};

export function defaultTypography() {
  return {
    feed: { font: "gothic", size: null },
    comments: { font: "gothic", size: null },
    speech: { font: "gothic", size: null },
    title: { font: "gothic", size: null },
  };
}

function clampSize(area, value) {
  if (value == null || value === "") return null;
  const size = Number(value);
  if (!Number.isFinite(size)) return null;
  const spec = TYPE_AREAS.find((item) => item.id === area);
  return Math.min(spec.max, Math.max(spec.min, Math.round(size)));
}

export function normalizeTypography(raw) {
  const next = defaultTypography();
  const source = raw && typeof raw === "object" ? raw : {};
  for (const area of TYPE_AREAS) {
    const item = source[area.id] && typeof source[area.id] === "object" ? source[area.id] : {};
    next[area.id] = {
      font: FONT_IDS.includes(item.font) ? item.font : "gothic",
      size: clampSize(area.id, item.size),
    };
  }
  return next;
}

export function fontStack(fontId) {
  if (!fontId || fontId === "gothic") return "inherit";
  return `var(--font-${fontId}), sans-serif`;
}
