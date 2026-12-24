import Link from 'next/link';
import {mangaStatus} from '../../../../lib/blog/minamoDraftServer';
import {blogWritesReady} from '../../../../lib/blog/adminData';
import MangaImportPanel from './MangaImportPanel';
import s from '../blogAdmin.module.css';
export const dynamic='force-dynamic';
export const metadata={title:'みなも学園 漫画投稿管理',robots:{index:false,follow:false,noarchive:true}};
export default async function Page(){
 const state=await mangaStatus();
 return <main className={s.page}><header className={s.hero}><h1>私立みなも学園　漫画投稿管理</h1><p>本人限定・第2話の下書き登録</p><Link href="/admin/blog?destination=news">BS NEWS記事管理へ</Link></header>
 <section className={s.panel}><h2>漫画一覧</h2>{state.state==='draft'?<><p>第2話 ／ 下書き（一般非公開）</p><h3>{state.title}</h3><p>{state.excerpt}</p><img src="/api/admin/blog/manga/image" alt={state.alt} style={{width:'100%',maxWidth:480,height:'auto'}}/><details><summary>台本を見る</summary>{state.script.map((x,i)=><p key={i}>{x}</p>)}</details></>:state.state==='hold'?<p role="alert">途中保存または状態不一致。再登録せず確認してください。</p>:<p>登録済み漫画下書き：0件</p>}</section>
 {state.state==='empty'&&blogWritesReady()&&<MangaImportPanel/>}</main>;
}
