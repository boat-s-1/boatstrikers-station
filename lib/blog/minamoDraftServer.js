import 'server-only';
import sharp from 'sharp';
import {blogAdminRepository} from './server';
import {requirePilotOwner} from './bsNewsPilotServer';
import {pilotMediaClient,assertPrivateBucket,MEDIA_BUCKET} from './bsNewsPilotMedia';
import {validateDocument} from './document.mjs';
import {SLOT,PATH,SOURCE,MAX_IMAGE,MAX_JSON,isPrivateDraft,isPrivateMedia,importManga} from './minamoDraft.mjs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
async function readPost(c){const {data,error}=await c.from('blog_posts').select('id,slug,state,published_revision_id,scheduled_revision_id,scheduled_at').eq('slug',SLOT).maybeSingle();if(error)throw error;return data;}
async function readMedia(c){const {data,error}=await c.from('blog_media').select('id,storage_path,status,public_path,source,alt,width,height').eq('storage_path',PATH).maybeSingle();if(error)throw error;return data;}
export async function mangaStatus(){
 await requirePilotOwner();
 const c=pilotMediaClient(),p=await readPost(c),img=await readMedia(c);
 if(!p)return img?{state:'hold'}:{state:'empty'};
 if(!isPrivateDraft(p))return {state:'hold'};
 const e=await blogAdminRepository().editor(p.id),d=e.document;
 if(e.state!=='draft'||d?.noindex!==true||!isPrivateMedia(img)||d.cover?.media_id!==img.id||d.seo?.bs_minamo_handoff?.episode!==2)return {state:'hold'};
 return {state:'draft',title:d.title,excerpt:d.excerpt,script:d.blocks.map(b=>b.data.text),alt:img.alt};
}
export async function mangaImport(request){
 const len=Number(request.headers.get('content-length'));
 if(!Number.isSafeInteger(len)||len<1||len>MAX_IMAGE+MAX_JSON+65536||!request.headers.get('content-type')?.startsWith('multipart/form-data;'))fail('原稿と画像の形式・容量を確認してください。',413);
 const f=await request.formData(),raw=f.get('handoff'),file=f.get('image');
 if([...f.keys()].length!==2||typeof raw!=='string'||!(file instanceof File)||!['image/png','image/webp'].includes(file.type)||file.size>MAX_IMAGE)fail('原稿JSONと漫画画像を1つずつ指定してください。');
 const c=pilotMediaClient(),repo=blogAdminRepository();
 return importManga({raw,bytes:Buffer.from(await file.arrayBuffer()),filename:file.name},{
  readPost:()=>readPost(c),readMedia:()=>readMedia(c),validateDocument,
  prepareImage:async(bytes,m)=>{
   let output;try{output=await sharp(bytes,{limitInputPixels:16000000,failOn:'error'}).rotate().webp({quality:88}).toBuffer({resolveWithObject:true});}catch{fail('画像を読み取れません。');}
   if(output.info.width!==m.width||output.info.height!==m.height||output.data.length<1||output.data.length>2*1024*1024)fail('変換画像の実寸または容量が一致しません。');
   return output;
  },
  assertPrivateBucket:()=>assertPrivateBucket(c),
  create:(slug,doc)=>repo.create(slug,doc),editor:id=>repo.editor(id),save:(id,v,d)=>repo.save(id,v,d),
  storeMedia:async(image,alt)=>{
   const {error}=await c.storage.from(MEDIA_BUCKET).upload(PATH,image.data,{contentType:'image/webp',upsert:false,cacheControl:'0'});if(error)throw error;
   const {data,error:dbError}=await c.from('blog_media').insert({storage_path:PATH,status:'private',public_path:null,alt,source:SOURCE,width:image.info.width,height:image.info.height}).select('id,storage_path,status,public_path,source,alt,width,height').single();if(dbError)throw dbError;return data;
  }
 });
}
export async function mangaImage(){
 const status=await mangaStatus();if(status.state!=='draft')fail('画像が見つかりません。',404);
 const c=pilotMediaClient();await assertPrivateBucket(c);
 const {data,error}=await c.storage.from(MEDIA_BUCKET).download(PATH);if(error||!data)fail('画像が見つかりません。',404);
 return new Response(data,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'}});
}
