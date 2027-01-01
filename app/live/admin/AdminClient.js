"use client";

import { useEffect, useState } from "react";
import styles from "../live.module.css";

async function adminFetch(options) {
  const response = await fetch("/api/bs-live/admin", { cache: "no-store", ...options });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(json.error || "操作に失敗しました。");
    error.status = response.status;
    throw error;
  }
  return json;
}

export default function AdminClient() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [postText, setPostText] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const snapshot = await adminFetch();
    setData(snapshot);
    setAuthed(true);
    setError("");
  }

  useEffect(() => {
    refresh().catch((err) => {
      if (err.status !== 401) setError(err.message);
    });
  }, []);

  async function login(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/bs-live/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "ログインに失敗しました。");
      setPassword("");
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function act(payload) {
    setBusy(true);
    try {
      const snapshot = await adminFetch({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setData(snapshot);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(file, kind) {
    const form = new FormData();
    form.set("file", file);
    form.set("kind", kind);
    const json = await adminFetch({ method: "POST", body: form });
    return json.url;
  }

  async function sendPost(event) {
    event.preventDefault();
    const file = event.target.image.files?.[0];
    setBusy(true);
    try {
      let imageUrl = "";
      if (file) imageUrl = await upload(file, "post");
      await act({ action: "post", text: postText, imageUrl });
      setPostText("");
      event.target.image.value = "";
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function changeImage(streamerId, kind, file) {
    if (!file) return;
    setBusy(true);
    try {
      const url = await upload(file, kind);
      await act({
        action: "updateStreamer",
        streamerId,
        [kind === "avatar" ? "avatarUrl" : "characterUrl"]: url,
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (!authed) {
    return (
      <main className={styles.page}>
        <form className={styles.loginCard} onSubmit={login}>
          <p className={styles.kicker}>BS LIVE ADMIN</p>
          <h1>管理ログイン</h1>
          <p className={styles.subMeta}>配信用の管理パスワードを入力してください。</p>
          {error ? <p className={styles.error}>{error}</p> : null}
          <div className={styles.adminForm}>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="管理パスワード" autoComplete="current-password" />
            <button className={styles.primaryBtn} type="submit" disabled={busy}>ログイン</button>
          </div>
        </form>
      </main>
    );
  }

  const streamer = data?.streamer;
  const color = streamer?.color || "#98274b";

  return (
    <main className={styles.page} style={{ "--live-color": color }}>
      <div className={styles.shell}>
        <div className={styles.topBar}>
          <div>
            <p className={styles.kicker}>BS LIVE ADMIN</p>
            <h1 style={{ whiteSpace: "nowrap" }}>配信コントロール</h1>
            <p className={styles.subMeta}>{data?.live ? `LIVE ／ ${data.broadcast?.title}` : "OFF AIR"}</p>
          </div>
          <div className={styles.topLinks}>
            <a href="/live">視聴ページ</a>
            <button type="button" className={styles.ghostBtn} onClick={async () => { await fetch("/api/bs-live/admin/logout", { method: "POST" }); setAuthed(false); }}>ログアウト</button>
          </div>
        </div>
        {error ? <p className={styles.error}>{error}</p> : null}

        <div className={styles.adminGrid}>
          <section className={styles.adminCard}>
            <h2>いまの配信者</h2>
            <div className={styles.streamerPick}>
              {(data?.streamers || []).map((item) => (
                <button key={item.id} type="button" aria-pressed={item.id === data.currentStreamerId} onClick={() => act({ action: "selectStreamer", streamerId: item.id })}>
                  <img src={item.avatarUrl} alt="" />
                  {item.name}
                </button>
              ))}
            </div>
          </section>

          <section className={styles.adminCard}>
            <h2>配信の開始・終了</h2>
            <div className={styles.adminForm}>
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={40} placeholder="企画名" />
              <div className={styles.row}>
                <button className={styles.primaryBtn} type="button" disabled={busy || data?.live} onClick={() => act({ action: "startBroadcast", streamerId: data.currentStreamerId, title })}>配信開始</button>
                <button className={styles.dangerBtn} type="button" disabled={busy || !data?.live} onClick={() => act({ action: "endBroadcast" })}>配信終了</button>
              </div>
            </div>
          </section>

          <section className={styles.adminCard}>
            <h2>メインフィードへ投稿</h2>
            <form className={styles.adminForm} onSubmit={sendPost}>
              <textarea value={postText} onChange={(event) => setPostText(event.target.value)} maxLength={400} rows={3} placeholder="スマホから文章を送れます" />
              <label className={styles.filePick}>
                画像を選ぶ（カメラロール）
                <input name="image" type="file" accept="image/*" />
              </label>
              <button className={styles.primaryBtn} type="submit" disabled={busy || !data?.live}>投稿する</button>
            </form>
          </section>

          <section className={styles.adminCard}>
            <h2>マスコットのリアクション</h2>
            <div className={styles.row}>
              <button className={styles.ghostBtn} type="button" onClick={() => act({ action: "react", reaction: "wave" })}>手を振る</button>
              <button className={styles.ghostBtn} type="button" onClick={() => act({ action: "react", reaction: "jump" })}>ジャンプ</button>
              <button className={styles.ghostBtn} type="button" onClick={() => act({ action: "react", reaction: "happy" })}>喜ぶ</button>
            </div>
          </section>

          <section className={styles.adminCard}>
            <h2>配信者の見た目</h2>
            {(data?.streamers || []).map((item) => (
              <div key={item.id} className={styles.adminForm} style={{ marginBottom: 14 }}>
                <strong>{item.name}</strong>
                <label>テーマカラー
                  <input type="color" defaultValue={item.color} onBlur={(event) => act({ action: "updateStreamer", streamerId: item.id, color: event.target.value })} />
                </label>
                <label className={styles.filePick}>アイコン画像を選ぶ
                  <input type="file" accept="image/*" onChange={(event) => changeImage(item.id, "avatar", event.target.files?.[0])} />
                </label>
                <label className={styles.filePick}>キャラクター画像を選ぶ
                  <input type="file" accept="image/*" onChange={(event) => changeImage(item.id, "character", event.target.files?.[0])} />
                </label>
              </div>
            ))}
          </section>

          <section className={styles.adminCard}>
            <h2>投稿とコメントの削除</h2>
            {(data?.posts || []).filter((item) => !item.deleted).map((post) => (
              <div className={styles.modItem} key={post.id}>
                <span>投稿: {post.text || "画像"}</span>
                <button type="button" className={styles.ghostBtn} onClick={() => act({ action: "deletePost", id: post.id })}>削除</button>
              </div>
            ))}
            {(data?.comments || []).filter((item) => !item.deleted).map((comment) => (
              <div className={styles.modItem} key={comment.id}>
                <span>{comment.nickname}: {comment.text}</span>
                <button type="button" className={styles.ghostBtn} onClick={() => act({ action: "deleteComment", id: comment.id })}>削除</button>
              </div>
            ))}
          </section>

          <section className={styles.adminCard}>
            <h2>アーカイブ削除</h2>
            {(data?.archives || []).map((item) => (
              <div className={styles.modItem} key={item.id}>
                <span>{item.title} ／ {item.streamerName}</span>
                <button type="button" className={styles.ghostBtn} onClick={() => act({ action: "deleteArchive", id: item.id })}>削除</button>
              </div>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
