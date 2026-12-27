import {dailySlug,DAILY_DATES} from './bsNewsPilot.mjs';
/* NEWS handoff: data only. No network, credentials, publish or write operations. */
export const HANDOFF_SCHEMA='bs-news-handoff/1';
export const MAX_JSON_BYTES=256*1024, MAX_COVER_BYTES=2*1024*1024;
const authors=new Set(['一果','初音','キイナ','BoatStrikers編集部']);
const categories=new Set(['初心者','イン逃げ','女子戦','穴・5アタマ','ニュース','コラム','漫画・読み物','BoatStrikers DATA LAB','24場攻略','選手','24場の魅力','24場の基本','キャラクター']);
const idPattern=/^(?:week1-day[1-7]|\d{4}-\d{2}-\d{2}-NEWS-\d{2,3})$/;
const sha=/^[0-9a-f]{64}$/;
const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
const keys=(o,allowed)=>object(o)&&Object.keys(o).every(k=>allowed.includes(k));
const str=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v);
const fail=m=>{throw new Error(m);};
function validDate(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().startsWith(v);}
function link(v){try{const u=new URL(v);return str(v,2000)&&u.protocol==='https:'&&!u.username&&!u.password&&!/\s/.test(v)}catch{return false}}
export function normalizedTitle(t){return String(t??'').replace(/^【接続試験】\s*/,'').normalize('NFKC').replace(/\s+/g,'').toLowerCase();}
export function parseNewsHandoff(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_JSON_BYTES)fail('JSONは256KB以下にしてください。');
 let j;try{j=JSON.parse(raw)}catch{fail('JSON形式を確認してください。')}
 if(!keys(j,['schema','draft','scheduled','items'])||j.schema!==HANDOFF_SCHEMA||j.draft!==true||j.scheduled!==false||!Array.isArray(j.items)||j.items.length<1||j.items.length>7)fail('非公開下書きの受け渡し形式ではありません。');
 const seen=new Set(),titles=new Set();
 for(const p of j.items){
   if(!keys(p,['candidate_id','kind','title','excerpt','body','author','category','sources','cover','input_sha256'])||typeof p.candidate_id!=='string'||!idPattern.test(p.candidate_id)||(!p.candidate_id.startsWith('week1-')&&!validDate(p.candidate_id.slice(0,10)))||!['reference','news'].includes(p.kind)||!str(p.title,190)||p.title.startsWith('【接続試験】')||!str(p.excerpt,2000)||!str(p.body,20000)||!authors.has(p.author)||!categories.has(p.category)||typeof p.input_sha256!=='string'||!sha.test(p.input_sha256))fail('記事項目・ID・担当・カテゴリーを確認してください。');
   if(seen.has(p.candidate_id)||titles.has(normalizedTitle(p.title)))fail('同じ候補IDまたは見出しが重複しています。');
   seen.add(p.candidate_id);titles.add(normalizedTitle(p.title));
   if(!Array.isArray(p.sources)||p.sources.length<1||p.sources.length>10||p.sources.some(s=>!keys(s,['label','url','date'])||!str(s.label,500)||!(s.url===null||link(s.url))||!(s.date===null||validDate(s.date))))fail('出典の形式を確認してください。');
   if(p.kind==='news'&&p.sources.some(s=>!s.url||!s.date))fail('ニュース記事にはHTTPS出典と日付が必要です。');
   const c=p.cover;
   if(!keys(c,['filename','sha256','bytes','width','height','alt','reference'])||!str(c.filename,100)||!/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.png$/.test(c.filename)||c.filename.includes('..')||typeof c.sha256!=='string'||!sha.test(c.sha256)||!Number.isSafeInteger(c.bytes)||c.bytes<33||c.bytes>MAX_COVER_BYTES||c.width!==1200||c.height!==675||!str(c.alt,500)||!str(c.reference,500))fail('画像は固定PNG（1200×675、2MB以下）の参照情報が必要です。');
 }
 return j.items;
}
export function matchExisting(p,posts){
 // The original week-one IDs were never stored as IDs in v0.5; the known mapping is explicit.
 const legacy={'week1-day1':'02','week1-day2':'01','week1-day3':'03','week1-day4':'04','week1-day5':'05','week1-day6':'06','week1-day7':'07','2026-12-23-NEWS-02':'08','2026-12-22-NEWS-01':'09'};
 const mapped=legacy[p.candidate_id]&&'bs-news-cms-pilot-20261224-'+legacy[p.candidate_id];
 const day=p.candidate_id?.slice(0,10);
 const daily=DAILY_DATES.includes(day)?dailySlug(day):null;
 return posts.find(x=>(mapped&&x.slug===mapped)||(daily&&x.slug===daily)||normalizedTitle(x.title)===normalizedTitle(p.title))||null;
}
export async function verifyCover(p,bytes){
 const a=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 if(a.byteLength!==p.cover.bytes)fail('画像容量が受け渡し情報と一致しません。');
 const sig=[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82];
 if(a.length<33||sig.some((n,i)=>a[i]!==n))fail('PNGヘッダーを確認できません。');
 const dv=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(dv.getUint32(16)!==1200||dv.getUint32(20)!==675)fail('画像寸法が一致しません。');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==p.cover.sha256)fail('画像SHA-256が一致しません。');
 return {bytes:a.byteLength,sha256:hash,width:1200,height:675};
}
export function editorDocument(p,catalogue,uuid=()=>crypto.randomUUID()){
 const a=catalogue.authors.filter(x=>x.name===p.author),c=catalogue.categories.filter(x=>x.name===p.category);
 if(a.length!==1||c.length!==1)fail('既存CMSの著者またはカテゴリーと一意に対応しません。');
 const sourceText=p.sources.map(s=>s.label+(s.date?'（'+s.date+'）':'')+(s.url?' '+s.url:'')).join('\n');
 return {schema_version:1,title:'【接続試験】'+p.title,excerpt:p.excerpt,category_id:c[0].id,seo:{},cover:{},noindex:true,author_ids:[a[0].id],tag_ids:[],relations:[],blocks:[
 {id:uuid(),type:'TEXT',data:{text:p.body}},
 {id:uuid(),type:'HEADING',data:{level:2,text:'出典・参考資料'}},
 {id:uuid(),type:'TEXT',data:{text:sourceText}}
 ]};
}
