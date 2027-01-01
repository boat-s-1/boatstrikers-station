import { getLatestHomeNews } from "./components/HomeRaceInfo";
import HomePortal from "./components/HomePortal";
import portalStyles from "./components/HomePortal.module.css";
import footerStyles from "./components/HomePortalFooter.module.css";
import { getPublicScheduleSupabase } from "../lib/scheduleSupabase";
import { getCoursesByDate } from "../lib/boatstrikersPlatform";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: {
    absolute: "BoatStrikers｜ボートレースをもっと楽しく、分かりやすく",
  },
  description:
    "BoatStrikersは、出走表、展示比較、キャラクター予想、初心者講座、漫画、ラジオ、24場攻略を楽しめるボートレース情報サイトです。",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "BoatStrikers｜ボートレースをもっと楽しく、分かりやすく",
    description:
      "全国24場攻略、展示データ、選手・女子戦ニュース、初心者講座を発信するボートレース情報メディアです。",
    url: "/",
    type: "website",
  },
};

async function getHomeNotices() {
  const client = getPublicScheduleSupabase();
  if (!client) return [];
  try {
    const { data } = await client.from("home_ticker_items").select("id,message,is_active,sort_order").eq("is_active", true).order("sort_order");
    return (data || []).filter((item) =>
      item.is_active && typeof item.message === "string" && item.message.trim() &&
      !/サイト(?:製作|制作)中/.test(item.message.replace(/[！!、,\s]/g, ""))
    );
  } catch (error) {
    console.error("CMSお知らせ取得エラー:", error);
    return [];
  }
}

function getJstDateString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function getHomeRaceData() {
  const raceDate = getJstDateString();
  try {
    const courses = await getCoursesByDate(raceDate);
    return { raceDate, courses: Array.isArray(courses) ? courses : [] };
  } catch (error) {
    console.error("トップページ開催場取得エラー:", error);
    return { raceDate, courses: [] };
  }
}

const groups = [
  { title: "レース・予想", links: [
    ["今日の情報", "/today"],
    ["予想新聞", "/newspapers"],
    ["予想実績", "/results"],
    ["AI予想実績", "/ai-results"],
    ["一果のイン逃げ予想", "/ichika"],
    ["初音の女子戦攻略", "/hatsune"],
    ["キイナの5号艇予想", "/kiina"],
    ["BSC", "/bsc2"],
  ] },
  { title: "学ぶ・楽しむ", links: [
    ["初心者ガイド", "/guide"],
    ["24場攻略", "/library/stadiums"],
    ["一果図書館", "/library"],
    ["教えて！一果センセー", "/ichika-sensei"],
    ["ブログ", "/blog"],
    ["BS LIVE", "/live"],
    ["番組表", "/schedule"],
    ["note", "https://note.com/boat_strikers"],
  ] },
  { title: "サイト案内", links: [
    ["会員・通知設定", "/members"],
    ["Discordリアルタイム通知", "/members/discord"],
    ["BoatStrikersについて", "/about"],
    ["サイトマップ", "/sitemap"],
    ["お問い合わせ", "/contact"],
  ] },
];

function HomeFooter({ notices }) {
  return (
    <footer className={footerStyles.footer} data-bs-home-cleanup="v1">
      {notices.length > 0 && (
        <section className={footerStyles.notices} aria-label="お知らせ">
          <h2>お知らせ</h2>
          <ul>{notices.map((item, index) => <li key={item.id ?? index}>{item.message}</li>)}</ul>
        </section>
      )}
      <nav className={footerStyles.groups} aria-label="その他のコンテンツ">
        {groups.map((group) => (
          <section key={group.title} className={footerStyles.group}>
            <h2>{group.title}</h2>
            <ul>{group.links.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
          </section>
        ))}
      </nav>
      <div className={footerStyles.social} aria-label="公式SNS">
        <strong>公式SNS</strong>
        <a href="https://lin.ee/Pf3FEEQ">LINE</a>
        <a href="https://x.com/boatstrikers">X</a>
        <a href="https://www.youtube.com/@boatstrikers_official">YouTube</a>
      </div>
      <nav className={footerStyles.legal} aria-label="利用案内">
        <a href="/privacy">プライバシーポリシー</a>
        <a href="/terms">利用規約</a>
        <a href="/disclaimer">免責事項</a>
      </nav>
      <div className={footerStyles.notice}>
        <p>当サイトに掲載している予想や情報は、的中および利益を保証するものではありません。</p>
        <p>舟券の購入は20歳になってから。無理のない範囲でボートレースをお楽しみください。</p>
        <small>© BoatStrikers</small>
      </div>
    </footer>
  );
}

export default async function Home() {
  const [raceData, latestNews, notices] = await Promise.all([
    getHomeRaceData(),
    getLatestHomeNews(),
    getHomeNotices(),
  ]);
  return (
    <main className={`page ${portalStyles.homePage}`}>
      <HomePortal courses={raceData.courses} raceDate={raceData.raceDate} latestNews={latestNews} />
      <HomeFooter notices={notices} />
    </main>
  );
}
