'use client';
import {useState} from 'react';
import Link from 'next/link';
import {kindOf,isReview,statusOf,mediaURL,formatDate,labels,filterPosts} from '../../../lib/blog/editorialDashboard.mjs';
import s from './editorialDashboard.module.css';
const kindList=['all','news','minamo','other'];
const stateList=['all','review','draft','published','scheduled','unpublished','unknown'];
function Cover({post}){
 const [failed,setFailed]=useState(false),url=mediaURL(post.cover_media_id);
 return <div className={s.cover} data-kind={kindOf(post)}>{url&&!failed?<img src={url} alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<span>画像なし・未表示</span>}</div>;
}
function ReviewCard({post,writes}){
 return <article className={s.reviewCard}>
 <Cover key={post.cover_media_id||post.id} post={post}/>
 <div className={s.cardBody}><div className={s.meta}><span className={s.kind} data-kind={kindOf(post)}>{labels[kindOf(post)]}</span><span className={s.status} data-state="review">公開待ち</span></div>
 <h3>{post.title}</h3><p className={s.muted}>掲載先：{labels[kindOf(post)]}</p><p className={s.muted}>更新 {formatDate(post.updated_at)} · {post.authors?.join('・')||'著者未設定'}</p>
 <div className={s.actions}><Link prefetch={false} className={s.primary} href={'/admin/blog/posts/'+post.id+'/preview'}>{writes?'完成品を確認':'完成品を見る'} <span aria-hidden="true">›</span></Link><Link prefetch={false} className={s.secondary} href={'/admin/blog/posts/'+post.id}>修正</Link></div></div>
 </article>;
}
export default function EditorialDashboard({posts,ready,writes,error}){
 const [kind,setKind]=useState('all'),[status,setStatus]=useState('all'),[query,setQuery]=useState('');
 const available=ready&&!error;
 const review=posts.filter(isReview),results=filterPosts(posts,{kind,status,query});
 return <div className={s.dashboard}>
 <header className={s.header}><div><p className={s.kicker}>BoatStrikers / 編集部</p><h1>投稿管理</h1></div>{writes?<Link prefetch={false} href="/admin/blog/new" className={s.primary}>＋ 新規作成</Link>:null}</header>
 {error?<p className={s.notice} role="alert">{error}</p>:!ready?<p className={s.notice}>投稿管理の接続が未設定です。</p>:!writes?<p className={s.notice}>閲覧専用：保存・公開は停止中です。</p>:null}
 {available?<><section className={s.summary} aria-label="表示中の投稿状況">
 {[[review.length,'公開待ち','review'],[posts.filter(p=>p.state==='draft').length,'下書き（公開待ち含む）','draft'],[posts.filter(p=>statusOf(p)==='published').length,'公開中','published']].map(([n,label,st])=><button key={st} aria-pressed={status===st} type="button" onClick={()=>{setKind('all');setQuery('');setStatus(st);document.getElementById('editorial-list')?.scrollIntoView({block:'start'});}}><strong>{n}</strong><span>{label}</span></button>)}
 </section>
 <section className={s.section}><div className={s.sectionHead}><h2>公開待ちの作品 <span>{review.length}</span></h2><p>完成品の確認・公開は各作品を開いてから。</p></div>
 {review.length?<div className={s.reviewGrid}>{review.map(p=><ReviewCard key={p.id} post={p} writes={writes}/>)}</div>:<p className={s.empty}>公開待ちの作品はありません。</p>}</section>
 <section id="editorial-list" className={s.section}><div className={s.sectionHead}><h2>投稿一覧</h2><span className={s.muted}>最新100件まで · {results.length}件</span></div>
 <div className={s.filters}><div className={s.tabs} aria-label="種類">{kindList.map(k=><button key={k} type="button" aria-pressed={kind===k} onClick={()=>setKind(k)}>{k==='all'?'すべて':labels[k]}</button>)}</div><div className={s.filterTools}><label className={s.search}><span>検索</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="タイトル・担当者など"/></label><label><span>状態</span><select value={status} onChange={e=>setStatus(e.target.value)}>{stateList.map(st=><option value={st} key={st}>{st==='all'?'すべての状態':labels[st]}</option>)}</select></label></div></div>
 <div className={s.list}>{results.length?results.map(p=><article className={s.listRow} key={p.id}><Cover key={p.cover_media_id||p.id} post={p}/><div className={s.rowText}><div className={s.meta}><span className={s.kind} data-kind={kindOf(p)}>{labels[kindOf(p)]}</span><span className={s.status} data-state={statusOf(p)}>{labels[statusOf(p)]}</span></div><h3>{p.title}</h3><p className={s.muted}>{p.authors?.join('・')||'著者未設定'} · {p.category||'未設定'}</p><p className={s.muted}>公開 {formatDate(p.first_published_at)} · 更新 {formatDate(p.last_published_at||p.updated_at)}</p><p className={s.muted} style={{overflowWrap:"anywhere"}}>{kindOf(p)==='minamo'?'掲載先：みなも学園':kindOf(p)==='news'?'掲載先：BS NEWS':'/'+p.slug}</p></div><div className={s.rowActions}>{kindOf(p)==='minamo'&&statusOf(p)==='published'?<Link prefetch={false} href={'/blog/articles/'+p.slug} className={s.secondary}>学園で見る</Link>:null}{kindOf(p)!=='other'&&p.state==='draft'?<Link prefetch={false} href={'/admin/blog/posts/'+p.id+'/preview'} className={s.secondary}>確認</Link>:null}<Link prefetch={false} href={'/admin/blog/posts/'+p.id} className={s.secondary}>{writes?'編集':'詳細'}</Link></div></article>):<p className={s.empty}>該当する作品はありません。</p>}</div>
 </section></>:null}
 </div>;
}
