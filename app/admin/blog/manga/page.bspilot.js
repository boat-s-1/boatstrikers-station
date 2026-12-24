import Link from 'next/link';
import {mangaStatus} from '../../../../lib/blog/minamoDraftServer';
import {mangaCatalogue} from '../../../../lib/blog/minamoSeriesServer';
import {DAYS,jstDay,isIntakeOpen} from '../../../../lib/blog/minamoSeries.mjs';
import {blogWritesReady} from '../../../../lib/blog/adminData';
import MangaImportPanel from './MangaImportPanel';
import s from '../blogAdmin.module.css';
export const dynamic='force-dynamic';
export const metadata={title:'みなも学園 漫画投稿管理',robots:{index:false,follow:false,noarchive:true}};
export default async function Page(){
 const state=await mangaStatus();let entries=[],hold=false;
 try{entries=await mangaCatalogue();}catch{hold=true;}
 const today=jstDay(),daily=entries.filter(e=>e.day),ready=process.env.BLOG_MINAMO_DAILY_AUTO_ENABLED==='true'&&/^[a-f0-9]{64}$/.test(process.env.BLOG_MINAMO_DAILY_HMAC_KEY||'')&&blogWritesReady();
 return <main className={s.page}><header className={s.hero}><h1>私立みなも学園　漫画投稿管理</h1><p>本人限定・連載の下書き</p><Link href="/admin/blog?destination=news">BS NEWS記事管理へ</Link></header>
 <section className={s.panel}><h2>漫画一覧</h2><p>日次下書き {daily.length}/30件｜{today}（JST）｜{hold?'状態確認が必要です':!DAYS.includes(today)?'登録期間外':daily.some(e=>e.day===today)?'本日登録済み':ready?(isIntakeOpen()?'本日の登録待ち':'登録時間外（11～22時）'):'自動登録停止中'}</p>
 {hold&&<p role="alert">既存連載の状態が不明です。再登録しないでください。</p>}
 {daily.slice().reverse().map(e=><article key={e.slug} style={{borderTop:'1px solid #ddd',padding:'16px 0'}}><p>{e.day} ／ 下書き（一般非公開）</p><h3>{e.title}</h3><p>{e.excerpt}</p><img loading="lazy" src={'/api/admin/blog/manga-series/image/'+e.day} alt={e.alt} style={{width:'100%',maxWidth:480,height:'auto'}}/></article>)}
 {state.state==='draft'?<article><p>第2話 ／ 下書き（一般非公開）</p><h3>{state.title}</h3><p>{state.excerpt}</p><img loading="lazy" src="/api/admin/blog/manga/image" alt={state.alt} style={{width:'100%',maxWidth:480,height:'auto'}}/><details><summary>台本を見る</summary>{state.script.map((x,i)=><p key={i}>{x}</p>)}</details></article>:state.state==='hold'?<p role="alert">第2話の状態確認が必要です。</p>:<p>第2話は未登録です。</p>}</section>
 {state.state==='empty'&&blogWritesReady()&&<MangaImportPanel/>}</main>;
}
