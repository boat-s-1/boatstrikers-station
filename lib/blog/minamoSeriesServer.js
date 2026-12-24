import 'server-only';
import sharp from 'sharp';
import {blogAdminRepository} from './server';
import {requirePilotOwner} from './bsNewsPilotServer';
import {pilotMediaClient,assertPrivateBucket,MEDIA_BUCKET} from './bsNewsPilotMedia';
import {validateDocument} from './document.mjs';
import {DAYS,OLD_SLUG,OLD_PATH,SOURCE,slot,mediaPath,MAX_IMAGE,MAX_JSON,validateCatalogue,importSeries} from './minamoSeries.mjs';
const fail=(m,status=400)=>{throw Object.assign(Error(m),{status});};
const slugs=[OLD_SLUG,...DAYS.map(slot)],paths=[OLD_PATH,...DAYS.map(mediaPath)];
async function rows(q){const {data,error}=await q;if(error)throw error;return data??[];}
async function catalogue(c){
 const [posts,media]=await Promise.all([
  rows(c.from('blog_posts').select('id,slug,state,editing_revision_id,published_revision_id,scheduled_revision_id,scheduled_at').in('slug',slugs)),
  rows(c.from('blog_media').select('id,storage_path,status,public_path,source,alt,width,height').in('storage_path',paths))
 ]);
 const ids=posts.map(p=>p.editing_revision_id).filter(Boolean);
 const revisions=ids.length?await rows(c.from('blog_post_revisions').select('id,title,excerpt,seo,cover,noindex').in('id',ids)):[];
 return validateCatalogue(posts,media,revisions);
}
export async function mangaCatalogue(){await requirePilotOwner();const c=pilotMediaClient();await assertPrivateBucket(c);return catalogue(c);}
export async function readSeriesRequest(request){
 const len=Number(request.headers.get('content-length'));
 if(!Number.isSafeInteger(len)||len<1||len>MAX_IMAGE+MAX_JSON+65536||!request.headers.get('content-type')?.startsWith('multipart/form-data;'))fail('原稿・画像の形式または容量が不正です。',413);
 const f=await request.formData(),raw=f.get('handoff'),file=f.get('image');
 if([...f.keys()].length!==2||typeof raw!=='string'||Buffer.byteLength(raw)>MAX_JSON||!(file instanceof File)||!['image/png','image/webp'].includes(file.type)||file.size<1||file.size>MAX_IMAGE)fail('原稿と漫画画像を1件ずつ指定してください。');
 return {raw,bytes:Buffer.from(await file.arrayBuffer()),filename:file.name};
}
export async function storeSeries(input){
 const c=pilotMediaClient(),repo=blogAdminRepository();
 return importSeries(input,{
  catalogue:()=>catalogue(c),validateDocument,
  prepareImage:async(bytes,m)=>{let output;try{output=await sharp(bytes,{limitInputPixels:16000000,failOn:'error'}).rotate().webp({quality:88}).toBuffer({resolveWithObject:true});}catch{fail('画像の復号に失敗しました。');}
   if(output.info.width!==m.width||output.info.height!==m.height||output.data.length<1||output.data.length>2*1024*1024)fail('変換画像の実寸・容量が不一致です。');return output;},
  assertPrivateBucket:()=>assertPrivateBucket(c),
  create:(slug,doc)=>repo.create(slug,doc),editor:id=>repo.editor(id),save:(id,v,d)=>repo.save(id,v,d),
  storeMedia:async(path,image,alt)=>{const {error}=await c.storage.from(MEDIA_BUCKET).upload(path,image.data,{contentType:'image/webp',upsert:false,cacheControl:'0'});if(error)throw error;
   const {data,error:dbError}=await c.from('blog_media').insert({storage_path:path,status:'private',public_path:null,alt,source:SOURCE,width:image.info.width,height:image.info.height}).select('id,storage_path,status,public_path,source,alt,width,height').single();if(dbError)throw dbError;return data;}
 });
}
export async function seriesImage(day){
 await requirePilotOwner();if(!slot(day))fail('画像がありません。',404);
 const c=pilotMediaClient();await assertPrivateBucket(c);
 if(!(await catalogue(c)).some(e=>e.day===day))fail('画像がありません。',404);
 const {data,error}=await c.storage.from(MEDIA_BUCKET).download(mediaPath(day));if(error||!data)fail('画像がありません。',404);
 return new Response(data,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'}});
}
