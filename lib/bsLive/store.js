import crypto from "node:crypto";
import {
  COMMENT_COOLDOWN_MS,
  COMMENT_MAX_LENGTH,
  DEFAULT_BACKGROUND_URL,
  DEFAULT_STREAMERS,
  DESCRIPTION_MAX_LENGTH,
  NICKNAME_MAX_LENGTH,
  POST_MAX_LENGTH,
  REACTIONS,
  STREAMER_IDS,
  TITLE_MAX_LENGTH,
  defaultState,
  publicStreamer,
  sanitizeColor,
  sanitizeText,
} from "./defaults";
import { listJson, readJson, removePath, saveMedia, writeJson } from "./backend";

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

async function loadState() {
  const state = await readJson("state.json", null);
  if (state) return { ...defaultState(), ...state };
  const initial = defaultState();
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
    streamer: publicStreamer(streamer),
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
    backgroundUrl: state.backgroundUrl || DEFAULT_BACKGROUND_URL,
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
  };
}

export async function runAdminAction(action, payload = {}) {
  return withLock(async () => {
    const streamers = await loadStreamers();
    const state = await loadState();

    if (action === "selectStreamer") {
      if (!STREAMER_IDS.includes(payload.streamerId)) fail("配信者を選んでください。");
      state.currentStreamerId = payload.streamerId;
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

    if (action === "updateBackground") {
      const backgroundUrl = String(payload.backgroundUrl || "").trim();
      if (!backgroundUrl) fail("背景画像を選んでください。");
      state.backgroundUrl = backgroundUrl;
      await saveState(state);
      return adminSnapshot();
    }

    if (action === "endBroadcast") {
      if (!state.liveBroadcastId) fail("配信していません。");
      const broadcast = await readJson(`broadcasts/${state.liveBroadcastId}.json`, null);
      if (broadcast) {
        broadcast.status = "ended";
        broadcast.endedAt = new Date().toISOString();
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
