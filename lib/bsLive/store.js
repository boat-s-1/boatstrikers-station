import crypto from "node:crypto";
import {
  AUTO_ROTATE_MINUTES_DEFAULT,
  BUILTIN_LANDSCAPE_BACKGROUNDS,
  BUILTIN_PORTRAIT_BACKGROUNDS,
  COMMENT_COOLDOWN_MS,
  COMMENT_MAX_LENGTH,
  DEFAULT_BACKGROUND_URL,
  DEFAULT_MOBILE_BACKGROUND_URL,
  BUILTIN_EXPRESSIONS,
  DEFAULT_STREAMERS,
  DESCRIPTION_MAX_LENGTH,
  FIXED_SPEECH_MAX_LENGTH,
  NICKNAME_MAX_LENGTH,
  POST_MAX_LENGTH,
  REACTIONS,
  STREAMER_IDS,
  TITLE_MAX_LENGTH,
  clampRotateMinutes,
  defaultExpressionId,
  defaultState,
  mergeBackgroundGallery,
  mergeExpressionGallery,
  publicStreamer,
  sanitizeColor,
  sanitizeText,
} from "./defaults";
import { normalizeTypography } from "./typography";
import { listJson, readJson, removeMedia, removePath, saveMedia, writeJson } from "./backend";

let queue = Promise.resolve();

function withLock(fn) {
  const run = queue.then(fn, fn);
  queue = run.then(() => undefined, () => undefined);
  return run;
}

function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

async function loadStreamers() {
  const saved = await readJson("streamers.json", null);
  const byId = new Map((saved || []).map((item) => [item.id, item]));
  const streamers = DEFAULT_STREAMERS.map((base) => {
    const extra = byId.get(base.id) || {};
    return {
      ...base,
      ...extra,
      id: base.id,
      name: base.name,
      color: sanitizeColor(extra.color, base.color),
      avatarUrl: extra.avatarUrl || base.avatarUrl,
      characterUrl: extra.characterUrl || base.characterUrl,
      frameUrl: extra.frameUrl || base.frameUrl,
    };
  });
  if (!saved) await writeJson("streamers.json", streamers);
  return streamers;
}

function normalizeState(raw) {
  const state = { ...defaultState(), ...(raw || {}) };
  state.landscapeBackgrounds = mergeBackgroundGallery(state.landscapeBackgrounds, BUILTIN_LANDSCAPE_BACKGROUNDS);
  state.portraitBackgrounds = mergeBackgroundGallery(state.portraitBackgrounds, BUILTIN_PORTRAIT_BACKGROUNDS);

  const legacyUrl = String(state.backgroundUrl || "").trim();
  const knownLandscape = new Set(state.landscapeBackgrounds.map((item) => item.url));
  if (legacyUrl && !knownLandscape.has(legacyUrl) && !legacyUrl.startsWith("/bs-live/")) {
    const legacy = { id: "landscape-legacy", label: "以前の背景", url: legacyUrl, builtin: false };
    state.landscapeBackgrounds = [...state.landscapeBackgrounds, legacy];
    if (!state.selectedLandscapeId || state.selectedLandscapeId === "landscape-stage") {
      state.selectedLandscapeId = legacy.id;
    }
  }

  if (!state.landscapeBackgrounds.some((item) => item.id === state.selectedLandscapeId)) {
    state.selectedLandscapeId = state.landscapeBackgrounds[0]?.id || "landscape-stage";
  }
  if (!state.portraitBackgrounds.some((item) => item.id === state.selectedPortraitId)) {
    state.selectedPortraitId = state.portraitBackgrounds[0]?.id || "portrait-1";
  }
  state.autoRotate = Boolean(state.autoRotate);
  state.autoRotateMinutes = clampRotateMinutes(state.autoRotateMinutes || AUTO_ROTATE_MINUTES_DEFAULT);
  state.expressions = state.expressions && typeof state.expressions === "object" ? state.expressions : {};
  state.selectedExpressionIds = state.selectedExpressionIds && typeof state.selectedExpressionIds === "object"
    ? state.selectedExpressionIds
    : {};
  for (const streamerId of STREAMER_IDS) {
    const uploaded = Array.isArray(state.expressions[streamerId]) ? state.expressions[streamerId] : [];
    state.expressions[streamerId] = uploaded
      .filter((item) => item && !item.builtin && item.id && item.url)
      .map((item) => ({
        id: String(item.id),
        label: String(item.label || "追加した表情"),
        url: String(item.url),
        builtin: false,
      }));
    const known = new Set([
      defaultExpressionId(streamerId),
      ...(BUILTIN_EXPRESSIONS[streamerId] || []).map((item) => item.id),
      ...state.expressions[streamerId].map((item) => item.id),
    ]);
    if (!known.has(state.selectedExpressionIds[streamerId])) {
      state.selectedExpressionIds[streamerId] = defaultExpressionId(streamerId);
    }
  }
  state.fixedSpeech = sanitizeText(state.fixedSpeech, FIXED_SPEECH_MAX_LENGTH);
  state.typography = normalizeTypography(state.typography);
  return state;
}

