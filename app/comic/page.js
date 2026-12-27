import Parser from "rss-parser";
import CharacterGallery from "./CharacterGallery";
import MinamoMangaShelf from "./MinamoMangaShelf";
import { selectPublishedManga } from "./mangaCatalog.mjs";
import {loadMediaList} from "../../lib/blog/mediaPublished";
import Image from "next/image";
import styles from "./MinamoSchool.module.css";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PLAYLIST_ID =
  process.env.MINAMO_YOUTUBE_PLAYLIST_ID ||
  "PLc-EenUbZSQm-GnGt_afC3xUuDcI2DD0T";

const CHANNEL_URL =
  process.env.NEXT_PUBLIC_MINAMO_YOUTUBE_URL ||
  "https://www.youtube.com/@boatstrikers_official";

function getVideoId(item) {
  if (item?.id?.startsWith("yt:video:")) {
    return item.id.replace("yt:video:", "");
  }

  if (item?.link) {
    try {
      return new URL(item.link).searchParams.get("v");
    } catch {
      return null;
    }
  }

  return null;
}

async function getLatestEpisodes() {
  const parser = new Parser();
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${PLAYLIST_ID}`;

  try {
    const feed = await parser.parseURL(feedUrl);
    return (feed.items || [])
      .map((item) => ({
        id: getVideoId(item),
        title: item.title || "私立みなも学園",
        publishedAt: item.pubDate || item.isoDate || null,
      }))
      .filter((item) => item.id)
      .slice(0, 3);
  } catch (error) {
    console.error("みなも学園の再生リストを取得できませんでした。", error);
    return [];
  }
}

function formatDate(value) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("ja-JP", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "Asia/Tokyo",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

export const metadata = {
  title: "私立みなも学園～ふなけん研究部～",
  description:
    "一果、初音、キイナの3人がボートレースにまつわる学園生活を繰り広げる、BoatStrikersのオリジナル漫画です。",
};

const cast = [
  { id: "ichika", name: "一果", color: "#24806a", speech: "まず、観察を！", dialogue: "タイトルはいいけど、観察した内容は書いたの？" },
  { id: "kiina", name: "キイナ", color: "#9a680c", speech: "表紙キラキラ！", dialogue: "研究ノートのタイトル、キラキラにしちゃった！" },
  { id: "hatsune", name: "初音", color: "#8052b1", speech: "おやつ記録したよ", dialogue: "私は最初のページに、今日のおやつの記録を書いたよ。" },
];

export default async function ComicPage() {
  const episodes = await getLatestEpisodes();
  const original = selectPublishedManga();
  const added = await loadMediaList("minamo").catch(()=>[]);
  const manga = [...added.map(a=>({id:a.candidate_id,title:a.title,series:"ふなけん研究部の日常",description:a.excerpt,status:"published",publishedAt:new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(a.publishedAt)),image:a.image,width:a.width,height:a.height,alt:a.alt,dialogue:a.article.document.blocks.filter(b=>b.type==="TEXT").map(b=>({speaker:"",text:b.data.text})),cms:true})).filter(a=>!original.some(o=>o.id===a.id)),...original].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||b.id.localeCompare(a.id));
  const worksAnchor = manga.length ? "#manga" : "#latest";
  const playlistUrl = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;

  return (
    <main className={styles.page} data-bs-minamo-design="v0.6-production">
      <nav className={styles.schoolNav} aria-label="学園内メニュー">
        <a href="#top">学園TOP</a>
        <a href={worksAnchor}>作品・動画</a>
        <a href="#story">ストーリー</a>
        <a href="#characters">キャラクター</a>
      </nav>
      <section className={styles.hero} id="top" aria-label="私立みなも学園">
        <Image src="/home/portal-v17/school-bg.webp" fill priority sizes="100vw" alt="" className={styles.campus} />
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <h1 className={styles.title} aria-label="私立みなも学園 〜ふなけん研究部〜">
              <span className={styles.privateSchool}>私 立</span>
              <span className={styles.titleWords}>みなも<b>学園</b></span>
              <span className={styles.subtitle}>〜ふなけん<span>研究部</span>〜</span>
            </h1>
            <p className={styles.heroLead}>まじめに研究？<br/><em>ふなけん研究部、今日も大騒ぎ！</em></p>
            <div className={styles.heroActions}>
              <a className={styles.primary} href={worksAnchor}>作品・動画を見る　›</a>
              <a className={styles.secondary} href="#characters">キャラクター紹介</a>
            </div>
          </div>
          <div className={styles.heroCast}>
            <div className={styles.bubbles}>{cast.map(c => <span key={c.id} style={{"--accent":c.color}}>{c.speech}</span>)}</div>
            <Image src="/home/portal-v17/member-cast.webp" width={700} height={467} priority sizes="(max-width: 740px) 100vw, 62vw" alt="模型のボートを持つキイナと、ツッコミを入れる一果、ピースサインの初音" className={styles.keyart}/>
            <div className={styles.names}>{cast.map(c => <span key={c.id} style={{"--accent":c.color}}>{c.name}</span>)}</div>
          </div>
        </div>
      </section>
      <div className={styles.content}>
        <MinamoMangaShelf entries={manga} />
        <section className={styles.section} id="latest">
          <div className={styles.sectionHead}><h2>作品・ショート動画</h2></div>
          {episodes.length > 0 ? (
            <div className={styles.episodeGrid} aria-label="みなも学園 最新3話">
              {episodes.map((episode) => (
                <article className={styles.episodeCard} key={episode.id}>
                  <div className={styles.videoWrap}>
                    <iframe src={`https://www.youtube.com/embed/${episode.id}?rel=0`} title={episode.title}
                      loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
                  </div>
                  <div className={styles.episodeCopy}>
                    <h3>{episode.title}</h3>
                    {episode.publishedAt && <time dateTime={episode.publishedAt}>{formatDate(episode.publishedAt)} 公開</time>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.fallbackPlayer}>
              <div className={styles.videoWrap}>
                <iframe src={`https://www.youtube.com/embed/videoseries?list=${PLAYLIST_ID}`} title="私立みなも学園 再生リスト"
                  loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
              </div>
              <p>最新話の一覧を取得できないため、再生リストをご案内しています。</p>
            </div>
          )}
          <div className={styles.videoLinks}>
            <a href={playlistUrl} target="_blank" rel="noopener noreferrer" className={styles.youtubeButton}>YouTubeで全話を見る　›</a>
            <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className={styles.channelButton}>公式チャンネル</a>
          </div>
        </section>
        <section className={styles.section} id="story">
          <div className={styles.sectionHead}><h2>ストーリー</h2></div>
          <div className={styles.story}>
            <div className={styles.storyCopy}>
              <h3>研究するはずが、今日も脱線！？</h3>
              <p>一果、キイナ、初音の3人が所属する、ふなけん研究部。ボートレースを観察し、学び、研究するはずが、個性の違う3人の会話はいつも思わぬ方向へ。日常のドタバタと小さな発見を楽しめる、短編コメディです。</p>
            </div>
            <div className={styles.dialogue}>
              {[cast[1],cast[0],cast[2]].map(c => <div className={styles.dialogueLine} key={c.id} style={{"--accent":c.color}}>
                <Image src={`/comic/school-v06/${c.id}.webp`} alt="" width={76} height={76} className={styles.dialoguePic}/>
                <p><strong>{c.name}</strong>{c.dialogue}</p>
              </div>)}
            </div>
          </div>
        </section>
        <section className={styles.section} id="characters">
          <div className={styles.sectionHead}><h2>キャラクター</h2></div>
          <CharacterGallery />
        </section>
        <section className={styles.section}>
          <div className={styles.sectionHead}><h2>スピンオフ</h2></div>
          <a className={styles.spinOff} href="/ichika-sensei">
            <Image src="/comic/school-v06/ichika.webp" alt="" width={90} height={120}/>
            <div><h3>教えて！一果センセー</h3><p>ボートレースの基本を、楽しく分かりやすく。</p></div><span aria-hidden="true">›</span>
          </a>
        </section>
      </div>
      <footer className={styles.footer}>
        <Image src="/home/portal-v17/logo.webp" alt="BoatStrikers" width={158} height={40}/>
        <strong>私立みなも学園 〜ふなけん研究部〜</strong>
        <a href="/">BoatStrikers 総合TOPへ　›</a>
        <small>© BoatStrikers</small>
      </footer>
    </main>
  );
}
