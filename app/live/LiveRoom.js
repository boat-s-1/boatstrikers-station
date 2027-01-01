"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fontStack, normalizeTypography } from "../../lib/bsLive/typography";
import styles from "./live.module.css";

function areaTextStyle(typography, area) {
  const item = typography?.[area] || {};
  const style = {};
  if (item.font && item.font !== "gothic") style.fontFamily = fontStack(item.font);
  if (item.size) style.fontSize = `${item.size}px`;
  return style;
}

const NICK_KEY = "bs-live-nickname";

function formatTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function initialLetter(name) {
  return String(name || "?").trim().slice(0, 1) || "?";
}

function StageBackground({ url }) {
  const [shown, setShown] = useState(url);
  const [incoming, setIncoming] = useState("");

  useEffect(() => {
    if (!url || url === shown) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(url);
      setIncoming("");
      return undefined;
    }
    setIncoming(url);
    const timer = window.setTimeout(() => {
      setShown(url);
      setIncoming("");
    }, 700);
    return () => window.clearTimeout(timer);
  }, [url, shown]);

  return (
    <div className={styles.bgStack} aria-hidden="true">
      <div className={styles.bgLayer} style={{ backgroundImage: `url("${shown}")` }} />
      {incoming ? <div className={`${styles.bgLayer} ${styles.bgLayerIn}`} style={{ backgroundImage: `url("${incoming}")` }} /> : null}
    </div>
  );
}

function DescriptionBody({ text }) {
  const value = String(text || "").trim();
  if (!value) return <p className={styles.empty}>概要はまだありません。</p>;
  const parts = value.split(/(https?:\/\/[^\s]+)/g);
  return (
    <p className={styles.descriptionBody}>
      {parts.map((part, index) => (
        /^https?:\/\//.test(part)
          ? <a key={`${part}-${index}`} href={part} target="_blank" rel="noopener noreferrer">{part}</a>
          : <span key={`${part}-${index}`}>{part}</span>
      ))}
    </p>
  );
}

function useStickToBottom(items, resetKey) {
  const ref = useRef(null);
  const stick = useRef(true);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    stick.current = true;
    setShowNew(false);
  }, [resetKey]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (stick.current) {
      node.scrollTop = node.scrollHeight;
      setShowNew(false);
    } else if (items.length) {
      setShowNew(true);
    }
  }, [items]);

  function onScroll() {
    const node = ref.current;
    if (!node) return;
    const nearBottom = node.scrollHeight - node.scrollTop - node.clientHeight < 48;
    stick.current = nearBottom;
    if (nearBottom) setShowNew(false);
  }

  function jump() {
    const node = ref.current;
    if (!node) return;
    stick.current = true;
    node.scrollTop = node.scrollHeight;
    setShowNew(false);
  }

  return { ref, showNew, onScroll, jump };
}