function expressionGallery(state, streamer) {
  return mergeExpressionGallery(state.expressions?.[streamer.id], streamer);
}

function activeExpression(state, streamer) {
  const gallery = expressionGallery(state, streamer);
  const selectedId = state.selectedExpressionIds?.[streamer.id] || defaultExpressionId(streamer.id);
  return gallery.find((item) => item.id === selectedId) || gallery[0];
}

function streamerView(state, streamer, archiveBroadcast = null) {
  const view = publicStreamer(streamer);
  if (archiveBroadcast?.characterUrl) {
    view.characterUrl = archiveBroadcast.characterUrl;
    view.expressionId = archiveBroadcast.expressionId || "";
    return view;
  }
  const expression = activeExpression(state, streamer);
  view.characterUrl = expression?.url || streamer.characterUrl;
  view.expressionId = expression?.id || defaultExpressionId(streamer.id);
  return view;
}

async function rememberLiveLook(state, streamer) {
  if (!state.liveBroadcastId) return;
  const broadcast = await readJson(`broadcasts/${state.liveBroadcastId}.json`, null);
  if (!broadcast) return;
  const expression = activeExpression(state, streamer);
  broadcast.fixedSpeech = state.fixedSpeech || "";
  broadcast.expressionId = expression?.id || "";
  broadcast.characterUrl = expression?.url || streamer.characterUrl;
  await writeJson(`broadcasts/${broadcast.id}.json`, broadcast);
}

function galleryFor(state, orientation) {
  return orientation === "portrait" ? state.portraitBackgrounds : state.landscapeBackgrounds;
}

function selectedIdFor(state, orientation) {
  return orientation === "portrait" ? state.selectedPortraitId : state.selectedLandscapeId;
}

function activeBackground(state, orientation, now = Date.now()) {
  const list = galleryFor(state, orientation);
  const fallbackUrl = orientation === "portrait" ? DEFAULT_MOBILE_BACKGROUND_URL : DEFAULT_BACKGROUND_URL;
  if (!list.length) return { id: "", url: fallbackUrl, label: "", builtin: true };
  let index = list.findIndex((item) => item.id === selectedIdFor(state, orientation));
  if (index < 0) index = 0;
  if (state.autoRotate && list.length > 1) {
    const started = Date.parse(state.rotateStartedAt || "") || now;
    const steps = Math.floor(Math.max(0, now - started) / (state.autoRotateMinutes * 60 * 1000));
    index = (index + steps) % list.length;
  }
  return list[index];
}

function backgroundFields(state) {
  const landscape = activeBackground(state, "landscape");
  const portrait = activeBackground(state, "portrait");
  return {
    backgroundUrl: landscape.url,
    backgroundPcUrl: landscape.url,
    backgroundMobileUrl: portrait.url,
    activeLandscapeId: landscape.id,
    activePortraitId: portrait.id,
  };
}

function parseOrientation(value) {
  if (value === "portrait" || value === "landscape") return value;
  fail("背景の向きを選んでください。");
}

function isUploadedBackgroundUrl(url) {
  return /^\/api\/bs-live\/media\/[a-zA-Z0-9._-]+$/.test(url) || /^https:\/\/\S+$/.test(url);
}

async function loadState() {
  const saved = await readJson("state.json", null);
  if (saved) return normalizeState(saved);
  const initial = normalizeState(defaultState());
  await writeJson("state.json", initial);
  return initial;
}

async function saveState(state) {
  const next = { ...state, updatedAt: new Date().toISOString() };
  await writeJson("state.json", next);
  return next;
}

function sortByTime(rows) {
  return [...rows].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
}

