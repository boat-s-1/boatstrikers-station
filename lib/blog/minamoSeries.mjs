import {createHash,randomUUID} from 'node:crypto';
export const START='2026-12-25',END='2027-01-23';
export const DAYS=Object.freeze(Array.from({length:30},(_,i)=>new Date(Date.UTC(2026,11,25+i)).toISOString().slice(0,10)));
export const OLD_SLUG='bs-minamo-cms-pilot-20261225-02',OLD_ID='2026-12-22-GAKUEN-01',OLD_PATH='drafts/'+OLD_SLUG+'/comic.webp',OLD_SOURCE='bs-minamo-owner-pilot-20261225';
export const SOURCE='bs-minamo-private-series-v02';
export const MAX_JSON=16384,MAX_IMAGE=3*1024*1024;
export const slot=day=>DAYS.includes(day)?'bs-minamo-cms-series-'+day.replaceAll('-',''):null;
export const mediaPath=day=>slot(day)?'drafts/'+slot(day)+'/comic.webp':null;
export const dayOf=slug=>DAYS.find(d=>slot(d)===slug)||null;
export const jstDay=(now=Date.now())=>new Date(now+9*3600000).toISOString().slice(0,10);
export const isOpen=(now=Date.now())=>DAYS.includes(jstDay(now));
// Separate intake window leaves ample midnight gap for bounded server requests.
export const isIntakeOpen=(now=Date.now())=>isOpen(now)&&new Date(now+9*3600000).getUTCHours()>=11&&new Date(now+9*3600000).getUTCHours()<=22;
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const hash=b=>createHash('sha256').update(b).digest('hex');
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const str=(s,max)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s);
const candidatePattern=/^\d{4}-\d{2}-\d{2}-GAKUEN-\d{2}$/;
function validDate(v){const x=Date.parse(v+'T00:00:00Z');return Number.isFinite(x)&&new Date(x).toISOString().slice(0,10)===v;}
export function parseManifest(raw,bytes,filename,now=Date.now()){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>MAX_JSON)fail('原稿JSONの容量を確認してください。');
 let m;try{m=JSON.parse(raw);}catch{fail('原稿JSONの形式を確認してください。');}
 const today=jstDay(now),col=m?.candidate_id?.slice?.(0,10);
 if(!exact(m,['schema','candidate_id','registration_day','title','excerpt','script','image','draft','scheduled'])||
  m.schema!=='bs-minamo-handoff/2'||!isIntakeOpen(now)||m.registration_day!==today||
  !candidatePattern.test(m.candidate_id)||!validDate(col)||col>today||Date.parse(today)-Date.parse(col)>7*86400000||m.candidate_id===OLD_ID||
  m.draft!==true||m.scheduled!==false||!str(m.title,100)||/^第\d+話/.test(m.title)||!str(m.excerpt,500)||
  !Array.isArray(m.script)||m.script.length!==4||m.script.some(x=>!str(x,500))||
  !exact(m.image,['filename','sha256','bytes','width','height','alt'])||m.image.filename!==filename||
  typeof filename!=='string'||!/^[-a-zA-Z0-9_.]+\.(png|webp)$/.test(filename)||!str(m.image.alt,300)||
  !Number.isInteger(m.image.width)||!Number.isInteger(m.image.height)||m.image.width<600||m.image.height<m.image.width*1.3||m.image.width*m.image.height>16000000||
  !bytes||bytes.length<1||bytes.length>MAX_IMAGE||m.image.bytes!==bytes.length||m.image.sha256!==hash(bytes))fail('漫画の対象日、原稿、画像、下書き条件が一致しません。');
 return m;
}
export function privatePost(p,slug){return p?.slug===slug&&p.state==='draft'&&!p.published_revision_id&&!p.scheduled_revision_id&&!p.scheduled_at;}
export function privateMedia(m,path,source){return m?.storage_path===path&&m.source===source&&m.status==='private'&&m.public_path===null;}
export function validateCatalogue(posts,media,revisions){
 const postSlugs=new Set(),paths=new Set(),candidates=new Set(),entries=[];
 for(const p of posts){
  const day=dayOf(p.slug),old=p.slug===OLD_SLUG,expected=old?OLD_PATH:mediaPath(day),source=old?OLD_SOURCE:SOURCE;
  if((!old&&!day)||!privatePost(p,p.slug)||postSlugs.has(p.slug))fail('連載の既存下書き状態が不明です。',409);
  postSlugs.add(p.slug);
  const r=revisions.find(x=>x.id===p.editing_revision_id),img=media.find(x=>x.storage_path===expected),h=r?.seo?.bs_minamo_handoff;
  if(!r||r.noindex!==true||!img||!privateMedia(img,expected,source)||r.cover?.media_id!==img.id||
    !h||!candidatePattern.test(h.candidate_id)||!validDate(h.candidate_id.slice(0,10))||candidates.has(h.candidate_id)||
    !Number.isInteger(h.episode)||!/^([a-f0-9]{64})$/.test(h.image_sha256)||
    (old?(h.episode!==2||h.candidate_id!==OLD_ID):(h.registration_day!==day||h.candidate_id===OLD_ID)))fail('漫画の既存版または画像の状態が不明です。',409);
  candidates.add(h.candidate_id);paths.add(expected);
  entries.push({slug:p.slug,day,episode:h.episode,candidate_id:h.candidate_id,image_sha256:h.image_sha256,title:r.title,excerpt:r.excerpt,alt:img.alt,media_id:img.id});
 }
 if(media.some(m=>!paths.has(m.storage_path))||paths.size!==media.length||!postSlugs.has(OLD_SLUG))fail('未完了または既存第2話の不足があります。',409);
 entries.sort((a,b)=>a.episode-b.episode);
 if(entries.some((e,i)=>e.episode!==i+2||(i>1&&e.day<=entries[i-1].day)))fail('連載の順序が不明です。',409);
 return entries;
}
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const fields=['schema_version','title','excerpt','category_id','seo','cover','noindex','author_ids','tag_ids','relations','blocks'];
function assertEditor(e,doc,version,slug){if(e?.slug!==slug||e.state!=='draft'||e.version!==version||fields.some(k=>!same(e.document?.[k],doc[k])))fail('保存結果不明。再送せず管理画面で確認してください。',409);}
export async function importSeries(input,deps,clock=Date.now){
 const m=parseManifest(input.raw,input.bytes,input.filename,clock()),day=m.registration_day,slug=slot(day),path=mediaPath(day);
 const catalog=await deps.catalogue();
 if(catalog.some(e=>e.day===day||e.candidate_id===m.candidate_id||e.image_sha256===m.image.sha256)||catalog.some(e=>e.day&&e.day>=day))fail('当日枠または候補が使用済みです。再送禁止。',409);
 const episode=catalog.length+2;
 if(episode<3||episode>32)fail('連載枠が無効です。',409);
 const doc=deps.validateDocument({schema_version:1,title:'第'+episode+'話　'+m.title,excerpt:m.excerpt,category_id:null,seo:{bs_minamo_handoff:{candidate_id:m.candidate_id,episode,registration_day:day,image_sha256:m.image.sha256,source:'Muse #24／創作漫画'}},cover:{},noindex:true,author_ids:[],tag_ids:[],relations:[],blocks:m.script.map(text=>({id:randomUUID(),type:'TEXT',data:{text}}))});
 const converted=await deps.prepareImage(input.bytes,m.image);
 await deps.assertPrivateBucket();
 if(jstDay(clock())!==day||!isIntakeOpen(clock()))fail('日付が変わりました。登録しません。',409);
 const latest=await deps.catalogue();
 if(!same(latest,catalog)||jstDay(clock())!==day||!isIntakeOpen(clock()))fail('連載の状態が変化しました。登録しません。',409);
 // Unique day slug reserves the daily slot; no overwrite or retry.
 const c=await deps.create(slug,doc);
 if(!c?.id||c.version!==1)fail('新規保存結果不明。再送禁止。',409);
 assertEditor(await deps.editor(c.id),doc,1,slug);
 const media=await deps.storeMedia(path,converted,m.image.alt);
 if(!media?.id||!privateMedia(media,path,SOURCE))fail('画像保存結果不明。再送禁止。',409);
 const final=deps.validateDocument({...doc,cover:{media_id:media.id,alt:m.image.alt}});
 await deps.save(c.id,1,final);
 assertEditor(await deps.editor(c.id),final,2,slug);
 const confirmed=await deps.catalogue();
 if(!confirmed.some(e=>e.slug===slug&&e.candidate_id===m.candidate_id&&e.episode===episode&&e.media_id===media.id))fail('再読取照合失敗。再送禁止。',409);
 return {status:'draft',slug,candidate_id:m.candidate_id,registration_day:day,episode,noindex:true,cover_verified:true};
}
