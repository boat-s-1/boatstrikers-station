import Link from 'next/link';
import {notFound} from 'next/navigation';
import {loadMediaRelease} from '../../../../lib/blog/mediaPublished';
import {ArticleBlocks} from '../../../blog/ArticleBlocks';
import theme from '../../newsTheme.module.css';
export const dynamic='force-dynamic';
export const revalidate=0;
export async function generateMetadata({params}){
 const {slug}=await params;const a=await loadMediaRelease('news',slug).catch(()=>null);
 return a?{title:a.title+' | BS NEWS',description:a.excerpt,robots:{index:!a.article.document.noindex,follow:true}}:{title:'記事が見つかりません',robots:{index:false,follow:false}};
}
export default async function Page({params}){
 const {slug}=await params;const a=await loadMediaRelease('news',slug).catch(()=>null);
 if(!a)notFound();
 return <main className={theme.theme}><div className={theme.shell}><header className={theme.band}><Link className={theme.logo} href="/news"><b>BoatStrikers</b><span>NEWS</span></Link></header><article style={{maxWidth:860,margin:'24px auto',padding:16,lineHeight:1.9}}><Link href="/news">‹ NEWS一覧</Link><h1>{a.title}</h1><p><time dateTime={a.publishedAt}>{new Date(a.publishedAt).toLocaleDateString('ja-JP',{timeZone:'Asia/Tokyo'})}</time>　{a.article.authors.map(x=>x.name).join('・')}</p><img src={a.image} alt={a.alt} width={a.width} height={a.height} style={{width:'100%',height:'auto',borderRadius:10}}/><p>{a.excerpt}</p><ArticleBlocks blocks={a.article.document.blocks} media={a.article.media} relatedPosts={a.article.relatedPosts}/></article></div></main>;
}
