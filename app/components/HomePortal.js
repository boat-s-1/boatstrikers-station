import Image from "next/image";
import styles from "./HomePortal.module.css";

const asset = "/home/portal-v17/";
const services = [
  ["races", "出走表", "開催場・レース情報", "/races", "#07539b"],
  ["news", "BS NEWS", "ニュース・独自記事", "/news", "#774095"],
  ["live", "BS LIVE", "リアルタイム配信", "/live", "#98274b"],
  ["trinity", "TRINITY", "3人のAI・検証結果", null, "#25275c"],
  ["lab", "DATA LAB", "仮説・研究レポート", "/data-lab", "#075c63"],
  ["school", "みなも学園", "ふなけん研究部", "/comic", "#ad3768"],
  ["mates", "AI MATES", "3人のAIパートナー", null, "#57419a"],
  ["ai-races", "AI出走表", "会話でレース情報", null, "#075d80"],
  ["bst", "BST", "ご意見・研究リクエスト", null, "#965e1b"],
];

const jstTime = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const jstDay = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo", month: "numeric", day: "numeric",
});

function courseCode(course) {
  const code = Number(course?.courseCode);
  return Number.isInteger(code) && code >= 1 && code <= 24 ? String(code).padStart(2, "0") : null;
}

function futureRaces(courses, now) {
  return courses.flatMap((course) => {
    const code = courseCode(course);
    if (!code) return [];
    return (Array.isArray(course.races) ? course.races : []).flatMap((race) => {
      const raceNo = Number(race?.raceNo ?? race?.race_no);
      const closingAt = race?.closingAt ?? race?.closing_at;
      if (!closingAt || !Number.isInteger(raceNo) || raceNo < 1 || raceNo > 12) return [];
      const timestamp = new Date(closingAt).getTime();
      if (!Number.isFinite(timestamp) || timestamp <= now) return [];
      return [{ code, name: course.courseName, raceNo, timestamp }];
    });
  }).sort((a, b) => a.timestamp - b.timestamp);
}

function ServiceBanner({ service }) {
  const [id, title, description, href, color] = service;
  const content = (
    <>
      <Image fill sizes="(max-width: 600px) 48vw, 340px" src={asset + id + ".webp"} alt="" className={styles.serviceArt} />
      <div className={styles.serviceCopy}>
        <strong className={styles.serviceTitle}>{title}</strong>
        <span className={styles.serviceDescription}>{description}</span>
        {!href && <span className={styles.preparing}>準備中</span>}
      </div>
      {href && <span className={styles.serviceArrow} aria-hidden="true">›</span>}
    </>
  );
  const props = { className: styles.serviceCard, style: { "--service-color": color } };
  return href ? <a {...props} href={href}>{content}</a> : <div {...props}>{content}</div>;
}

