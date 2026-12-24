import Link from 'next/link';
import NewsHandoffPanel from './NewsHandoffPanel';
import {readPilotPosts} from '../../../lib/blog/bsNewsPilotServer';
import {DAILY_SLUGS,hasDailyCapacity,jstDay} from '../../../lib/blog/bsNewsPilot.mjs';
import {blogWritesReady} from '../../../lib/blog/adminData';
import s from './blogAdmin.module.css';
export const dynamic='force-dynamic';
export default async function Page(){const posts=await readPilotPosts(),writable=blogWritesReady(),capacity=writable&&hasDailyCapacity(posts),daily=posts.filter(p=>DAILY_SLUGS.includes(p.slug)).length;return <main className={s.page}><header className={s.hero}><h1>BS NEWS 記事管理</h1><p>本人限定・既存9件＋日次下書き {daily}/30件（合計 {posts.length}件）</p></header>{!writable&&<p className={s.notice}>検証環境の書き込み設定が無効です。</p>}<p>日次枠：{jstDay()}（JST） ／ {capacity?'本日登録可能':'本日の新規登録は停止中'}</p><NewsHandoffPanel posts={posts.map(p=>({id:p.id,slug:p.slug,title:p.title}))} capacity={capacity} allowImport={true}/><div className={s.list}>{posts.map(p=><Link key={p.id} className={s.card} href={`/admin/blog/posts/${p.id}`}>{p.title}（下書き）</Link>)}</div><p><Link href="/admin/blog/manga">みなも学園 漫画投稿管理 →</Link></p><p><Link href="/news">NEWS表示を確認</Link></p></main>;}

