import {createClient} from '@supabase/supabase-js';
import sharp from 'sharp';
import {blogAdminRepository,blogResponse} from '../../../../lib/blog/server';
import {validateDocument} from '../../../../lib/blog/document.mjs';
import {decodeIntake,verifyIntake,MAX_BODY} from '../../../../lib/blog/mediaIntakeAuth.mjs';
import {registerDaily} from '../../../../lib/blog/mediaIntakeDaily.mjs';
import {registerFirst} from '../../../../lib/blog/mediaIntakeFirst.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const result=async q=>{const {data,error}=await q;if(error)throw error;return data;};
export async function POST(request){return blogResponse(async()=>{
 const e=process.env;
 if(e.VERCEL_ENV!=='production'||!/^https:\/\/rzosrbkyniyedolhkgxo\.supabase\.co\/?$/.test(e.BLOG_SUPABASE_URL||'')||e.BLOG_PRIVATE_MEDIA_BUCKET!=='blog-drafts-production'||e.BLOG_ADMIN_ENABLED!=='true'||e.BLOG_DB_WRITES_ENABLED!=='true'||!e.BLOG_MEDIA_DRAFT_PUBLIC_KEY||!e.BLOG_SUPABASE_SERVICE_ROLE_KEY)fail('登録入口は停止中です。',404);
 const now=Date.now();
 if(now>Date.parse('2027-01-23T23:59:59+09:00'))fail('承認期限終了',403);
 const len=Number(request.headers.get('content-length'));
 if(!Number.isSafeInteger(len)||len<1||len>MAX_BODY||request.headers.get('content-type')!=='application/json')fail('形式または容量不正',413);
 const reader=request.body?.getReader();if(!reader)fail('入力がありません',400);
 const chunks=[];let size=0;
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>len||size>MAX_BODY){await reader.cancel();fail('入力容量不一致',413);}chunks.push(Buffer.from(value));}
 if(size!==len)fail('入力容量不一致',400);
 const body=Buffer.concat(chunks,size);
 verifyIntake({timestamp:request.headers.get('x-bs-time'),signature:request.headers.get('x-bs-signature'),body,publicKey:e.BLOG_MEDIA_DRAFT_PUBLIC_KEY,now});
 const input=decodeIntake(body,now);
 const repo=blogAdminRepository(),client=createClient(e.BLOG_SUPABASE_URL,e.BLOG_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}}),bucket=client.storage.from(e.BLOG_PRIVATE_MEDIA_BUCKET);
 return (input.registration_day?registerDaily:registerFirst)(input,{
  now:()=>now,validate:validateDocument,
  catalogue:async()=>({authors:await result(client.from('blog_authors').select('id,name,active').eq('active',true)),categories:await result(client.from('blog_categories').select('id,name,active').eq('active',true))}),
  history:async()=>{
   // Limit reads to dedicated release posts, not unrelated BLOG content.
   const posts=await result(client.from('blog_posts').select('slug,state,edit_version,editing_revision_id,published_revision_id,scheduled_revision_id,scheduled_at').or('slug.like.bs-news-release-*,slug.like.bs-minamo-release-*').order('slug').limit(57));
   if(posts.length>56)fail('既存登録履歴上限を超えました',409);
   const ids=posts.map(p=>p.editing_revision_id||p.published_revision_id).filter(Boolean);
   const revs=ids.length?await result(client.from('blog_post_revisions').select('id,title,seo,cover,noindex').in('id',ids)):[];
   const mids=revs.map(r=>r.cover?.media_id).filter(Boolean);
   const images=mids.length?await result(client.from('blog_media').select('id,storage_path,status,public_path,source,width,height').in('id',mids)):[];
   return posts.map(p=>{
    const r=revs.find(r=>r.id===(p.editing_revision_id||p.published_revision_id)),m=images.find(m=>m.id===r?.cover?.media_id);
    const complete=Boolean(r&&m&&p.edit_version>=2&&r.noindex===true&&!p.scheduled_revision_id&&!p.scheduled_at&&m.source==='bs-media-production-intake-v1'&&m.storage_path.endsWith('/'+m.id+'.webp')&&m.width>0&&m.height>0&&((p.state==='draft'&&!p.published_revision_id&&m.status==='private'&&m.public_path===null)||(p.state==='published'&&p.published_revision_id&&!p.editing_revision_id&&m.status==='public'&&m.public_path==='/api/blog/media/'+m.id+'.png')));
    return {slug:p.slug,handoff:r?.seo?.bs_media_release,title:r?.title,complete};
   });
  },
  exists:async slug=>Boolean(await result(client.from('blog_posts').select('id').eq('slug',slug).maybeSingle())),
  convert:async(bytes,m)=>{const x=await sharp(bytes,{limitInputPixels:16000000,failOn:'error'}).rotate().webp({quality:88}).toBuffer({resolveWithObject:true});if(x.info.width!==m.width||x.info.height!==m.height||!x.data.length||x.data.length>2*1024*1024)fail('画像の実寸・容量不一致');return x;},
  checkBucket:async()=>{const b=await result(client.storage.getBucket(e.BLOG_PRIVATE_MEDIA_BUCKET));if(!b||b.public)fail('非公開画像保管先を確認できません',503);},
  create:repo.create,editor:repo.editor,save:repo.save,
  store:async(path,id,x,alt)=>{await result(bucket.upload(path,x.data,{contentType:'image/webp',upsert:false,cacheControl:'0'}));await result(client.from('blog_media').insert({id,storage_path:path,status:'private',public_path:null,alt,width:x.info.width,height:x.info.height,source:'bs-media-production-intake-v1'}));},
  confirm:async(d,id,image)=>{const p=await result(client.from('blog_posts').select('state,published_revision_id,scheduled_revision_id,scheduled_at').eq('id',id).single());const m=await result(client.from('blog_media').select('storage_path,status,public_path').eq('id',d.document.cover.media_id).single());const info=await result(bucket.info(d.storage_path));if(p.state!=='draft'||p.published_revision_id||p.scheduled_revision_id||p.scheduled_at||m.status!=='private'||m.public_path!==null||m.storage_path!==d.storage_path||Number(info?.size)!==image.data.length)fail('保存確認未成立。再送禁止',409);}
 });
 });}
