import Link from 'next/link';
import NewsHandoffPanel from './NewsHandoffPanel';
import {readPilotPosts} from '../../../lib/blog/bsNewsPilotServer';
import {PILOT_SLUGS} from '../../../lib/blog/bsNewsPilot.mjs';
import {blogWritesReady} from '../../../lib/blog/adminData';
import s from './blogAdmin.module.css';
export const dynamic='force-dynamic';
export default async function Page(){const posts=await readPilotPosts(),next=PILOT_SLUGS.find(slug=>!posts.some(p=>p.slug===slug)),writable=blogWritesReady();return <main className={s.page}><header className={s.hero}><h1>BS NEWS 記事管理</h1><p>本人限定の接続試験・{posts.length}/{PILOT_SLUGS.length}件</p></header>{!writable&&<p className={s.notice}>検証環境の書き込み設定が無効です。</p>}{next&&writable&&<Link className={s.primary} href="/admin/blog/new?destination=news">＋ 新しい記事</Link>}<NewsHandoffPanel posts={posts.map(p=>({id:p.id,slug:p.slug,title:p.title}))} capacity={Boolean(next&&writable)} allowImport={Boolean(next==="bs-news-cms-pilot-20261224-09"&&writable)}/><div className={s.list}>{posts.map(p=><Link key={p.id} className={s.card} href={`/admin/blog/posts/${p.id}`}>{p.title}（下書き）</Link>)}</div><p><Link href="/news">NEWS表示を確認</Link></p></main>;}
