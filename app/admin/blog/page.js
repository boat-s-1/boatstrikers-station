import Link from 'next/link';
import {notFound} from 'next/navigation';
import {isAdminAuthenticated} from '../sync/_lib/adminAuth';
import {adminPosts, blogAdminReady, blogWritesReady} from '../../../lib/blog/adminData';
import EditorialDashboard from './EditorialDashboard';
import s from './blogAdmin.module.css';
export const dynamic='force-dynamic';
export const metadata={title:'投稿管理 | BoatStrikers',robots:{index:false,follow:false}};
export default async function BlogAdminPage(){
 if(!await isAdminAuthenticated())notFound();
 const ready=blogAdminReady(),writes=blogWritesReady();let posts=[],error='';
 if(ready)try{posts=await adminPosts();}catch{error='記事を取得できませんでした。時間をおいて再読み込みしてください。';}
 return <main className={s.page}>
  <EditorialDashboard posts={posts} ready={ready} writes={writes} error={error}/>
  {process.env.VERCEL_ENV==='preview'?<p className={s.footnote}><Link prefetch={false} href="/blog/preview/dialogue-editor">Preview専用：会話シーン編集をiPhoneで試す →</Link></p>:null}
 </main>;
}
