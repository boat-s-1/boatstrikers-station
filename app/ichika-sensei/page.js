import Link from "next/link";
import { getIchikaBookSeries } from "../../lib/ichikaBookSeries";
import { listPublishedIchikaBooks } from "../../lib/ichikaBookDb";
import styles from "./classroom.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "教えて！一果センセー｜BoatStrikers", description: "初心者の疑問をマンガ風スライドと文章解説で学ぶ、一果センセーのボートレース入門書。" };

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "" : new Intl.DateTimeFormat("ja-JP", {
    year: "numeric", month: "numeric", day: "numeric", timeZone: "Asia/Tokyo",
  }).format(date);
}

function issueHref(basePath, issue) {
  return `${basePath}/${encodeURIComponent(issue.id)}`;
}

function IssueCover({ issue, className }) {
  return issue.cover
    ? <img className={className} src={issue.cover} alt="" loading="lazy" />
    : <div className={styles.noCover}>授業を読む</div>;
}

export default async function IchikaSenseiPage() {
  const base = getIchikaBookSeries("sensei");
  const managed = await listPublishedIchikaBooks("sensei");
  const magazine = { ...base, issues: managed.length ? managed : base.issues };
  const basePath = magazine.basePath || `/library/${magazine.slug}`;
  const latest = magazine.issues[0];

  return (
    <main className={styles.page}>
      <div className={styles.content}>
        <section className={styles.hero} aria-labelledby="sensei-title">
          <div className={styles.scene}>
            <div className={styles.title}>
              <span className={styles.clubTag}>みなも学園　ふなけん研究部</span>
              <h1 id="sensei-title"><span className={styles.first}>教えて！</span><span className={styles.name}>一果センセー</span></h1>
            </div>
            <img className={styles.art} src="/ichikabook/classroom-v03.webp" alt="白衣の一果が黒板で授業をし、キイナが手を挙げ、初音がノートを取る教室" width={1600} height={900} fetchPriority="high" />
          </div>
          <div className={styles.entrance}>
            <div>
              <p className={styles.lead}>センセー！ これって何ですか？</p>
              <p className={styles.sub}>キイナと初音と一緒に、マンガと図解で楽しくボートレースの基本を学ぼう！</p>
            </div>
            <a href="#ichika-lessons" className={styles.primary}>授業をのぞいてみる <span aria-hidden="true">→</span></a>
          </div>
        </section>

        {latest && (
          <section className={styles.section} aria-labelledby="ichika-latest">
            <div className={styles.sectionHeading}><h2 id="ichika-latest">今回の授業</h2>{formatDate(latest.date) && <time>{formatDate(latest.date)}</time>}</div>
            <article className={styles.feature}>
              <Link href={issueHref(basePath, latest)} prefetch={false} className={styles.featureCover} aria-label={`${latest.title}を読む`}>
                <IssueCover issue={latest} className={styles.featureImage} />
              </Link>
              <div className={styles.featureInfo}>
                <div className={styles.subject}>ボートレース入門　<span>{latest.number}</span></div>
                <h3>{latest.title}</h3>
                {(latest.summary || latest.article?.lead) && <p>{latest.summary || latest.article?.lead}</p>}
                <Link href={issueHref(basePath, latest)} prefetch={false} className={styles.read}>この授業を読む <span aria-hidden="true">→</span></Link>
              </div>
            </article>
          </section>
        )}

        <section className={styles.section} id="ichika-lessons" aria-labelledby="ichika-archive">
          <div className={styles.sectionHeading}><h2 id="ichika-archive">授業一覧</h2><span>{magazine.issues.length}冊</span></div>
          {magazine.issues.length ? <div className={styles.archive}>
            {magazine.issues.map((issue) => (
              <Link href={issueHref(basePath, issue)} prefetch={false} className={styles.lessonCard} key={issue.id}>
                <div className={styles.cover}><IssueCover issue={issue} className={styles.coverImage} /></div>
                <div className={styles.lessonInfo}>
                  <span className={styles.lessonNumber}>{issue.number}</span>
                  <h3>{issue.title}</h3>
                  {formatDate(issue.date) && <time>{formatDate(issue.date)}</time>}
                  <span className={styles.smallRead}>授業を読む <span aria-hidden="true">→</span></span>
                </div>
              </Link>
            ))}
          </div> : <p className={styles.empty}>公開された授業はまだありません。</p>}
        </section>

        <section className={styles.guide} aria-labelledby="ichika-guide">
          <img src="/ichikabook/classroom-teacher-v03.webp" alt="" loading="lazy" width={104} height={124} />
          <div><h2 id="ichika-guide">授業の読み方</h2><p>表紙をタップすると既存のビューアが開きます。スマホは左右スワイプ、PCは左右ボタン・矢印キーでページを送り、文章でもポイントをおさらいできます。</p></div>
        </section>
        <nav aria-label="関連ページ" className={styles.related}>
          <Link href="/comic" prefetch={false}>みなも学園</Link>
          <Link href="/library" prefetch={false}>図書館へ戻る</Link>
        </nav>
      </div>
    </main>
  );
}
