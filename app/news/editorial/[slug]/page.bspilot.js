import Link from 'next/link';
import {redirect,notFound} from 'next/navigation';
import {isAdminAuthenticated} from '../../../admin/sync/_lib/adminAuth';
import {readPilotArticle} from '../../../../lib/blog/bsNewsPilotServer';
import {PILOT_SLUG} from '../../../../lib/blog/bsNewsPilot.mjs';
import {ArticleBlocks} from '../../../blog/ArticleBlocks';
import theme from '../../newsTheme.module.css';
import styles from '../../[id]/detail.module.css';
export const dynamic='force-dynamic';
export const metadata={title:'BS NEWS 本人限定プレビュー',robots:{index:false,follow:false}};
export default async function Page({params}){if(!await isAdminAuthenticated().catch(()=>false))redirect('/admin-login');const {slug}=await params;if(slug!==PILOT_SLUG)notFound();const a=await readPilotArticle();if(!a)notFound();return <main className={theme.theme}><div className={theme.shell}><header className={theme.band}><Link href="/news" className={theme.logo}><b>BoatStrikers</b><span>NEWS</span></Link></header><article className={styles.article}><div className={styles.kicker}>本人限定・公開前の下書き</div><h1>{a.document.title}</h1><div className={styles.kicker}>{a.authors.map(x=>x.name).join('・')}</div><div className={styles.lead}><p>{a.document.excerpt}</p></div><div className={styles.bodyContent}><ArticleBlocks blocks={a.document.blocks} media={{}} relatedPosts={[]}/></div></article><Link href="/news">‹ NEWS一覧</Link></div></main>;}
