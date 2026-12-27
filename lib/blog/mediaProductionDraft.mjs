import {releaseSlug} from './mediaDailyPolicy.mjs';
// Offline preparation boundary. Existing authenticated server must supply trusted
// production catalogue, current clock, fixed handoff, verified image conversion,
// and a server-generated media ID. No DB, network, publish, or credentials here.
import {createHash,randomUUID} from 'node:crypto';
import {parseNewsHandoff,verifyCover,editorDocument} from './newsHandoff.mjs';
import {parseManifest,jstDay} from './minamoSeries.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA=/^[0-9a-f]{64}$/;
const fail=m=>{throw Object.assign(new Error(m),{status:400});};
const hash=x=>createHash('sha256').update(x).digest('hex');
const freshId=x=>{if(!UUID.test(x))fail('画像IDが不正です');return x};
function choose(rows,name){const m=rows.filter(r=>r.active===true&&r.name===name&&UUID.test(r.id));if(m.length!==1)fail('本番の有効な分類・著者を一意に確認できません');return m[0].id;}
function finish(kind,candidate,doc,source,image,mediaId,day){
 const slug='bs-'+kind+'-release-'+candidate.toLowerCase();
 if(!/^bs-(news|minamo)-release-\d{4}-\d{2}-\d{2}-(news-\d{2,3}|gakuen-\d{2})$/.test(slug))fail('候補ID不正');
 // Existing production /api/blog/media loader accepts this storage path pattern.
 const storage_path='drafts/'+day+'/'+freshId(mediaId)+'.webp';
 return {slug,kind,candidate_id:candidate,state:'draft',scheduled:false,storage_path,
  image:{source_sha256:image.sha256,alt:image.alt,width:image.width,height:image.height},
  document:{...doc,noindex:true,seo:{...doc.seo,bs_media_release:{kind,candidate_id:candidate,source_sha256:source,image_sha256:image.sha256,...(kind==='minamo'?{episode:doc.seo.episode}: {})}},cover:{media_id:mediaId,alt:image.alt}}};
}
export async function prepareNews({raw,bytes,filename,catalogue,mediaId,now=Date.now(),uuid=randomUUID}){
 const arr=parseNewsHandoff(raw);
 if(arr.length!==1||arr[0].kind!=='news')fail('NEWSは完成原稿1件のみ');
 const p=arr[0],day=jstDay(now);
 if(!/^\d{4}-\d{2}-\d{2}-NEWS-\d{2,3}$/.test(p.candidate_id)||p.candidate_id.slice(0,10)!==day||p.cover.filename!==filename)fail('当日候補と画像名を確認してください');
 await verifyCover(p,bytes);
 const doc=editorDocument(p,{authors:catalogue.authors.filter(x=>x.active===true),categories:catalogue.categories.filter(x=>x.active===true)},uuid);
 if(!UUID.test(doc.category_id)||!doc.author_ids.every(x=>UUID.test(x)))fail('本番分類が不正です');
 // Use the original title only; editorDocument otherwise adds a pilot-only label.
 doc.title=p.title;
 return finish('news',p.candidate_id,doc,hash(raw),p.cover,mediaId,day);
}
export function prepareManga({raw,bytes,filename,catalogue,mediaId,episode,now=Date.now(),uuid=randomUUID}){
 const m=parseManifest(raw,bytes,filename,now);
 // Episode number is selected by the trusted server using the existing series
 // record (not supplied by the sender); first story is already published.
 if(!Number.isInteger(episode)||episode<2||episode>10000)fail('連載番号が未確定です');
 const cat=choose(catalogue.categories,'漫画・読み物'),author=choose(catalogue.authors,'BoatStrikers編集部');
 const doc={schema_version:1,title:'第'+episode+'話　'+m.title,excerpt:m.excerpt,category_id:cat,seo:{episode},cover:{},noindex:true,author_ids:[author],tag_ids:[],relations:[],blocks:m.script.map(text=>({id:uuid(),type:'TEXT',data:{text}}))};
 return finish('minamo',m.candidate_id,doc,hash(raw),m.image,mediaId,m.registration_day);
}
// Public renderer boundary: supplied rows must already have been read through
// the existing anon/RLS public reader. Never use the admin catalogue here.
export function selectMediaRelease(post,kind,now=Date.now()){
 if(!['news','minamo'].includes(kind)||post?.state!=='published'||!post.published_revision_id||
    !Number.isFinite(Date.parse(post.first_published_at))||Date.parse(post.first_published_at)>now)return null;
 const r=post.revision,h=r?.seo?.bs_media_release;
 if(!r||r.id!==post.published_revision_id||r.post_id!==post.id||!h||
    h.kind!==kind||typeof h.candidate_id!=='string'||!SHA.test(h.source_sha256)||!SHA.test(h.image_sha256)||
    !new RegExp('^\\d{4}-\\d{2}-\\d{2}-'+(kind==='news'?'NEWS-\\d{2,3}':'GAKUEN-\\d{2}')+'$').test(h.candidate_id)||
    post.slug!==releaseSlug(h)||!UUID.test(r.cover?.media_id||'')||
    typeof r.title!=='string'||!r.title.trim()||typeof r.excerpt!=='string')return null;
 if(kind==='minamo'&&(!Number.isInteger(h.episode)||h.episode<2))return null;
 return {slug:post.slug,kind,candidate_id:h.candidate_id,title:r.title,excerpt:r.excerpt,
   publishedAt:post.first_published_at,mediaId:r.cover.media_id,...(kind==='minamo'?{episode:h.episode}:{})};
}
