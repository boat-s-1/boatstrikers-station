"use client";
import {useState,useEffect} from "react";
import Link from "next/link";
import {groups,routes,oldMenu,findTools} from "./integratedNavigation.mjs";
import {mediaURL,labels} from "../../lib/blog/editorialDashboard.mjs";
import s from "./integratedAdmin.module.css";

const areaIcon={today:"⌂",posts:"▤",media:"▷",live:"◉",members:"♙",tech:"▥",research:"◇",inventory:"☷"};
const menuGroups=["today","posts","media","live","members","tech","research","inventory"];
const areaTitle=k=>k==="inventory"?"すべての機能":groups[k];
const buttonText=r=>r.parentSelection?"一覧で対象を選択 ›":"開く ›";
function ToolCard({r}){
 return <Link prefetch={false} href={r.href} className={s.toolCard}><div className={s.toolTop}><span className={s.toolIcon}>{areaIcon[r.area]}</span><strong>{r.title}</strong></div><p>{r.description}</p><span className={s.detail}>{r.access==="HOLD維持"?"HOLD維持 · ":""}{buttonText(r)}</span></Link>;
}
function Cover({post}){
 const [failed,setFailed]=useState(false),url=mediaURL(post.cover_media_id);
 return <div className={s.cover} data-kind={post.kind}>{url&&!failed?<img loading="lazy" decoding="async" src={url} alt="" onError={()=>setFailed(true)}/>:<span>画像なし・未表示</span>}</div>;
}
function PostCard({post,writes}){
 return <article className={s.postCard}><Cover post={post}/><div className={s.postBody}><div className={s.chips}><span className={s.kind} data-kind={post.kind}>{labels[post.kind]}</span><span className={s.review}>公開待ち</span></div><h3>{post.title}</h3><p className={s.meta}>{post.authors?.join("・")||"著者未設定"} · 更新 {post.updated}</p><div className={s.postActions}><Link prefetch={false} className={s.primary} href={"/admin/blog/posts/"+post.id+"/preview"}>{writes?"完成品を確認":"完成品を見る"} ›</Link><Link prefetch={false} className={s.secondary} href={"/admin/blog/posts/"+post.id}>{writes?"修正":"詳細"}</Link></div></div></article>;
}
function Quick({title,href,icon}){return <Link prefetch={false} className={s.quick} href={href}><span>{icon}</span>{title}</Link>}
function Metric({name,value,href,explain}){return <Link prefetch={false} href={href} className={s.metric}><span>{name}</span><strong>{value??"—"}{value!=null&&<small>件</small>}</strong><p>{explain}</p></Link>}
export default function IntegratedAdmin({queue,metrics,ready,available,writes,race,alerts}){
 const [area,setArea]=useState("today"),[menu,setMenu]=useState(false),[query,setQuery]=useState(""),[filter,setFilter]=useState("all"),[mode,setMode]=useState("routes");
 function go(key){setArea(key);setMenu(false);setQuery("");setFilter("all");setMode("routes");window.scrollTo({top:0,behavior:"auto"});}
 useEffect(()=>{const h=window.location.hash;if(h==="#all-tools")setArea("inventory");},[]);
 const tools=findTools(mode==="routes"?routes:oldMenu,{area:filter,query});
 const grouped=routes.filter(r=>r.area===area);
 const msg=!ready?"投稿管理が接続されていません。":!available?"投稿一覧を取得できません。時間をおいて再確認してください。":!writes?"閲覧専用：保存・公開は停止中です。":null;
 return <main className={s.shell} data-bs-integrated-admin>
  <button type="button" className={s.shade} data-open={menu} aria-label="メニューを閉じる" onClick={()=>setMenu(false)} />
  <aside className={s.sidebar} data-open={menu}><button type="button" className={s.brand} onClick={()=>go("today")}><img src="/header-logos/home.webp" alt="BoatStrikers"/><strong>運営管理</strong></button><nav aria-label="運営管理メニュー">
   {menuGroups.map((k,i)=><div key={k}>{[0,5,7].includes(i)&&<p className={s.navLabel}>{i===0?"毎日の運営":i===5?"専門管理":"既存資産"}</p>}<button className={s.navButton} type="button" data-active={area===k} aria-current={area===k?"page":undefined} onClick={()=>go(k)}><b aria-hidden="true">{areaIcon[k]}</b>{areaTitle(k)}{k==="posts"&&metrics?.review>0&&<small>{metrics.review}</small>}</button></div>)}
  </nav><div className={s.sideFoot}>管理者専用<br/><Link prefetch={false} href="/">公開サイトを見る ›</Link></div></aside>
  <div className={s.main}>
    <header className={s.topbar}><div><button className={s.hamburger} type="button" aria-expanded={menu} aria-label="管理メニュー" onClick={()=>setMenu(!menu)}>☰</button><span>管理画面 / </span><strong>{areaTitle(area)}</strong></div><button type="button" className={s.searchLaunch} aria-label="機能を検索" onClick={()=>go("inventory")}>⌕ 機能を検索</button></header>
    <div className={s.content}>
      <div className={s.heading}><div><h1>{areaTitle(area)}</h1><p>{area==="today"?"投稿確認とサイト運営を、ここから。":area==="inventory"?"既存画面・旧メニューの全入口": "既存の機能は下の入口から開きます。"}</p></div>{writes&&["today","posts"].includes(area)&&<Link prefetch={false} className={s.primary} href="/admin/blog/new">＋ 新規作成</Link>}</div>
      {area==="today"?<>
       {msg&&<p className={s.notice} role="status">{msg}</p>}
       <div className={s.metrics} id="today"><Metric name="公開待ち" value={metrics?.review} href="/admin/blog" explain="取得範囲の公開待ち"/><Metric name="その他の下書き" value={metrics?.draft} href="/admin/blog" explain="公開待ち以外"/><Metric name="公開中" value={metrics?.published} href="/admin/blog" explain="最新100件まで"/></div>
       <div className={s.dashboardGrid}><section className={s.panel}><div className={s.panelHead}><h2>公開待ち <span>{metrics?.review??"—"}件</span></h2><Link prefetch={false} href="/admin/blog">投稿管理へ ›</Link></div>{available?(queue.length?<div className={s.queue}>{queue.map(p=><PostCard key={p.id+"-"+(p.cover_media_id||"")} post={p} writes={writes}/>)}</div>:<p className={s.empty}>取得範囲に公開待ちの作品はありません。</p>):<p className={s.empty}>投稿状態は未取得です。</p>}{queue.length>0&&<p className={s.panelFoot}>最大4件を表示。全記事は投稿管理へ。</p>}</section>
       <section className={s.panel}><div className={s.panelHead}><h2>メディア制作の流れ</h2></div><div className={s.workflow}>{[["Muse","情報収集・原稿案"],["ChatGPT","事実確認・画像制作"],["Claude Code","非公開下書き登録"],["本人","完成品の確認・公開判断"]].map(([t,d],i)=><div className={s.step} key={t}><b>{["↓","✓","↓","✓"][i]}</b><div><strong>{t}</strong><p>{d}</p></div></div>)}</div><p className={s.workflowNote}>日次ジョブの最新実績はこの画面では未取得。投稿一覧は現在の保存状態を表示します。</p></section></div>
       <section className={s.panel} id="quick"><div className={s.panelHead}><h2>よく使う機能</h2></div><div className={s.quickGrid}><Quick title="BS LIVE" href="/admin/live" icon="◉"/><Quick title="予想新聞" href="/admin/newspaper" icon="▤"/><Quick title="一果センセー・研究書" href="/admin/ichika-books" icon="▤"/><Quick title="SNS投稿候補" href="/admin/editorial/x" icon="▷"/><Quick title="番組表・予定" href="/admin/schedule" icon="▦"/><Quick title="会員管理" href="/admin/members" icon="♙"/><Quick title="同期管理" href="/admin/sync" icon="▥"/></div></section>
       <section className={s.panel}><div className={s.panelHead}><h2>今日のデータ状況</h2><Link prefetch={false} href="/admin/sync">同期管理 ›</Link></div><div className={s.raceGrid}>{[["開催",race?.events],["AI予想",race?.predictions],["理論成立",race?.theories],["結果同期",race?.results]].map(([t,n])=><div key={t}><span>{t}</span><strong>{n??"—"}</strong></div>)}</div><div className={s.panelFoot}>AutoSync {race?.auto||"未取得"} · 最終成功 {race?.last||"—"} · Heartbeat {race?.heartbeat||"—"} · AI的中 {race?.hits??"—"}{race?.mode?" · "+race.mode:""}</div></section>
       <section className={s.panel} id="attention"><div className={s.panelHead}><h2>要対応</h2><Link prefetch={false} href="/admin/alerts">アラート管理 ›</Link></div><div className={s.alerts}>{alerts===null?<p className={s.empty}>状態未取得</p>:alerts.length?alerts.map((a,i)=>a.href?<Link prefetch={false} key={i} href={a.href}><strong>{a.icon} {a.title}</strong><span>{a.text}</span></Link>:<div key={i}><strong>{a.icon} {a.title}</strong><span>{a.text}</span></div>):<p className={s.empty}>現在の取得範囲に要対応通知はありません。</p>}</div></section>
       <section className={s.panel} id="notifications"><div className={s.panelHead}><h2>通知・展示データ</h2></div><div className={s.quickGrid}><Quick title="アラート管理" href="/admin/alerts" icon="◉"/><Quick title="展示収集状況" href="/admin/alerts/collection" icon="▥"/><Quick title="展示データ診断" href="/admin/alerts/exhibition" icon="◇"/></div></section>
      </>:area==="inventory"?<section id="all-tools"><div className={s.filterBox}><div className={s.switches}><button type="button" data-active={mode==="routes"} onClick={()=>setMode("routes")}>全66画面</button><button type="button" data-active={mode==="aliases"} onClick={()=>setMode("aliases")}>旧37メニュー</button></div><div className={s.searchFilters}><input type="search" aria-label="機能検索" value={query} onChange={e=>setQuery(e.target.value)} placeholder="機能名・URL・用途で検索"/><select aria-label="分類" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">すべての分類</option>{Object.entries(groups).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div><p className={s.meta}>{tools.length}件 · 実動作・権限の条件は各既存機能を維持</p></div><div className={s.toolGrid}>{tools.map((r,i)=><ToolCard r={r} key={r.path+"-"+i}/>)}</div>{!tools.length&&<p className={s.empty}>該当する機能はありません。</p>}</section>:<>
       {area==="posts"&&<section className={s.panel}><div className={s.panelHead}><h2>BS NEWS・みなも学園</h2><Link prefetch={false} href="/admin/blog" className={s.primary}>投稿管理を開く ›</Link></div>{msg&&<p className={s.notice}>{msg}</p>}</section>}
       {area==="live"&&<p className={s.notice}>既存のBS LIVE配信・コメント管理画面を利用します。</p>}
       {["tech","research"].includes(area)&&<p className={s.notice}>既存の権限条件・HOLDを維持。未承認の取得・学習・外部通信・再実行は行わないでください。</p>}
       <div className={s.toolGrid}>{grouped.map(r=><ToolCard key={r.path} r={r}/>)}</div>
      </>}
      <footer className={s.footer}><Link prefetch={false} href="/">公開サイトを見る ›</Link><button type="button" onClick={()=>go("inventory")}>既存全機能へ ›</button><Link prefetch={false} href="/ai-results">公開成績を見る ›</Link></footer>
    </div>
  </div>
 </main>;
}
