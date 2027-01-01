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
