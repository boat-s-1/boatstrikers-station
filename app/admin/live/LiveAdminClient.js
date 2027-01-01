"use client";

import { useEffect, useRef, useState } from "react";
import { FONT_OPTIONS, SIZE_STEPS, TYPE_AREAS, fontStack, normalizeTypography } from "../../../lib/bsLive/typography";
import styles from "./liveAdmin.module.css";

async function adminFetch(options = {}) {
  const url = options.method && options.method !== "GET" ? "/api/bs-live/admin" : `/api/bs-live/admin?ts=${Date.now()}`;
  const response = await fetch(url, { cache: "no-store", ...options });
  const json = await response.json().catch(() => ({}));
  if (response.status === 401) {
    window.location.href = "/admin-login";
    throw new Error("ログインしてください。");
  }
  if (!response.ok) {
    const error = new Error(json.error || "操作に失敗しました。");
    error.status = response.status;
    throw error;
  }
  return json;
}

function BackgroundGallery({ title, orientation, items, selectedId, activeId, busy, onSelect, onDelete, onUpload }) {
  return (
    <div className={styles.galleryBlock}>
      <h3>{title}</h3>
      <div className={`${styles.bgGallery} ${orientation === "portrait" ? styles.bgGalleryPortrait : ""}`}>
        {items.map((item) => {
          const selected = item.id === selectedId;
          const active = item.id === activeId;
          return (
            <div key={item.id} className={`${styles.bgCard} ${selected || active ? styles.bgCardOn : ""}`}>
              <button type="button" className={styles.bgPick} disabled={busy} aria-pressed={selected} onClick={() => onSelect(item.id)}>
                <img src={item.url} alt={item.label || title} />
                <span>{item.label || "背景"}{active ? " ・表示中" : ""}</span>
              </button>
              {item.builtin ? null : (
                <button type="button" className={styles.bgDelete} disabled={busy} onClick={() => onDelete(item.id)}>削除</button>
              )}
            </div>
          );
        })}
      </div>
      <label className={styles.filePick}>
        {title}に背景を追加
        <input type="file" accept="image/*" disabled={busy} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onUpload(file);
        }} />
      </label>
    </div>
  );
}

