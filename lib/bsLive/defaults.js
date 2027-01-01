export const STREAMER_IDS = ["ichika", "kiina", "hatsune"];

export const DEFAULT_STREAMERS = [
  {
    id: "ichika",
    name: "一果",
    color: "#1f7a4d",
    avatarUrl: "/bs-live/ichika-avatar.webp",
    characterUrl: "/bs-live/ichika-character.webp",
    frameUrl: "/bs-live/ichika-frame.webp",
  },
  {
    id: "kiina",
    name: "キイナ",
    color: "#d4920b",
    avatarUrl: "/bs-live/kiina-avatar.webp",
    characterUrl: "/bs-live/kiina-character.webp",
    frameUrl: "/bs-live/kiina-frame.webp",
  },
  {
    id: "hatsune",
    name: "初音",
    color: "#8b4dcc",
    avatarUrl: "/bs-live/hatsune-avatar.webp",
    characterUrl: "/bs-live/hatsune-character.webp",
    frameUrl: "/bs-live/hatsune-frame.webp",
  },
];

export const COMMENT_MAX_LENGTH = 80;
export const NICKNAME_MAX_LENGTH = 12;
export const POST_MAX_LENGTH = 400;
export const TITLE_MAX_LENGTH = 40;
export const DESCRIPTION_MAX_LENGTH = 1200;
export const DEFAULT_BACKGROUND_URL = "/bs-live/stage-bg.webp";
export const DEFAULT_MOBILE_BACKGROUND_URL = "/bs-live/bg-portrait-1.webp";
export const AUTO_ROTATE_MINUTES_DEFAULT = 5;
export const AUTO_ROTATE_MINUTES_MIN = 1;
export const AUTO_ROTATE_MINUTES_MAX = 60;

export const BUILTIN_LANDSCAPE_BACKGROUNDS = [
  { id: "landscape-stage", label: "校庭", url: "/bs-live/stage-bg.webp", builtin: true },
  { id: "landscape-1", label: "おんぶ", url: "/bs-live/bg-landscape-1.webp", builtin: true },
  { id: "landscape-2", label: "ジャンプ", url: "/bs-live/bg-landscape-2.webp", builtin: true },
  { id: "landscape-3", label: "かけっこ", url: "/bs-live/bg-landscape-3.webp", builtin: true },
  { id: "landscape-4", label: "芝生", url: "/bs-live/bg-landscape-4.webp", builtin: true },
  { id: "landscape-5", label: "ばんざい", url: "/bs-live/bg-landscape-5.webp", builtin: true },
];

export const BUILTIN_PORTRAIT_BACKGROUNDS = [
  { id: "portrait-1", label: "ジャンプ", url: "/bs-live/bg-portrait-1.webp", builtin: true },
  { id: "portrait-2", label: "ピースジャンプ", url: "/bs-live/bg-portrait-2.webp", builtin: true },
  { id: "portrait-3", label: "かけっこ", url: "/bs-live/bg-portrait-3.webp", builtin: true },
  { id: "portrait-4", label: "ガッツ", url: "/bs-live/bg-portrait-4.webp", builtin: true },
  { id: "portrait-5", label: "手つなぎ", url: "/bs-live/bg-portrait-5.webp", builtin: true },
  { id: "portrait-6", label: "ポーズ", url: "/bs-live/bg-portrait-6.webp", builtin: true },
];
export const COMMENT_COOLDOWN_MS = 4000;
export const REACTIONS = [
  { id: "wave", label: "手を振る" },
  { id: "jump", label: "ジャンプ" },
  { id: "happy", label: "喜ぶ" },
];

export function defaultState() {
  return {
    currentStreamerId: "ichika",
    liveBroadcastId: null,
    lastReaction: null,
    lastAdminPost: null,
    backgroundUrl: "/bs-live/stage-bg.webp",
    landscapeBackgrounds: BUILTIN_LANDSCAPE_BACKGROUNDS,
    portraitBackgrounds: BUILTIN_PORTRAIT_BACKGROUNDS,
    selectedLandscapeId: "landscape-stage",
    selectedPortraitId: "portrait-1",
    autoRotate: false,
    autoRotateMinutes: AUTO_ROTATE_MINUTES_DEFAULT,
    rotateStartedAt: null,
    lastDescription: "",
    updatedAt: new Date().toISOString(),
  };
}

export function sanitizeColor(value, fallback) {
  const color = String(value || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : fallback;
}

export function sanitizeText(value, max) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, max);
}

export function clampRotateMinutes(value) {
  const minutes = Number(value);
  if (!Number.isFinite(minutes)) return AUTO_ROTATE_MINUTES_DEFAULT;
  return Math.min(AUTO_ROTATE_MINUTES_MAX, Math.max(AUTO_ROTATE_MINUTES_MIN, Math.round(minutes)));
}

export function mergeBackgroundGallery(saved, builtins) {
  const uploaded = (Array.isArray(saved) ? saved : [])
    .filter((item) => item && !item.builtin && item.id && item.url)
    .map((item) => ({
      id: String(item.id),
      label: String(item.label || "追加した背景"),
      url: String(item.url),
      builtin: false,
    }));
  return [...builtins.map((item) => ({ ...item })), ...uploaded];
}

export function publicStreamer(streamer) {
  return {
    id: streamer.id,
    name: streamer.name,
    color: streamer.color,
    avatarUrl: streamer.avatarUrl,
    characterUrl: streamer.characterUrl,
    frameUrl: streamer.frameUrl,
  };
}