export default function LiveRoom({ archiveId = null, readOnly = false }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [nickname, setNickname] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [motion, setMotion] = useState("idle");
  const [speech, setSpeech] = useState("");
  const lastCommentId = useRef("");
  const lastPostId = useRef("");
  const lastReactionId = useRef("");
  const lastStreamerId = useRef("");
  const lastExpressionId = useRef("");
  const [frameKey, setFrameKey] = useState(0);

  const posts = data?.posts || [];
  const comments = data?.comments || [];
  const feedStick = useStickToBottom(posts, data?.broadcast?.id || "off");
  const commentStick = useStickToBottom(comments, data?.broadcast?.id || "off");
  const color = data?.streamer?.color || "#98274b";
  const backgroundPcUrl = data?.backgroundPcUrl || data?.backgroundUrl || "/bs-live/stage-bg.webp";
  const backgroundMobileUrl = data?.backgroundMobileUrl || "/bs-live/bg-portrait-1.webp";
  const bubbleText = speech || data?.fixedSpeech || "";
  const typography = normalizeTypography(data?.typography);
  const feedTextStyle = areaTextStyle(typography, "feed");
  const commentTextStyle = areaTextStyle(typography, "comments");
  const speechTextStyle = areaTextStyle(typography, "speech");
  const titleTextStyle = areaTextStyle(typography, "title");

  async function load() {
    const params = new URLSearchParams();
    if (archiveId) params.set("archiveId", archiveId);
    params.set("ts", String(Date.now()));
    const response = await fetch(`/api/bs-live/state?${params}`, { cache: "no-store" });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "読み込みに失敗しました。");
    setData(json);
    setError("");
  }

  useEffect(() => {
    setNickname(window.localStorage.getItem(NICK_KEY) || "");
  }, []);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    let seq = 0;
    async function tick() {
      const id = ++seq;
      try {
        if (!alive) return;
        const params = new URLSearchParams();
        if (archiveId) params.set("archiveId", archiveId);
        params.set("ts", String(Date.now()));
        const response = await fetch(`/api/bs-live/state?${params}`, { cache: "no-store" });
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "読み込みに失敗しました。");
        if (!alive || id !== seq) return;
        setData(json);
        setError("");
      } catch (err) {
        if (alive && id === seq) setError(err.message);
      } finally {
        if (alive && !archiveId) timer = window.setTimeout(tick, 1000);
      }
    }
    tick();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [archiveId]);

  useEffect(() => {
    if (!data) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const streamerId = data.streamer?.id || "";
    const streamerChanged = Boolean(lastStreamerId.current && lastStreamerId.current !== streamerId);
    if (streamerChanged) {
      setFrameKey((value) => value + 1);
      if (!reduce) setMotion("swap");
    }
    lastStreamerId.current = streamerId;

    const expressionId = data.expressionId || data.streamer?.expressionId || data.streamer?.characterUrl || "";
    if (!streamerChanged && lastExpressionId.current && lastExpressionId.current !== expressionId) {
      if (!reduce) setMotion("pop");
    }
    lastExpressionId.current = expressionId;

    const newestComment = comments[comments.length - 1];
    if (newestComment && newestComment.id !== lastCommentId.current) {
      if (lastCommentId.current && !reduce) setMotion("bounce");
      lastCommentId.current = newestComment.id;
    }

    const newestPost = posts[posts.length - 1];
    if (newestPost && newestPost.id !== lastPostId.current) {
      if (lastPostId.current && !reduce) {
        setMotion("talk");
        const spoken = newestPost.text || "画像を送りました";
        setSpeech(spoken.length > 36 ? `${spoken.slice(0, 36)}…` : spoken);
        window.setTimeout(() => {
          setMotion("idle");
          setSpeech("");
        }, 3200);
      }
      lastPostId.current = newestPost.id;
    }

    const reaction = data.reaction;
    if (reaction?.id && reaction.id !== lastReactionId.current) {
      if (lastReactionId.current && !reduce) {
        setMotion(reaction.type);
        window.setTimeout(() => setMotion("idle"), 900);
      }
      lastReactionId.current = reaction.id;
    }
  }, [data, comments, posts]);

  useEffect(() => {
    if (motion === "idle" || motion === "talk") return undefined;
    const timer = window.setTimeout(() => setMotion("idle"), 900);
    return () => window.clearTimeout(timer);
  }, [motion]);

  async function sendComment(event) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      window.localStorage.setItem(NICK_KEY, nickname.trim());
      const response = await fetch("/api/bs-live/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, text }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "送信に失敗しました。");
      setText("");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  const heading = useMemo(() => {
    if (data?.broadcast?.title) return data.broadcast.title;
    return "BS LIVE";
  }, [data]);

  return (
    <main className={styles.page} style={{ "--live-color": color }}>
      <div className={styles.shell}>
        <div className={styles.topBar}>
          <div>
            <p className={styles.kicker}>BOATSTRIKERS LIVE</p>
            <div className={styles.titleRow}>
              <h1 style={titleTextStyle}>{heading}</h1>
              {data?.live ? <span className={styles.liveBadge}>LIVE</span> : <span className={styles.offBadge}>OFF AIR</span>}
            </div>
            <p className={styles.subMeta}>
              {data?.streamer?.name ? `${data.streamer.name} の配信` : "配信者を準備しています"}
              {readOnly ? " ／ アーカイブ" : ""}
            </p>
          </div>
          <div className={styles.topLinks}>
            <a href="/live">ライブ</a>
            <a href="/live/archive">アーカイブ</a>
          </div>
        </div>

        {error ? <p className={styles.error}>{error}</p> : null}

        <section className={styles.stage}>
          <div className={`${styles.panel} ${styles.playerPanel}`}>
            <div className={styles.panelHead}>
              <h2>メインフィード</h2>
              <span>{data?.streamer?.name || ""}</span>
            </div>
            <div className={styles.player}>
              <div className={styles.bgPc}><StageBackground url={backgroundPcUrl} /></div>
              <div className={styles.bgMobile}><StageBackground url={backgroundMobileUrl} /></div>
              <div className={styles.frameStage} data-frame={data?.streamer?.id || ""} key={`${data?.streamer?.id || "frame"}-${frameKey}`}>
                <div className={styles.screen}>
                  <div className={styles.bgPc}><StageBackground url={backgroundPcUrl} /></div>
                  <div className={styles.bgMobile}><StageBackground url={backgroundMobileUrl} /></div>
                  <div className={styles.feed} ref={feedStick.ref} onScroll={feedStick.onScroll}>
                    {!posts.length ? <p className={styles.empty}>{data?.live ? "配信者の投稿を待っています。" : "現在はオフエアです。"}</p> : null}
                    {posts.map((post) => (
                      <article className={`${styles.msg} ${styles.msgAdmin}`} key={post.id}>
                        <img className={styles.avatar} src={post.avatarUrl || data.streamer.avatarUrl} alt="" />
                        <div className={styles.bubbleCol}>
                          <span className={styles.name}>{post.streamerName || data.streamer.name}</span>
                          <div className={`${styles.bubble} ${styles.adminBubble}`} style={{ ...(post.color ? { "--live-color": post.color } : {}), ...feedTextStyle }}>
                            {post.text}
                            {post.imageUrl ? <img src={post.imageUrl} alt="配信画像" /> : null}
                          </div>
                          <time className={styles.time}>{formatTime(post.createdAt)}</time>
                        </div>
                      </article>
                    ))}
                  </div>
                  {feedStick.showNew ? <button type="button" className={styles.newPill} onClick={feedStick.jump}>新しいメッセージ</button> : null}
                </div>
                {data?.streamer?.frameUrl ? <img className={styles.frameArt} src={data.streamer.frameUrl} alt="" /> : null}
                {data?.streamer?.characterUrl ? (
                  <>
                    {bubbleText ? <div className={`${styles.speech} ${speech ? styles.speechTalk : styles.speechFixed}`} style={speechTextStyle}>{bubbleText}</div> : null}
                    <div className={styles.mascot} aria-hidden="true">
                      <img className={styles[motion] || styles.idle} src={data.streamer.characterUrl} alt="" />
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className={styles.lower}>
          <div className={`${styles.panel} ${styles.descriptionPanel}`}>
            <div className={styles.panelHead}>
              <h2>概要欄</h2>
            </div>
            <div className={styles.descriptionBox}>
              <DescriptionBody text={data?.description || data?.broadcast?.description || ""} />
            </div>
          </div>

          <div className={styles.panel}>
            <div className={styles.panelHead}>
              <h2>コメント欄</h2>
              <span>{comments.length}件</span>
            </div>
            <div className={styles.commentWrap}>
              <div className={styles.comments} ref={commentStick.ref} onScroll={commentStick.onScroll}>
                {!comments.length ? <p className={styles.empty}>まだコメントはありません。</p> : null}
                {comments.map((comment) => (
                  <article className={`${styles.msg} ${styles.msgUser}`} key={comment.id}>
                    <span className={styles.letter}>{initialLetter(comment.nickname)}</span>
                    <div className={styles.bubbleCol}>
                      <span className={styles.name}>{comment.nickname}</span>
                      <div className={styles.bubble} style={commentTextStyle}>{comment.text}</div>
                      <time className={styles.time}>{formatTime(comment.createdAt)}</time>
                    </div>
                  </article>
                ))}
              </div>
              {commentStick.showNew ? <button type="button" className={styles.newPill} onClick={commentStick.jump}>新しいメッセージ</button> : null}
            </div>
            {!readOnly ? (
              <form className={styles.composer} onSubmit={sendComment}>
                <input value={nickname} onChange={(event) => setNickname(event.target.value)} maxLength={12} placeholder="ニックネーム" aria-label="ニックネーム" />
                <input value={text} onChange={(event) => setText(event.target.value)} maxLength={80} placeholder={data?.live ? "コメントを入力" : "オフエア中はコメントできません"} disabled={!data?.live} aria-label="コメント" />
                <button type="submit" disabled={!data?.live || sending}>送る</button>
              </form>
            ) : null}
          </div>
          </div>
        </section>
      </div>
    </main>
  );
}
