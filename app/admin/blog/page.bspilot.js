import Link from 'next/link';
import {readPilotPost} from '../../../lib/blog/bsNewsPilotServer';
import {blogWritesReady} from '../../../lib/blog/adminData';
import s from './blogAdmin.module.css';
export const dynamic='force-dynamic';
export default async function Page(){const p=await readPilotPost();return <main className={s.page}><header className={s.hero}><h1>BS NEWS 記事管理</h1><p>本人限定の接続試験・記事1件</p></header>{!blogWritesReady()&&<p className={s.notice}>検証環境の書き込み設定が無効です。</p>}{p?<Link className={s.card} href={`/admin/blog/posts/${p.id}`}>{p.title}（下書き）</Link>:<Link className={s.primary} href="/admin/blog/new?destination=news">＋ 新しい記事</Link>}<p><Link href="/news">NEWS表示を確認</Link></p></main>;}