async function loadBroadcastBundle(broadcastId) {
  if (!broadcastId) return { posts: [], comments: [] };
  const [posts, comments] = await Promise.all([
    listJson(`posts/${broadcastId}`),
    listJson(`comments/${broadcastId}`),
  ]);
  return {
    posts: sortByTime(posts.filter((item) => !item.deleted)),
    comments: sortByTime(comments.filter((item) => !item.deleted)),
  };
}

export async function getPublicSnapshot({ archiveId } = {}) {
  const [streamers, state] = await Promise.all([loadStreamers(), loadState()]);
  const broadcastId = archiveId || state.liveBroadcastId;
  const broadcast = broadcastId ? await readJson(`broadcasts/${broadcastId}.json`, null) : null;
  if (archiveId && (!broadcast || broadcast.status !== "ended")) fail("アーカイブが見つかりません。", 404);

  const currentStreamerId = archiveId ? broadcast.streamerId : state.currentStreamerId;
  const streamer = streamers.find((item) => item.id === currentStreamerId) || streamers[0];
  const bundle = await loadBroadcastBundle(broadcast?.id);
  const streamerById = Object.fromEntries(streamers.map((item) => [item.id, item]));
  const posts = bundle.posts.map((post) => {
    const poster = streamerById[post.streamerId] || streamer;
    return {
      ...post,
      streamerName: post.streamerName || poster.name,
      avatarUrl: post.avatarUrl || poster.avatarUrl,
      color: post.color || poster.color,
    };
  });

  return {
    configured: true,
    live: Boolean(!archiveId && state.liveBroadcastId && broadcast?.status === "live"),
    archive: Boolean(archiveId),
    streamer: streamerView(state, streamer, archiveId ? broadcast : null),
    streamers: streamers.map(publicStreamer),
    broadcast: broadcast
      ? {
          id: broadcast.id,
          title: broadcast.title,
          streamerId: broadcast.streamerId,
          startedAt: broadcast.startedAt,
          endedAt: broadcast.endedAt || null,
          status: broadcast.status,
          description: broadcast.description || "",
        }
      : null,
    description: archiveId ? (broadcast?.description || "") : (broadcast?.description || state.lastDescription || ""),
    fixedSpeech: archiveId ? (broadcast?.fixedSpeech || "") : (state.fixedSpeech || ""),
    expressionId: archiveId ? (broadcast?.expressionId || "") : (activeExpression(state, streamer)?.id || ""),
    typography: normalizeTypography(state.typography),
    ...backgroundFields(state),
    posts,
    comments: bundle.comments,
    reaction: archiveId ? null : state.lastReaction,
    lastAdminPost: archiveId ? null : state.lastAdminPost,
    updatedAt: state.updatedAt,
  };
}

export async function listArchives() {
  const [streamers, broadcasts] = await Promise.all([loadStreamers(), listJson("broadcasts")]);
  const byId = Object.fromEntries(streamers.map((item) => [item.id, item]));
  return broadcasts
    .filter((item) => item.status === "ended")
    .sort((a, b) => String(b.endedAt || b.startedAt).localeCompare(String(a.endedAt || a.startedAt)))
    .map((item) => ({
      id: item.id,
      title: item.title,
      streamerId: item.streamerId,
      streamerName: byId[item.streamerId]?.name || item.streamerId,
      streamerColor: byId[item.streamerId]?.color || "#98274b",
      avatarUrl: byId[item.streamerId]?.avatarUrl,
      startedAt: item.startedAt,
      endedAt: item.endedAt,
    }));
}

export async function postComment({ nickname, text, ipHash }) {
  return withLock(async () => {
    const state = await loadState();
    if (!state.liveBroadcastId) fail("現在配信していません。");
    const cleanName = sanitizeText(nickname, NICKNAME_MAX_LENGTH);
    const cleanText = sanitizeText(text, COMMENT_MAX_LENGTH);
    if (!cleanName) fail("ニックネームを入力してください。");
    if (!cleanText) fail("コメントを入力してください。");

    const rate = (await readJson("ratelimit.json", {})) || {};
    const last = Number(rate[ipHash] || 0);
    if (Date.now() - last < COMMENT_COOLDOWN_MS) fail("コメントの送信が早すぎます。少し待ってください。", 429);
    rate[ipHash] = Date.now();
    await writeJson("ratelimit.json", rate);

    const comment = {
      id: crypto.randomUUID(),
      nickname: cleanName,
      text: cleanText,
      createdAt: new Date().toISOString(),
      deleted: false,
    };
    await writeJson(`comments/${state.liveBroadcastId}/${comment.id}.json`, comment);
    await saveState(state);
    return comment;
  });
}