export default function HomePortal({ courses = [], raceDate = "", latestNews = [] }) {
  const validCourses = courses.filter((course) => courseCode(course) && course.courseName);
  const upcoming = futureRaces(validCourses, Date.now()).slice(0, 2);
  const latest = latestNews.find((item) => item?.id && (item.list_headline || item.title));
  const dateQuery = raceDate ? "?date=" + encodeURIComponent(raceDate) : "";
  const publishedDate = latest?.published_at ? new Date(latest.published_at) : null;

  return (
    <div className={styles.portal} data-bs-home-design="v0.17-production">
      <section className={styles.hero} aria-label="BoatStrikers 総合トップ">
        <div className={styles.visual}>
          <Image fill priority sizes="(max-width: 680px) 100vw, 62vw" src={asset + "hero.webp"} alt="水面を駆ける一果・初音・キイナ" className={styles.heroArt} />
          <Image width={720} height={180} priority src={asset + "logo.webp"} alt="BoatStrikers" className={styles.heroLogo} />
          <h1 className={styles.heroTagline}>ボートレースを、もっと楽しく。</h1>
        </div>
        <div className={styles.launch}>
          <section className={styles.venues} aria-label="本日の開催場">
            <div className={styles.panelHead}><h2>本日の開催場</h2><a href={"/races" + dateQuery}>出走表へ ›</a></div>
            {validCourses.length ? (
              <div className={styles.venueGrid}>
                {validCourses.map((course) => (
                  <a key={courseCode(course)} href={"/races/" + courseCode(course) + dateQuery}
                    className={course.liveStatus === "finished" ? styles.venueFinished : styles.venue}>
                    {course.courseName}
                  </a>
                ))}
              </div>
            ) : <p className={styles.empty}>現在、開催場情報を表示できません。出走表でご確認ください。</p>}
          </section>
          <section className={styles.updatePanel}>
            <div className={styles.panelHead}><h2>締切間近のレース</h2><a href={"/races" + dateQuery}>一覧 ›</a></div>
            {upcoming.length ? <div className={styles.upcoming}>
              {upcoming.map((race) => (
                <a key={race.code + "-" + race.raceNo} href={"/races/" + race.code + "/" + race.raceNo + dateQuery}>
                  <strong>{race.name} {race.raceNo}R</strong><span>締切 {jstTime.format(race.timestamp)}</span><b aria-hidden="true">›</b>
                </a>
              ))}
            </div> : <p className={styles.empty}>現在表示できる締切間近のレースはありません。</p>}
          </section>
          <section className={styles.updatePanel}>
            <div className={styles.panelHead}><h2>BS NEWS</h2><a href="/news">一覧 ›</a></div>
            {latest ? <a className={styles.newsLink} href={"/news/" + encodeURIComponent(latest.id)}>
              <span>{publishedDate && Number.isFinite(publishedDate.getTime()) && <time>{jstDay.format(publishedDate)}</time>}
                <strong>{latest.list_headline || latest.title}</strong></span><b aria-hidden="true">›</b>
            </a> : <a className={styles.newsLink} href="/news">ニュース一覧を見る <b aria-hidden="true">›</b></a>}
          </section>
        </div>
      </section>
      <nav className={styles.services} aria-label="BoatStrikers サービス一覧">
        {services.map((service) => <ServiceBanner service={service} key={service[0]} />)}
      </nav>
      <section className={styles.media} aria-label="メディア・エンターテインメント">
        <h2>メディア・エンターテインメント</h2>
        <div className={styles.mediaGrid}>
          <a className={styles.schoolFeature} href="/comic">
            <Image fill sizes="(max-width: 600px) 48vw, 520px" src={asset + "school-bg.webp"} alt="" className={styles.featureBg} />
            <div className={styles.schoolTitle}><span>私立</span><strong>みなも<b>学園</b></strong><small>〜ふなけん研究部〜</small></div>
            <Image width={700} height={467} sizes="(max-width: 600px) 48vw, 520px" src={asset + "member-cast.webp"} alt="一果・キイナ・初音" className={styles.schoolCast} />
          </a>
          <a className={styles.senseiFeature} href="/ichika-sensei" aria-label="教えて！一果センセー">
            <Image fill sizes="(max-width: 600px) 48vw, 520px" src={asset + "ichika-sensei-media.webp"} alt="教えて！一果センセー" className={styles.featureBg} />
          </a>
          <a className={styles.radioFeature} href="/radio" aria-label="ボート・ナイト・ニッポン 番組紹介">
            <Image fill sizes="(max-width: 1080px) 96vw, 1056px" src={asset + "radio-wide-media.webp"} alt="ボート・ナイト・ニッポン" className={styles.featureBg} />
            <span className={styles.radioLabel}>番組紹介 ›</span>
          </a>
        </div>
      </section>
      <section className={styles.invite} aria-label="会員登録">
        <div className={styles.inviteText}><h2>もっと一緒に、ボートを楽しもう！</h2>
          <p>BoatStrikersの会員メニューから、登録済みのサービスや通知設定をご確認いただけます。</p>
          <div className={styles.inviteActions}><a href="/members?mode=signup">無料会員登録</a><a href="/members?mode=login">ログイン</a></div>
        </div>
        <Image width={700} height={467} src={asset + "member-cast.webp"} alt="" className={styles.inviteCast} />
      </section>
    </div>
  );
}
