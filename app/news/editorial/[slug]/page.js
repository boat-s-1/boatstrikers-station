import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadPublicBlogArticle } from '../../../../lib/blog/publicServer';
import { articleMetadata } from '../../../../lib/blog/articleModel.mjs';
import { acceptsEditorialArticle, isEditorialSlug, newsEditorialEnabled } from '../../../../lib/newsEditorial.mjs';
import { ArticleBlocks, ArticleImage } from '../../../blog/ArticleBlocks';
import theme from '../../newsTheme.module.css';
import styles from '../../[id]/detail.module.css';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function getArticle(params) {
  const {slug} = await params;
  if (!newsEditorialEnabled(process.env) || !isEditorialSlug(slug)) return null;
  const article = await loadPublicBlogArticle(slug);
  // Existing reader checks exact published revision + sealed + RLS; no editor fallback.
  return acceptsEditorialArticle(article,slug) ? article : null;
}
export async function generateMetadata({params}) {
  const article=await getArticle(params);
  if(!article) return {title:'BS NEWS',robots:{index:false,follow:false}};
  const meta=articleMetadata(article);
  // Same immutable publication, different entrance. Canonical stays on the existing BLOG URL.
  return {...meta, title:article.document.title+' | BS NEWS',robots:{index:false,follow:true}};
}
export default async function EditorialNewsArticle({params}) {
  const article=await getArticle(params);
  if(!article) notFound();
  const {post,document:doc,authors,category,media,relatedPosts}=article;
  const date=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'long',day:'numeric'}).format(new Date(post.first_published_at));
  return <main className={theme.theme}><div className={theme.shell}>
    <header className={theme.band}><Link href="/news" className={theme.logo}><b>BoatStrikers</b><span>NEWS</span></Link><div className={theme.bandMeta}><Link href="/news" className={styles.bandBack}>記事一覧 ›</Link></div></header>
    <nav className={styles.crumb} aria-label="パンくず"><Link href="/news">NEWS</Link><span>›</span><Link href="/news?category=editorial">編集部記事</Link></nav>
    <article className={styles.article}>
      <div className={styles.kicker}><span className={theme.chip}>編集部</span>{category&&<span>{category.name}</span>}<time dateTime={post.first_published_at}>{date}</time></div>
      <h1>{doc.title}</h1>
      <div className={styles.kicker}>{authors.length?authors.map(a=><span key={a.id}>{a.name}</span>):<span>BoatStrikers編集部</span>}</div>
      {doc.excerpt&&<div className={styles.lead}><span>概要</span><p>{doc.excerpt}</p></div>}
      <ArticleImage media={media[doc.cover.media_id]} alt={doc.cover.alt} caption={doc.cover.caption} priority/>
      <div className={styles.bodyContent}><ArticleBlocks blocks={doc.blocks} media={media} relatedPosts={relatedPosts}/></div>
    </article>
    <div className={styles.bottomLinks}><Link href="/news">‹ NEWS一覧</Link><Link href="/races">今日の出走表 ›</Link></div>
  </div></main>;
}
