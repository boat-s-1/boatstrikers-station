import {createClient} from '@supabase/supabase-js';
import sharp from 'sharp';
import {decodeIntake,verifyIntake,register,MAX_BODY} from '../../../../lib/ichikaDraftIntake.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const result=async q=>{const {data,error}=await q;if(error)fail('保管処理未成立・再送禁止',409);return data;};
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
const fixedURL=x=>/^https:\/\/rzosrbkyniyedolhkgxo\.supabase\.co\/?$/.test(x||'');
export async function POST(request){
 try{
  const e=process.env,radioURL=e.SUPABASE_URL||e.NEXT_PUBLIC_SUPABASE_URL;
  if(e.VERCEL_ENV!=='production'||!fixedURL(radioURL)||!fixedURL(e.BLOG_SUPABASE_URL)||e.BLOG_PRIVATE_MEDIA_BUCKET!=='blog-drafts-production'||e.BLOG_ADMIN_ENABLED!=='true'||e.BLOG_DB_WRITES_ENABLED!=='true'||!e.BLOG_MEDIA_DRAFT_PUBLIC_KEY||!e.BLOG_SUPABASE_SERVICE_ROLE_KEY||!e.SUPABASE_SERVICE_ROLE_KEY)fail('登録入口停止中',404);
  const now=Date.now(),len=Number(request.headers.get('content-length'));
  if(!Number.isSafeInteger(len)||len<1||len>MAX_BODY||request.headers.get('content-type')!=='application/json')fail('入力形式または容量不正',413);
  const reader=request.body?.getReader();if(!reader)fail('入力なし');
  const chunks=[];let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>len||size>MAX_BODY){await reader.cancel();fail('入力容量不一致',413);}chunks.push(Buffer.from(value));}
  if(size!==len)fail('入力容量不一致');
  const body=Buffer.concat(chunks,size);
  verifyIntake({timestamp:request.headers.get('x-bs-time'),signature:request.headers.get('x-bs-signature'),body,publicKey:e.BLOG_MEDIA_DRAFT_PUBLIC_KEY,now});
  const input=decodeIntake(body,now),opts={auth:{persistSession:false,autoRefreshToken:false}};
  const radio=createClient(radioURL,e.SUPABASE_SERVICE_ROLE_KEY,opts),blog=createClient(e.BLOG_SUPABASE_URL,e.BLOG_SUPABASE_SERVICE_ROLE_KEY,opts),bucket=radio.storage.from('seminar-magazine-pages');
  return json(await register(input,{
   now:()=>Date.now(),
   checkBucket:async()=>{const b=await result(radio.storage.getBucket('seminar-magazine-pages'));if(!b||b.public!==false)fail('非公開保存先未確認',503);},
   priority:async(kind,day)=>{
    const p=await result(blog.from('blog_posts').select('state,edit_version,editing_revision_id,published_revision_id,scheduled_revision_id,scheduled_at').eq('slug','bs-'+kind+'-release-'+day+'-daily').maybeSingle());
    if(!p)return 'absent';
    const rid=p.editing_revision_id||p.published_revision_id;if(!rid)return 'incomplete';
    const r=await result(blog.from('blog_post_revisions').select('cover,noindex').eq('id',rid).maybeSingle()),mid=r?.cover?.media_id;if(!mid)return 'incomplete';
    const m=await result(blog.from('blog_media').select('id,storage_path,status,public_path,source,width,height').eq('id',mid).maybeSingle());
    const complete=Boolean(r&&m&&p.edit_version>=2&&r.noindex===true&&!p.scheduled_revision_id&&!p.scheduled_at&&m.source==='bs-media-production-intake-v1'&&m.storage_path?.endsWith('/'+m.id+'.webp')&&m.width>0&&m.height>0&&((p.state==='draft'&&!p.published_revision_id&&m.status==='private'&&m.public_path===null)||(p.state==='published'&&p.published_revision_id&&!p.editing_revision_id&&m.status==='public'&&m.public_path==='/api/blog/media/'+m.id+'.png')));
    return complete?'complete':'incomplete';
   },
   history:async()=>{const rows=await result(radio.from('ichika_book_issues').select('issue_no,title,page_paths,article').eq('series','sensei').limit(1000));if(!rows||rows.length>=1000)fail('履歴確認上限',409);return rows;},
   validateImage:async(bytes,m)=>{const im=sharp(bytes,{limitInputPixels:16000000,failOn:'error'}),meta=await im.metadata();if(meta.format!=='png'||meta.width!==m.width||meta.height!==m.height||(meta.pages||1)!==1)fail('画像実寸不一致');await im.stats();},
   upload:async(path,bytes)=>{await result(bucket.upload(path,bytes,{contentType:'image/png',upsert:false,cacheControl:'0'}));},
   download:async path=>Buffer.from(await (await result(bucket.download(path))).arrayBuffer()),
   insert:async row=>result(radio.from('ichika_book_issues').insert(row).select('id,series,issue_no,title,page_paths,article,status,published_at').single())
  }));
 }catch(e){const status=[400,403,404,409,413,503].includes(e?.status)?e.status:500;return json({status:'HOLD',message:status===500?'登録処理未成立・再送禁止':e.message},status);}
}
