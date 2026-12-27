import {randomUUID} from 'node:crypto';
import {prepareNews} from './mediaProductionDraft.mjs';
import {parseManifest as parseOldManga} from './minamoDraft.mjs';
import {FIRST,sha256} from './mediaIntakeAuth.mjs';
import {jstDay} from './minamoSeries.mjs';
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const select=(rows,name)=>{const m=rows.filter(r=>r.active&&r.name===name&&UUID.test(r.id));if(m.length!==1)fail('分類または著者が未確定です。');return m[0].id;};
export async function prepareFirst(input,{catalogue,mediaId=randomUUID(),now=Date.now()}){
 if(!Object.hasOwn(FIRST,input.kind)||sha256(input.raw)!==FIRST[input.kind].manifest||!UUID.test(mediaId))fail('固定原稿条件不一致');
 const day=jstDay(now);
 // First import = exact previously verified archive; not a new daily candidate.
 // The source date is checked using the approved immutable archive date.
 if(input.kind==='news'){
  const a=await prepareNews({...input,catalogue,mediaId,now:Date.parse('2026-12-27T18:00:00+09:00')});
  return {...a,storage_path:'drafts/'+day+'/'+mediaId+'.webp'};
 }
 const m=parseOldManga(input.raw,input.bytes,input.filename);
 const photo={source_sha256:m.image.sha256,alt:m.image.alt,width:m.image.width,height:m.image.height};
 const slug='bs-minamo-release-'+m.candidate_id.toLowerCase();
 const doc={schema_version:1,title:m.title,excerpt:m.excerpt,category_id:select(catalogue.categories,'漫画・読み物'),seo:{bs_media_release:{kind:'minamo',candidate_id:m.candidate_id,source_sha256:sha256(input.raw),image_sha256:m.image.sha256,episode:2}},cover:{media_id:mediaId,alt:m.image.alt},noindex:true,author_ids:[select(catalogue.authors,'BoatStrikers編集部')],tag_ids:[],relations:[],blocks:m.script.map(text=>({id:randomUUID(),type:'TEXT',data:{text}}))};
 return {slug,kind:'minamo',candidate_id:m.candidate_id,state:'draft',scheduled:false,storage_path:'drafts/'+day+'/'+mediaId+'.webp',image:photo,document:doc};
}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const fields=['schema_version','title','excerpt','category_id','seo','cover','noindex','author_ids','tag_ids','relations','blocks'];
export async function registerPrepared(input,deps,prepare=prepareFirst){
 const catalogue=await deps.catalogue();
 const d=await prepare(input,{catalogue,now:deps.now?.()??Date.now()});
 if(await deps.exists(d.slug))fail('登録済みまたは途中保存です。再送しないでください。');
 const image=await deps.convert(input.bytes,d.image);
 await deps.checkBucket();
 const initial=deps.validate({...d.document,cover:{}});
 const final=deps.validate(d.document);
 if(deps.beforeCreate)await deps.beforeCreate(d);
 const c=await deps.create(d.slug,initial); // unique slug reserves single approved job
 if(!c?.id||c.version!==1)fail('登録結果不明。再送禁止。');
 const first=await deps.editor(c.id);
 if(first.slug!==d.slug||first.state!=='draft'||first.version!==1||fields.some(k=>!equal(first.document?.[k],initial[k])))fail('原稿保存結果不明。再送禁止。');
 await deps.store(d.storage_path,final.cover.media_id,image,d.image.alt);
 await deps.save(c.id,1,final);
 const end=await deps.editor(c.id);
 if(end.slug!==d.slug||end.state!=='draft'||end.version!==2||fields.some(k=>!equal(end.document?.[k],final[k])))fail('下書き照合不一致。再送禁止。');
 await deps.confirm(d,c.id,image);
 return {status:'draft',slug:d.slug,candidate_id:d.candidate_id,cover_verified:true,noindex:true};
}

export const registerFirst=(input,deps)=>registerPrepared(input,deps);
