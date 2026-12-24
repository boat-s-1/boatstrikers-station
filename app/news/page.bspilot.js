import Link from 'next/link';
import {redirect} from 'next/navigation';
import {isAdminAuthenticated} from '../admin/sync/_lib/adminAuth';
import {readPilotArticle} from '../../lib/blog/bsNewsPilotServer';
import {PilotNewsFrame,CasterAside,Cover,ArticleMeta,sections,articleMatches} from './PilotNewsFrame';
import s from './pilotDesign.module.css';
export const dynamic='force-dynamic';
export default async function Page({searchParams}){if(!await isAdminAuthenticated().catch(()=>false))redirect('/admin-login');const p=await searchParams||{},cat=sections.includes(p.category)?p.category:'トップ',author=['ichika','kiina','hatsune'].includes(p.author)?p.author:'',q=typeof p.q==='string'?p.q.trim().slice(0,100):'';const a=await readPilotArticle();const matches=articleMatches(a,cat,author,q);return <PilotNewsFrame cat={cat} author={author} q={q}><div className={s.grid}><section><h1 className={s.headline}>{q?'検索結果':cat==='トップ'?'最新記事':cat}</h1>{matches?<Link href={'/news/editorial/'+a.post.slug} className={s.lead}><Cover a={a}/><ArticleMeta a={a}/><h2>{a.document.title}</h2><p>{a.document.excerpt}</p></Link>:<p className={s.empty}>{a?'該当する記事はありません。':'記事管理から記事を作成してください。'}</p>}</section><CasterAside cat={cat} author={author} q={q}/></div></PilotNewsFrame>;}