export async function adminSnapshot() {
  const [snapshot, archives, state] = await Promise.all([
    getPublicSnapshot(),
    listArchives(),
    loadState(),
  ]);
  const comments = snapshot.broadcast
    ? sortByTime(await listJson(`comments/${snapshot.broadcast.id}`))
    : [];
  const posts = snapshot.broadcast
    ? sortByTime(await listJson(`posts/${snapshot.broadcast.id}`))
    : [];
  return {
    ...snapshot,
    posts,
    comments,
    archives,
    currentStreamerId: state.currentStreamerId,
    backgrounds: {
      landscape: state.landscapeBackgrounds,
      portrait: state.portraitBackgrounds,
    },
    selectedLandscapeId: state.selectedLandscapeId,
    selectedPortraitId: state.selectedPortraitId,
    autoRotate: state.autoRotate,
    autoRotateMinutes: state.autoRotateMinutes,
    expressions: Object.fromEntries(snapshot.streamers.map((streamer) => [
      streamer.id,
      expressionGallery(state, streamer),
    ])),
    selectedExpressionIds: state.selectedExpressionIds,
    fixedSpeech: state.fixedSpeech || "",
    typography: normalizeTypography(state.typography),
  };
}

export async function runAdminAction(action, payload = {}) {
  return withLock(async () => {
    const streamers = await loadStreamers();
    const state = await loadState();

    if (action === "selectStreamer") {
      if (!STREAMER_IDS.includes(payload.streamerId)) fail("配信者を選んでください。");
      state.currentStreamerId = payload.streamerId;
      const streamer = streamers.find((item) => item.id === payload.streamerId);
      if (streamer) await rememberLiveLook(state, streamer);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "updateStreamer") {
      const streamer = streamers.find((item) => item.id === payload.streamerId);
      if (!streamer) fail("配信者が見つかりません。");
      if (payload.color) streamer.color = sanitizeColor(payload.color, streamer.color);
      if (payload.avatarUrl) streamer.avatarUrl = String(payload.avatarUrl);
      if (payload.characterUrl) streamer.characterUrl = String(payload.characterUrl);
      if (payload.frameUrl) streamer.frameUrl = String(payload.frameUrl);
      await writeJson("streamers.json", streamers);
      if (streamer.id === state.currentStreamerId) await rememberLiveLook(state, streamer);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "startBroadcast") {
      if (state.liveBroadcastId) fail("すでに配信中です。先に終了してください。");
      const streamerId = STREAMER_IDS.includes(payload.streamerId) ? payload.streamerId : state.currentStreamerId;
      const title = sanitizeText(payload.title, TITLE_MAX_LENGTH);
      if (!title) fail("企画名を入力してください。");
      const broadcast = {
        id: crypto.randomUUID(),
        streamerId,
        title,
        description: state.lastDescription || "",
        startedAt: new Date().toISOString(),
        endedAt: null,
        status: "live",
      };
      await writeJson(`broadcasts/${broadcast.id}.json`, broadcast);
      state.currentStreamerId = streamerId;
      state.liveBroadcastId = broadcast.id;
      state.lastAdminPost = null;
      const starter = streamers.find((item) => item.id === streamerId) || streamers[0];
      const expression = activeExpression(state, starter);
      broadcast.fixedSpeech = state.fixedSpeech || "";
      broadcast.expressionId = expression?.id || "";
      broadcast.characterUrl = expression?.url || starter.characterUrl;
      await writeJson(`broadcasts/${broadcast.id}.json`, broadcast);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "updateDescription") {
      const description = sanitizeText(payload.description, DESCRIPTION_MAX_LENGTH);
      state.lastDescription = description;
      if (state.liveBroadcastId) {
        const broadcast = await readJson(`broadcasts/${state.liveBroadcastId}.json`, null);
        if (broadcast) {
          broadcast.description = description;
          await writeJson(`broadcasts/${broadcast.id}.json`, broadcast);
        }
      }
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "selectBackground") {
      const orientation = parseOrientation(payload.orientation);
      const id = String(payload.id || "");
      const gallery = galleryFor(state, orientation);
      if (!gallery.some((item) => item.id === id)) fail("背景画像が見つかりません。");
      if (orientation === "portrait") state.selectedPortraitId = id;
      else state.selectedLandscapeId = id;
      state.rotateStartedAt = new Date().toISOString();
      state.backgroundUrl = activeBackground(state, "landscape").url;
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "addBackground") {
      const orientation = parseOrientation(payload.orientation);
      const url = String(payload.url || "").trim();
      if (!isUploadedBackgroundUrl(url)) fail("背景画像を選んでください。");
      const item = {
        id: crypto.randomUUID(),
        label: "追加した背景",
        url,
        builtin: false,
      };
      if (orientation === "portrait") {
        state.portraitBackgrounds = [...state.portraitBackgrounds, item];
        state.selectedPortraitId = item.id;
      } else {
        state.landscapeBackgrounds = [...state.landscapeBackgrounds, item];
        state.selectedLandscapeId = item.id;
      }
      state.rotateStartedAt = new Date().toISOString();
      state.backgroundUrl = activeBackground(state, "landscape").url;
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "deleteBackground") {
      const orientation = parseOrientation(payload.orientation);
      const id = String(payload.id || "");
      const gallery = galleryFor(state, orientation);
      const target = gallery.find((item) => item.id === id);
      if (!target) fail("背景画像が見つかりません。", 404);
      if (target.builtin) fail("最初から入っている背景は削除できません。");
      const nextGallery = gallery.filter((item) => item.id !== id);
      if (orientation === "portrait") {
        state.portraitBackgrounds = nextGallery;
        if (state.selectedPortraitId === id) state.selectedPortraitId = nextGallery[0]?.id || "portrait-1";
      } else {
        state.landscapeBackgrounds = nextGallery;
        if (state.selectedLandscapeId === id) state.selectedLandscapeId = nextGallery[0]?.id || "landscape-stage";
      }
      state.rotateStartedAt = new Date().toISOString();
      state.backgroundUrl = activeBackground(state, "landscape").url;
      await saveState(state);
      await removeMedia(target.url);
      return adminSnapshot();
    }

    if (action === "selectExpression") {
      const streamerId = STREAMER_IDS.includes(payload.streamerId) ? payload.streamerId : state.currentStreamerId;
      const streamer = streamers.find((item) => item.id === streamerId);
      if (!streamer) fail("配信者が見つかりません。");
      const id = String(payload.id || "");
      const gallery = expressionGallery(state, streamer);
      if (!gallery.some((item) => item.id === id)) fail("表情画像が見つかりません。");
      state.selectedExpressionIds[streamerId] = id;
      if (streamerId === state.currentStreamerId) await rememberLiveLook(state, streamer);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "addExpression") {
      const streamerId = STREAMER_IDS.includes(payload.streamerId) ? payload.streamerId : state.currentStreamerId;
      const streamer = streamers.find((item) => item.id === streamerId);
      if (!streamer) fail("配信者が見つかりません。");
      const url = String(payload.url || "").trim();
      if (!isUploadedBackgroundUrl(url)) fail("表情画像を選んでください。");
      const item = {
        id: crypto.randomUUID(),
        label: sanitizeText(payload.label, 16) || "追加した表情",
        url,
        builtin: false,
      };
      state.expressions[streamerId] = [...(state.expressions[streamerId] || []), item];
      state.selectedExpressionIds[streamerId] = item.id;
      if (streamerId === state.currentStreamerId) await rememberLiveLook(state, streamer);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "deleteExpression") {
      const streamerId = STREAMER_IDS.includes(payload.streamerId) ? payload.streamerId : state.currentStreamerId;
      const streamer = streamers.find((item) => item.id === streamerId);
      if (!streamer) fail("配信者が見つかりません。");
      const id = String(payload.id || "");
      const gallery = expressionGallery(state, streamer);
      const target = gallery.find((item) => item.id === id);
      if (!target) fail("表情画像が見つかりません。", 404);
      if (target.builtin) fail("最初から入っている表情は削除できません。");
      state.expressions[streamerId] = (state.expressions[streamerId] || []).filter((item) => item.id !== id);
      if (state.selectedExpressionIds[streamerId] === id) {
        state.selectedExpressionIds[streamerId] = defaultExpressionId(streamerId);
      }
      if (streamerId === state.currentStreamerId) await rememberLiveLook(state, streamer);
      await saveState(state);
      await removeMedia(target.url);
      return adminSnapshot();
    }

    if (action === "updateTypography") {
      const current = normalizeTypography(state.typography);
      const area = String(payload.area || "");
      if (!current[area]) fail("文字の場所を選んでください。");
      current[area] = {
        font: payload.font == null ? current[area].font : payload.font,
        size: payload.size === undefined ? current[area].size : payload.size,
      };
      state.typography = normalizeTypography(current);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "resetTypography") {
      state.typography = normalizeTypography(null);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "updateFixedSpeech") {
      state.fixedSpeech = sanitizeText(payload.text, FIXED_SPEECH_MAX_LENGTH);
      const streamer = streamers.find((item) => item.id === state.currentStreamerId) || streamers[0];
      await rememberLiveLook(state, streamer);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "updateAutoRotate") {
      state.autoRotate = Boolean(payload.enabled);
      state.autoRotateMinutes = clampRotateMinutes(payload.minutes);
      state.rotateStartedAt = new Date().toISOString();
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "endBroadcast") {
      if (!state.liveBroadcastId) fail("配信していません。");
      const broadcast = await readJson(`broadcasts/${state.liveBroadcastId}.json`, null);
      if (broadcast) {
        const streamer = streamers.find((item) => item.id === broadcast.streamerId) || streamers[0];
        const expression = activeExpression(state, streamer);
        broadcast.status = "ended";
        broadcast.endedAt = new Date().toISOString();
        broadcast.fixedSpeech = state.fixedSpeech || "";
        broadcast.expressionId = expression?.id || "";
        broadcast.characterUrl = expression?.url || streamer.characterUrl;
        await writeJson(`broadcasts/${broadcast.id}.json`, broadcast);
      }
      state.liveBroadcastId = null;
      state.lastAdminPost = null;
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "post") {
      if (!state.liveBroadcastId) fail("配信を開始してから投稿してください。");
      const text = sanitizeText(payload.text, POST_MAX_LENGTH);
      const imageUrl = payload.imageUrl ? String(payload.imageUrl) : "";
      if (!text && !imageUrl) fail("文章か画像を入れてください。");
      const poster = streamers.find((item) => item.id === state.currentStreamerId) || streamers[0];
      const post = {
        id: crypto.randomUUID(),
        streamerId: poster.id,
        streamerName: poster.name,
        avatarUrl: poster.avatarUrl,
        color: poster.color,
        text,
        imageUrl,
        createdAt: new Date().toISOString(),
        deleted: false,
      };
      await writeJson(`posts/${state.liveBroadcastId}/${post.id}.json`, post);
      state.lastAdminPost = { id: post.id, text: text || "画像を送りました", at: post.createdAt };
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "deletePost") {
      if (!state.liveBroadcastId) fail("配信中のみ削除できます。");
      const post = await readJson(`posts/${state.liveBroadcastId}/${payload.id}.json`, null);
      if (!post) fail("投稿が見つかりません。", 404);
      post.deleted = true;
      await writeJson(`posts/${state.liveBroadcastId}/${post.id}.json`, post);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "deleteComment") {
      const broadcastId = payload.broadcastId || state.liveBroadcastId;
      if (!broadcastId) fail("対象の配信がありません。");
      const comment = await readJson(`comments/${broadcastId}/${payload.id}.json`, null);
      if (!comment) fail("コメントが見つかりません。", 404);
      comment.deleted = true;
      await writeJson(`comments/${broadcastId}/${comment.id}.json`, comment);
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "react") {
      if (!REACTIONS.some((item) => item.id === payload.reaction)) fail("リアクションを選んでください。");
      state.lastReaction = {
        id: crypto.randomUUID(),
        type: payload.reaction,
        at: new Date().toISOString(),
      };
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "deleteArchive") {
      const broadcast = await readJson(`broadcasts/${payload.id}.json`, null);
      if (!broadcast || broadcast.status !== "ended") fail("アーカイブが見つかりません。", 404);
      await removePath(`posts/${broadcast.id}`);
      await removePath(`comments/${broadcast.id}`);
      await removePath(`broadcasts/${broadcast.id}.json`);
      await saveState(state);
      return adminSnapshot();
    }

    fail("不明な操作です。");
  });
}

export async function saveUploadedMedia(fileInfo) {
  return saveMedia(fileInfo.filename, fileInfo.buffer, fileInfo.contentType);
}
