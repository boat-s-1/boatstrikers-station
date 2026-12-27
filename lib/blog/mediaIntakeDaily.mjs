import {randomUUID} from 'node:crypto';
import {FIRST,sha256} from './mediaIntakeAuth.mjs';
import {dailySlug,dailyOpen,releaseSlug} from './mediaDailyPolicy.mjs';
import {prepareNews,prepareManga} from './mediaProductionDraft.mjs';
import {normalizedTitle} from './newsHandoff.mjs';
import {registerPrepared} from './mediaIntakeFirst.mjs';
const fail=m=>{throw Object.assign(Error(m),{status:409});};
const SHA=/^[0-9a-f]{64}$/;
export function checkHistory(rows,input,prepared){
 if(!Array.isArray(rows)||rows.length>56)fail('既存登録履歴が未確定です。');
 const seen=new Set(),episodes=[];
 for(const r of rows){
  const h=r.handoff;
  if(!h||r.slug!==releaseSlug(h)||!SHA.test(h.source_sha256)||!SHA.test(h.image_sha256)||
   !r.complete||seen.has(h.candidate_id)||(!h.registration_day&&(FIRST[h.kind]?.candidate!==h.candidate_id||FIRST[h.kind]?.manifest!==h.source_sha256)))fail('既存成果の保存状態が未確定です。');
  seen.add(h.candidate_id);
  if(h.kind==='minamo')episodes.push(h.episode);
  if(h.registration_day&&h.registration_day>input.registration_day)fail('日付順序異常。');
  if(r.slug===dailySlug(input.kind,input.registration_day))fail('当日枠使用済み。再送禁止。');
  if(prepared&&(h.candidate_id===prepared.candidate_id||h.source_sha256===sha256(input.raw)||h.image_sha256===prepared.image.source_sha256||
    (h.kind===input.kind&&normalizedTitle(r.title.replace(/^第\d+話　/,''))===normalizedTitle(prepared.document.title.replace(/^第\d+話　/,'')))))fail('既存候補・画像・題名と重複。');
 }
 if(!Object.keys(FIRST).every(k=>rows.some(r=>r.handoff?.candidate_id===FIRST[k].candidate)))fail('初回登録確認不足。');
 episodes.sort((a,b)=>a-b);
 if(episodes.length<1||episodes.some((n,i)=>n!==i+2))fail('連載番号の連続性が未確定。');
 if(input.kind==='news'&&rows.some(r=>r.slug===dailySlug('minamo',input.registration_day)))fail('漫画開始後のNEWS再開禁止。');
 if(input.kind==='minamo'){
  const news=rows.find(r=>r.slug===dailySlug('news',input.registration_day));
  if(input.news_status==='NEWS_SAVED'?!news:!!news)fail('NEWS終了条件不一致。');
 }
 return episodes.length+2;
}
export async function registerDaily(input,deps){
 const clock=deps.clock||Date.now;
 const check=()=>{if(!dailyOpen(input.kind,input.registration_day,clock()))fail('日次登録時間外。');};
 check();
 const history=await deps.history();
 const next=checkHistory(history,input);
 let identity;
 const prepare=async(i,{catalogue,mediaId=randomUUID()})=>{
  check();
  const args={...i,catalogue,mediaId,now:clock()};
  const d=i.kind==='news'?await prepareNews(args):prepareManga({...args,episode:next});
  d.slug=dailySlug(i.kind,i.registration_day);
  d.document.seo.bs_media_release.registration_day=i.registration_day;
  checkHistory(history,i,d);
  identity=JSON.stringify(history);
  return d;
 };
 const answer=await registerPrepared(input,{...deps,beforeCreate:async d=>{
   check();
   const latest=await deps.history();
   checkHistory(latest,input,d);
   if(JSON.stringify(latest)!==identity)fail('登録状態の変化。再送禁止。');
   check();
 }},prepare);
 return {...answer,registration_day:input.registration_day,...(input.kind==='minamo'?{episode:next}:{})};
}
