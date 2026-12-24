import Link from 'next/link';
import {redirect} from 'next/navigation';
import {isAdminAuthenticated} from '../admin/sync/_lib/adminAuth';
import {readPilotArticle} from '../../lib/blog/bsNewsPilotServer';
import theme from './newsTheme.module.css';
import styles from './page.module.css';
import NewsCharacterFace from './NewsCharacterFace';
export const dynamic='force-dynamic';
export default async function Page(){if(!await isAdminAuthenticated().catch(()=>false))redirect('/admin-login');const a=await readPilotArticle();const c=a?.authors.find(x=>x.character_key)?.character_key;return <main className={theme.theme}><div className={theme.shell}><header className={theme.band}><Link href="/news" className={theme.logo}><b>BoatStrikers</b><span>NEWS</span></Link></header><p style={{margin:12}}>本人限定NEWSプレビュー・公開前の下書き</p><nav className={theme.tabs}><Link href="/news" className={theme.tabOn}>編集部記事 <small>{a?1:0}</small></Link><Link href="/admin/blog?destination=news">記事管理へ</Link></nav><section className={styles.top}>{a?<><div className={styles.kicker}><span className={theme.goldMark}>下書き</span>{c&&<NewsCharacterFace character={c} size={26}/>}<span>{a.authors.map(x=>x.name).join('・')}</span></div><Link href={'/news/editorial/'+a.post.slug} className={styles.topLink}><h2>{a.document.title}</h2><p>{a.document.excerpt}</p></Link></>:<p>管理画面で記事を作成してください。</p>}</section></div></main>;}