export default function LiveAdminClient() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [postText, setPostText] = useState("");
  const [description, setDescription] = useState("");
  const descriptionDirty = useRef(false);
  const [busy, setBusy] = useState(false);
  const [rotateMinutes, setRotateMinutes] = useState(5);
  const rotateDirty = useRef(false);
  const [fixedSpeech, setFixedSpeech] = useState("");
  const speechDirty = useRef(false);
  const writeGen = useRef(0);
  const readSeq = useRef(0);
  const [sizeDraft, setSizeDraft] = useState({});

  function applySnapshot(snapshot) {
    setData(snapshot);
    setError("");
    if (!descriptionDirty.current) setDescription(snapshot.description || "");
    if (!rotateDirty.current) setRotateMinutes(snapshot.autoRotateMinutes || 5);
    if (!speechDirty.current) setFixedSpeech(snapshot.fixedSpeech || "");
  }

  async function refresh() {
    const gen = writeGen.current;
    const seq = ++readSeq.current;
    const snapshot = await adminFetch();
    if (gen !== writeGen.current || seq !== readSeq.current) return;
    applySnapshot(snapshot);
  }

  useEffect(() => {
    let alive = true;
    let timer = 0;
    async function tick() {
      try {
        if (!alive) return;
        await refresh();
      } catch (err) {
        if (alive && err.message !== "ログインしてください。") setError(err.message);
      } finally {
        if (alive) timer = window.setTimeout(tick, 1000);
      }
    }
    tick();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  async function act(payload) {
    setBusy(true);
    writeGen.current += 1;
    const gen = writeGen.current;
    try {
      const snapshot = await adminFetch({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (gen !== writeGen.current) return;
      readSeq.current += 1;
      applySnapshot(snapshot);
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
        [kind === "avatar" ? "avatarUrl" : kind === "frame" ? "frameUrl" : "characterUrl"]: url,
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.hero}>
          <div>
            <span className={styles.kicker}>BOATSTRIKERS CMS</span>
            <h1>BS LIVE 管理</h1>
            <p>{data?.live ? `LIVE ／ ${data.broadcast?.title}` : "OFF AIR"} ／ 既存の管理ログインで操作します。</p>
          </div>
          <div className={styles.links}>
            <a href="/admin">管理画面一覧</a>
            <a href="/live" target="_blank" rel="noreferrer">視聴ページ</a>
          </div>
        </header>

        {error ? <p className={`${styles.notice} ${styles.error}`}>{error}</p> : null}

        <section className={styles.card}>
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

        <section className={styles.card}>
          <h2>配信の開始・終了</h2>
          <div className={styles.form}>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={40} placeholder="企画名" />
            <div className={styles.row}>
              <button className={styles.primaryBtn} type="button" disabled={busy || data?.live} onClick={() => act({ action: "startBroadcast", streamerId: data.currentStreamerId, title })}>配信開始</button>
              <button className={styles.dangerBtn} type="button" disabled={busy || !data?.live} onClick={() => act({ action: "endBroadcast" })}>配信終了</button>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <h2>概要欄</h2>
          <div className={styles.form}>
            <textarea
              value={description}
              onChange={(event) => { setDescription(event.target.value); descriptionDirty.current = true; }}
              maxLength={1200}
              rows={6}
              placeholder="配信の説明。URLは視聴ページでリンクになります。"
            />
            <button className={styles.primaryBtn} type="button" disabled={busy} onClick={async () => { await act({ action: "updateDescription", description }); descriptionDirty.current = false; }}>概要を保存</button>
          </div>
        </section>

        <section className={styles.card}>
          <h2>メインフィードの背景</h2>
          <p className={styles.help}>パソコンでは横長、スマホでは縦長の背景が出ます。タップで切り替え、視聴ページへすぐ反映されます。</p>
          <BackgroundGallery
            title="PC用"
            orientation="landscape"
            items={data?.backgrounds?.landscape || []}
            selectedId={data?.selectedLandscapeId}
            activeId={data?.activeLandscapeId}
            busy={busy}
            onSelect={(id) => act({ action: "selectBackground", orientation: "landscape", id })}
            onDelete={(id) => act({ action: "deleteBackground", orientation: "landscape", id })}
            onUpload={async (file) => {
              setBusy(true);
              try {
                const url = await upload(file, "backgroundLandscape");
                await act({ action: "addBackground", orientation: "landscape", url });
              } catch (err) {
                setError(err.message);
                setBusy(false);
              }
            }}
          />
          <BackgroundGallery
            title="スマホ用"
            orientation="portrait"
            items={data?.backgrounds?.portrait || []}
            selectedId={data?.selectedPortraitId}
            activeId={data?.activePortraitId}
            busy={busy}
            onSelect={(id) => act({ action: "selectBackground", orientation: "portrait", id })}
            onDelete={(id) => act({ action: "deleteBackground", orientation: "portrait", id })}
            onUpload={async (file) => {
              setBusy(true);
              try {
                const url = await upload(file, "backgroundPortrait");
                await act({ action: "addBackground", orientation: "portrait", url });
              } catch (err) {
                setError(err.message);
                setBusy(false);
              }
            }}
          />
          <div className={styles.form}>
            <label className={styles.checkRow}>
              <input
                type="checkbox"
                checked={Boolean(data?.autoRotate)}
                disabled={busy}
                onChange={(event) => act({ action: "updateAutoRotate", enabled: event.target.checked, minutes: rotateMinutes })}
              />
              自動で切り替える
            </label>
            <label>何分ごとに切り替える
              <input
                type="number"
                min={1}
                max={60}
                value={rotateMinutes}
                onChange={(event) => {
                  rotateDirty.current = true;
                  setRotateMinutes(event.target.value);
                }}
              />
            </label>
            <button
              className={styles.ghostBtn}
              type="button"
              disabled={busy}
              onClick={async () => {
                await act({ action: "updateAutoRotate", enabled: Boolean(data?.autoRotate), minutes: rotateMinutes });
                rotateDirty.current = false;
              }}
            >
              間隔を保存
            </button>
            <p className={styles.help}>初期状態はオフです。オンにすると、選んだギャラリーを順番に切り替えます。</p>
          </div>
        </section>

        <section className={styles.card}>
          <h2>メインフィードへ投稿</h2>
          <form className={styles.form} onSubmit={sendPost}>
            <textarea value={postText} onChange={(event) => setPostText(event.target.value)} maxLength={400} rows={3} placeholder="スマホから文章を送れます" />
            <label className={styles.filePick}>
              画像を選ぶ（カメラロール）
              <input name="image" type="file" accept="image/*" />
            </label>
            <button className={styles.primaryBtn} type="submit" disabled={busy || !data?.live}>投稿する</button>
          </form>
        </section>

        <section className={styles.card}>
          <h2>キャラクターの表情</h2>
          <p className={styles.help}>いまの配信者の表情をタップすると、視聴ページのキャラクターがすぐに切り替わります。</p>
          <div className={styles.exprGallery}>
            {(data?.expressions?.[data?.currentStreamerId] || []).map((item) => {
              const selected = item.id === data?.selectedExpressionIds?.[data?.currentStreamerId];
              return (
                <div key={item.id} className={`${styles.exprCard} ${selected ? styles.bgCardOn : ""}`}>
                  <button
                    type="button"
                    className={styles.exprPick}
                    disabled={busy}
                    aria-pressed={selected}
                    onClick={() => act({ action: "selectExpression", streamerId: data.currentStreamerId, id: item.id })}
                  >
                    <img src={item.url} alt={item.label || "表情"} />
                    <span>{item.label || "表情"}</span>
                  </button>
                  {item.builtin ? null : (
                    <button type="button" className={styles.bgDelete} disabled={busy} onClick={() => act({ action: "deleteExpression", streamerId: data.currentStreamerId, id: item.id })}>削除</button>
                  )}
                </div>
              );
            })}
          </div>
          <label className={styles.filePick}>
            この配信者の表情を追加
            <input type="file" accept="image/*" disabled={busy} onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setBusy(true);
              try {
                const url = await upload(file, "expression");
                await act({ action: "addExpression", streamerId: data.currentStreamerId, url });
              } catch (err) {
                setError(err.message);
                setBusy(false);
              }
            }} />
          </label>
        </section>

        <section className={styles.card}>
          <h2>フォント・文字サイズ</h2>
          <p className={styles.help}>メイン投稿、コメント欄、吹き出し、企画名の文字をまとめて変えられます。配信者ごとではなく、視聴ページとアーカイブ全体にすぐ反映されます。</p>
          {TYPE_AREAS.map((area) => {
            const current = normalizeTypography(data?.typography)[area.id];
            const previewSize = sizeDraft[area.id] || current.size || SIZE_STEPS[area.id].M;
            return (
              <div key={area.id} className={styles.typeBlock}>
                <strong>{area.label}</strong>
                <label>フォント
                  <select
                    value={current.font}
                    disabled={busy}
                    onChange={(event) => act({ action: "updateTypography", area: area.id, font: event.target.value, size: sizeDraft[area.id] || current.size })}
                  >
                    {FONT_OPTIONS.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}
                  </select>
                </label>
                <div className={styles.sizeRow} role="group" aria-label={`${area.label}の文字サイズ`}>
                  <button type="button" disabled={busy} aria-pressed={current.size == null} onClick={() => { setSizeDraft((prev) => ({ ...prev, [area.id]: null })); act({ action: "updateTypography", area: area.id, font: current.font, size: null }); }}>標準</button>
                  {["S", "M", "L", "XL"].map((step) => (
                    <button
                      key={step}
                      type="button"
                      disabled={busy}
                      aria-pressed={current.size === SIZE_STEPS[area.id][step]}
                      onClick={() => { setSizeDraft((prev) => ({ ...prev, [area.id]: null })); act({ action: "updateTypography", area: area.id, font: current.font, size: SIZE_STEPS[area.id][step] }); }}
                    >
                      {step} {SIZE_STEPS[area.id][step]}px
                    </button>
                  ))}
                </div>
                <label>大きさ {sizeDraft[area.id] || current.size ? `${previewSize}px` : "標準"}
                  <input
                    type="range"
                    min={area.min}
                    max={area.max}
                    value={previewSize}
                    disabled={busy}
                    onChange={(event) => setSizeDraft((prev) => ({ ...prev, [area.id]: Number(event.target.value) }))}
                    onPointerUp={(event) => act({ action: "updateTypography", area: area.id, font: current.font, size: Number(event.currentTarget.value) })}
                    onKeyUp={(event) => act({ action: "updateTypography", area: area.id, font: current.font, size: Number(event.currentTarget.value) })}
                  />
                </label>
                <p
                  className={styles.typePreview}
                  style={{
                    fontFamily: fontStack(current.font),
                    fontSize: `${previewSize}px`,
                  }}
                >
                  {area.preview}
                </p>
              </div>
            );
          })}
          <button className={styles.ghostBtn} type="button" disabled={busy} onClick={() => { setSizeDraft({}); act({ action: "resetTypography" }); }}>初期設定に戻す</button>
        </section>

        <section className={styles.card}>
          <h2>キャラクターの吹き出し</h2>
          <p className={styles.help}>固定のひとことを入れると、キャラクターの横にずっと出ます。投稿したときの吹き出しは少しだけ出て、そのあと固定の文に戻ります。</p>
          <div className={styles.form}>
            <input
              value={fixedSpeech}
              onChange={(event) => { setFixedSpeech(event.target.value); speechDirty.current = true; }}
              maxLength={40}
              placeholder="例：蒲郡11R予想中！"
            />
            <div className={styles.row}>
              <button className={styles.primaryBtn} type="button" disabled={busy} onClick={async () => { await act({ action: "updateFixedSpeech", text: fixedSpeech }); speechDirty.current = false; }}>吹き出しを保存</button>
              <button className={styles.ghostBtn} type="button" disabled={busy} onClick={async () => { setFixedSpeech(""); await act({ action: "updateFixedSpeech", text: "" }); speechDirty.current = false; }}>消す</button>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <h2>マスコットのリアクション</h2>
          <div className={styles.row}>
            <button className={styles.ghostBtn} type="button" onClick={() => act({ action: "react", reaction: "wave" })}>手を振る</button>
            <button className={styles.ghostBtn} type="button" onClick={() => act({ action: "react", reaction: "jump" })}>ジャンプ</button>
            <button className={styles.ghostBtn} type="button" onClick={() => act({ action: "react", reaction: "happy" })}>喜ぶ</button>
          </div>
        </section>

        <section className={styles.card}>
          <h2>配信者の見た目</h2>
          {(data?.streamers || []).map((item) => (
            <div key={item.id} className={styles.form} style={{ marginBottom: 16 }}>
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
              <label className={styles.filePick}>スマホフレーム画像を選ぶ
                <input type="file" accept="image/*" onChange={(event) => changeImage(item.id, "frame", event.target.files?.[0])} />
              </label>
            </div>
          ))}
        </section>

        <section className={styles.card}>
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

        <section className={styles.card}>
          <h2>アーカイブ削除</h2>
          {(data?.archives || []).map((item) => (
            <div className={styles.modItem} key={item.id}>
              <span>{item.title} ／ {item.streamerName}</span>
              <button type="button" className={styles.ghostBtn} onClick={() => act({ action: "deleteArchive", id: item.id })}>削除</button>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
