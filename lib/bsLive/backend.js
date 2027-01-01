import { createClient } from "@supabase/supabase-js";
import fs from "node:fs/promises";
import path from "node:path";

const DATA_BUCKET = "bs-live-private";
const MEDIA_BUCKET = "bs-live";
const LOCAL_ROOT = path.join(process.cwd(), ".data", "bs-live");

let supabaseClient = null;
let bucketsReady = null;

function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
}

function freshFetch(input, init = {}) {
  return fetch(input, { ...init, cache: "no-store" });
}

function cacheNonce() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function getStoreMode() {
  if (process.env.BS_LIVE_STORE === "local") return "local";
  if (process.env.BS_LIVE_STORE === "supabase") return "supabase";
  if (supabaseEnv()) return "supabase";
  if (process.env.VERCEL) return "unconfigured";
  return "local";
}

function getSupabase() {
  if (supabaseClient) return supabaseClient;
  const env = supabaseEnv();
  if (!env) {
    const error = new Error("Supabaseの環境変数が未設定です。");
    error.status = 503;
    throw error;
  }
  supabaseClient = createClient(env.url, env.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: freshFetch },
  });
  return supabaseClient;
}

async function ensureBuckets(supabase) {
  if (!bucketsReady) {
    bucketsReady = (async () => {
      const { data: buckets } = await supabase.storage.listBuckets();
      const names = new Set((buckets || []).map((bucket) => bucket.name));
      if (!names.has(DATA_BUCKET)) {
        await supabase.storage.createBucket(DATA_BUCKET, { public: false, fileSizeLimit: 5_000_000 });
      }
      if (!names.has(MEDIA_BUCKET)) {
        await supabase.storage.createBucket(MEDIA_BUCKET, { public: true, fileSizeLimit: 8_000_000 });
      }
    })().catch((error) => {
      bucketsReady = null;
      throw error;
    });
  }
  await bucketsReady;
}

async function localPath(rel) {
  const full = path.join(LOCAL_ROOT, rel);
  await fs.mkdir(path.dirname(full), { recursive: true });
  return full;
}

export async function readJson(rel, fallback = null) {
  const mode = getStoreMode();
  if (mode === "unconfigured") {
    const error = new Error("BS LIVEの保存先が未設定です。");
    error.status = 503;
    throw error;
  }
  if (mode === "local") {
    try {
      const raw = await fs.readFile(await localPath(rel), "utf8");
      return JSON.parse(raw);
    } catch (error) {
      if (error.code === "ENOENT") return fallback;
      throw error;
    }
  }

  const supabase = getSupabase();
  await ensureBuckets(supabase);
  // cacheNonce bypasses the storage CDN, which can keep serving the previous JSON after an upsert.
  const { data, error } = await supabase.storage.from(DATA_BUCKET).download(
    rel,
    { cacheNonce: cacheNonce() },
    { cache: "no-store" },
  );
  if (error) {
    if (/not found|No such file|404/i.test(error.message || "")) return fallback;
    throw error;
  }
  return JSON.parse(await data.text());
}

export async function writeJson(rel, value) {
  const mode = getStoreMode();
  const body = JSON.stringify(value);
  if (mode === "local") {
    await fs.writeFile(await localPath(rel), body);
    return;
  }
  if (mode !== "supabase") {
    const error = new Error("BS LIVEの保存先が未設定です。");
    error.status = 503;
    throw error;
  }
  const supabase = getSupabase();
  await ensureBuckets(supabase);
  const { error } = await supabase.storage.from(DATA_BUCKET).upload(rel, body, {
    upsert: true,
    contentType: "application/json",
    cacheControl: "0",
  });
  if (error) throw error;
}

export async function listJson(prefix) {
  const mode = getStoreMode();
  if (mode === "local") {
    const dir = path.join(LOCAL_ROOT, prefix);
    try {
      const names = await fs.readdir(dir);
      const rows = [];
      for (const name of names) {
        if (!name.endsWith(".json")) continue;
        rows.push(JSON.parse(await fs.readFile(path.join(dir, name), "utf8")));
      }
      return rows;
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  }
  if (mode !== "supabase") return [];
  const supabase = getSupabase();
  await ensureBuckets(supabase);
  const { data, error } = await supabase.storage.from(DATA_BUCKET).list(prefix, { limit: 1000 }, { cache: "no-store" });
  if (error) throw error;
  const names = (data || []).map((item) => item.name).filter((name) => name?.endsWith(".json"));
  const rows = await Promise.all(names.map((name) => readJson(`${prefix}/${name}`.replace(/\/+/g, "/"))));
  return rows.filter(Boolean);
}

export async function removePath(rel) {
  const mode = getStoreMode();
  if (mode === "local") {
    await fs.rm(path.join(LOCAL_ROOT, rel), { recursive: true, force: true });
    return;
  }
  if (mode !== "supabase") return;
  const supabase = getSupabase();
  const { data } = await supabase.storage.from(DATA_BUCKET).list(rel, { limit: 1000 });
  if (data?.length) {
    const files = data.filter((item) => item.name).map((item) => `${rel}/${item.name}`);
    if (files.length) await supabase.storage.from(DATA_BUCKET).remove(files);
  }
  await supabase.storage.from(DATA_BUCKET).remove([rel]);
}

export async function saveMedia(filename, buffer, contentType) {
  const mode = getStoreMode();
  const rel = `media/${filename}`;
  if (mode === "local") {
    await fs.writeFile(await localPath(rel), buffer);
    return `/api/bs-live/media/${filename}`;
  }
  if (mode !== "supabase") {
    const error = new Error("BS LIVEの保存先が未設定です。");
    error.status = 503;
    throw error;
  }
  const supabase = getSupabase();
  await ensureBuckets(supabase);
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(rel, buffer, {
    upsert: false,
    contentType,
    cacheControl: "3600",
  });
  if (error) throw error;
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(rel);
  return data.publicUrl;
}

export async function removeMedia(url) {
  const value = String(url || "");
  const local = value.match(/^\/api\/bs-live\/media\/([a-zA-Z0-9._-]+)$/);
  const remote = value.match(/\/media\/([a-zA-Z0-9._-]+)(?:\?|$)/);
  const filename = local?.[1] || remote?.[1] || "";
  if (!filename) return;

  const mode = getStoreMode();
  if (mode === "local") {
    await fs.rm(path.join(LOCAL_ROOT, "media", filename), { force: true });
    return;
  }
  if (mode !== "supabase") return;
  const supabase = getSupabase();
  await supabase.storage.from(MEDIA_BUCKET).remove([`media/${filename}`]);
}

export async function readLocalMedia(filename) {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null;
  try {
    return await fs.readFile(path.join(LOCAL_ROOT, "media", filename));
  } catch {
    return null;
  }
}
