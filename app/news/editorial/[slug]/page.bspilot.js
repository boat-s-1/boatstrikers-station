import Link from 'next/link';
import {redirect,notFound} from 'next/navigation';
import {isAdminAuthenticated} from '../../../admin/sync/_lib/adminAuth';
import {readPilotArticle} from '../../../../lib/blog/bsNewsPilotServer';
import {isPilotSlug} from '../../../../lib/blog/bsNewsPilot.mjs';
import {ArticleBlocks} from '../../../blog/ArticleBlocks';
import {PilotNewsFrame,ArticleMeta,Cover,sectionFor} from '../../PilotNewsFrame';
import s from '../../pilotDesign.module.css';
export const dynamic='force-dynamic';
export const metadata={title:'BS NEWS 本人限定プレビュー',robots:{index:false,follow:false}};
export default async function Page({params}){if(!await isAdminAuthenticated().catch(()=>false))redirect('/admin-login');const {slug}=await params;if(!isPilotSlug(slug))notFound();const a=await readPilotArticle(slug);if(!a)notFound();return <PilotNewsFrame cat={sectionFor(a)}><article className={s.article}><Link href="/news" className={s.back}>‹ NEWS一覧</Link><h1 className={s.articleTitle}>{a.document.title}</h1><ArticleMeta a={a}/><Cover a={a} detail/><div className={s.articleBody}><p className={s.excerpt}>{a.document.excerpt}</p><ArticleBlocks blocks={a.document.blocks} media={{}} relatedPosts={[]}/></div></article></PilotNewsFrame>;}
