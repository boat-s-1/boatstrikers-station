"use client";

import { useEffect, useState } from "react";
import styles from "../live.module.css";

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function LiveArchivePage() {
  const [archives, setArchives] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/bs-live/archives?ts=${Date.now()}`, { cache: "no-store" })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "取得に失敗しました。");
        setArchives(json.archives || []);
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.topBar}>
          <div>
            <p className={styles.kicker}>BOATSTRIKERS LIVE</p>
            <h1>アーカイブ</h1>
            <p className={styles.subMeta}>終了した配信を振り返れます。</p>
          </div>
          <div className={styles.topLinks}>
            <a href="/live">ライブへ戻る</a>
          </div>
        </div>
        {error ? <p className={styles.error}>{error}</p> : null}
        <div className={styles.archiveList}>
          {!archives.length && !error ? <p className={styles.empty}>まだアーカイブはありません。</p> : null}
          {archives.map((item) => (
            <a className={styles.archiveCard} href={`/live/archive/${item.id}`} key={item.id}>
              <img src={item.avatarUrl} alt="" />
              <div>
                <strong>{item.title}</strong>
                <div className={styles.subMeta}>{item.streamerName} ／ {formatDate(item.endedAt || item.startedAt)}</div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
