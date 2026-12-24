import {createHash,randomUUID} from 'node:crypto';
export const SLOT='bs-minamo-cms-pilot-20261225-02';
export const CANDIDATE='2026-12-22-GAKUEN-01';
export const PATH='drafts/'+SLOT+'/comic.webp';
export const SOURCE='bs-minamo-owner-pilot-20261225';
export const MAX_IMAGE=3*1024*1024, MAX_JSON=16384;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const string=(s,max)=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=max;
export function parseManifest(raw,bytes,filename){
 if(typeof raw!=='string'||Buffer.byteLength(raw)>MAX_JSON)fail('原稿JSONの容量を確認してください。');
 let m;try{m=JSON.parse(raw);}catch{fail('原稿JSONの形式を確認してください。');}
 if(!exact(m,['schema','candidate_id','episode','title','excerpt','script','image','draft','scheduled'])||
  m.schema!=='bs-minamo-handoff/1'||m.candidate_id!==CANDIDATE||m.episode!==2||m.draft!==true||m.scheduled!==false||
  !string(m.title,120)||!string(m.excerpt,500)||!Array.isArray(m.script)||m.script.length!==4||m.script.some(x=>!string(x,500))||
  !exact(m.image,['filename','sha256','bytes','width','height','alt'])||m.image.filename!==filename||
  !/^[-a-zA-Z0-9_.]+\.(png|webp)$/.test(filename)||!string(m.image.alt,300)||
  !Number.isInteger(m.image.width)||!Number.isInteger(m.image.height)||m.image.width<600||m.image.height<m.image.width*1.3||m.image.width*m.image.height>16000000||
  !bytes||bytes.length<1||bytes.length>MAX_IMAGE||m.image.bytes!==bytes.length||m.image.sha256!==sha(bytes))fail('漫画の対象、寸法、公開状態、固定画像の照合に失敗しました。');
 return m;
}
export function documentFor(m){
 return {schema_version:1,title:m.title,excerpt:m.excerpt,category_id:null,seo:{bs_minamo_handoff:{candidate_id:CANDIDATE,episode:2,image_sha256:m.image.sha256,source:'Muse #24／創作漫画'}},cover:{},noindex:true,author_ids:[],tag_ids:[],relations:[],blocks:m.script.map(text=>({id:randomUUID(),type:'TEXT',data:{text}}))};
}
export function isPrivateDraft(p){return p?.slug===SLOT&&p.state==='draft'&&!p.published_revision_id&&!p.scheduled_revision_id&&!p.scheduled_at;}
export function isPrivateMedia(r){return r?.storage_path===PATH&&r.source===SOURCE&&r.status==='private'&&r.public_path===null;}
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const fields=['schema_version','title','excerpt','category_id','seo','cover','noindex','author_ids','tag_ids','relations','blocks'];
function assertEditor(e,doc,version){if(e?.slug!==SLOT||e.state!=='draft'||e.version!==version||fields.some(k=>!same(e.document?.[k],doc[k])))fail('下書きの保存結果が不明です。再送せず管理画面で確認してください。',409);}
export async function importManga({raw,bytes,filename},deps){
 const m=parseManifest(raw,bytes,filename);
 if(await deps.readPost()||await deps.readMedia())fail('登録枠使用済み、または途中保存が存在します。上書き・再送は行いません。',409);
 const doc=deps.validateDocument(documentFor(m));
 const converted=await deps.prepareImage(bytes,m.image);
 await deps.assertPrivateBucket();
 // Unique slug reserves one slot. No overwrite, release, scheduled, delete, or automatic retry.
 const c=await deps.create(SLOT,doc);
 if(!c?.id||c.version!==1)fail('下書き作成結果が不明です。再送禁止。',409);
 assertEditor(await deps.editor(c.id),doc,1);
 const media=await deps.storeMedia(converted,m.image.alt);
 if(!media?.id||!isPrivateMedia(media))fail('非公開画像が確認できません。再送禁止。',409);
 const final=deps.validateDocument({...doc,cover:{media_id:media.id,alt:m.image.alt}});
 await deps.save(c.id,1,final);
 assertEditor(await deps.editor(c.id),final,2);
 const post=await deps.readPost(),stored=await deps.readMedia();
 if(!isPrivateDraft(post)||post.id!==c.id||!isPrivateMedia(stored)||stored.id!==media.id)fail('DB再読取結果の照合失敗。再送禁止。',409);
 return {status:'draft',slug:SLOT,candidate_id:CANDIDATE,episode:2,noindex:true,cover_verified:true};
}
