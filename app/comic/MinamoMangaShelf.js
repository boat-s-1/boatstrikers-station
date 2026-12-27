import Image from "next/image";
import styles from "./MinamoSchool.module.css";

export default function MinamoMangaShelf({ entries }) {
  if (!entries.length) return null;
  return (
    <section className={styles.section} id="manga" aria-label="4コマ漫画">
      <div className={styles.sectionHead}><h2>4コマ漫画</h2></div>
      <div className={styles.mangaList}>
        {entries.map((entry) => (
          <article className={styles.mangaEntry} key={entry.id} id={entry.id}>
            <details className={styles.mangaDetails}>
              <summary className={styles.mangaSummary}>
                <div className={styles.mangaThumb} aria-hidden="true">
                  <Image unoptimized={Boolean(entry.cms)} src={entry.image} alt="" width={entry.width} height={entry.height} sizes="(max-width:740px) 90vw, 360px" />
                </div>
                <div className={styles.mangaInfo}>
                  <span className={styles.mangaSeries}>{entry.series}</span>
                  <h3>{entry.title}</h3>
                  <p>{entry.description}</p>
                  <time dateTime={entry.publishedAt}>{entry.publishedAt.replaceAll("-", "/")}</time>
                  <span className={styles.mangaRead}><span className={styles.mangaOpenLabel}>4コマを読む　›</span><span className={styles.mangaCloseLabel}>閉じる　−</span></span>
                </div>
              </summary>
              <div className={styles.mangaReader}>
                <Image unoptimized={Boolean(entry.cms)} className={styles.mangaArtwork} src={entry.image} alt={entry.alt} width={entry.width} height={entry.height} sizes="(max-width:740px) 94vw, 650px" />
                <details className={styles.mangaTranscript}><summary>台詞をテキストで読む</summary><ol>{entry.dialogue.map((line,index)=><li key={index}>{line.speaker?<strong>{line.speaker}：</strong>:null}{line.text}</li>)}</ol></details>
              </div>
            </details>
          </article>
        ))}
      </div>
    </section>
  );
}
