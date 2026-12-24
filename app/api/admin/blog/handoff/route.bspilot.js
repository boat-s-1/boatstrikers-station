import sharp from 'sharp';
import {blogResponse,requireBlogAdmin,blogAdminRepository} from '../../../../../lib/blog/server';
import {requirePilotOwner,readPilotPosts} from '../../../../../lib/blog/bsNewsPilotServer';
import {adminCatalogue} from '../../../../../lib/blog/adminData';
import {validateDocument} from '../../../../../lib/blog/document.mjs';
import {IMPORT_MAX_BYTES,validateImportForm,importValidatedNews} from '../../../../../lib/blog/newsHandoffImport.mjs';
import {MAX_IMAGE_SIZE,mediaPath} from '../../../../../lib/blog/bsNewsPilot.mjs';
import {pilotMediaClient,findPilotMedia,assertPrivateBucket,MEDIA_BUCKET,MEDIA_SOURCE,pilotMediaItem} from '../../../../../lib/blog/bsNewsPilotMedia';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export async function POST(request){return blogResponse(async()=>{
 await requirePilotOwner();await requireBlogAdmin(request,{write:true});
 const len=Number(request.headers.get('content-length'));
 if(!Number.isSafeInteger(len)||len<1||len>IMPORT_MAX_BYTES||!request.headers.get('content-type')?.startsWith('multipart/form-data;'))fail('原稿と画像の容量・形式を確認してください。',413);
 const input=await validateImportForm(await request.formData());
 const client=pilotMediaClient(),repo=blogAdminRepository();
 return importValidatedNews(input,{
  readPosts:readPilotPosts,catalogue:adminCatalogue,validateDocument,
  prepareImage:async bytes=>{
   let image;try{image=await sharp(Buffer.from(bytes),{limitInputPixels:16000000,failOn:'error'}).rotate().webp({quality:88}).toBuffer({resolveWithObject:true});}catch{fail('完成PNGを正しく読み込めません。');}
   if(image.info.width!==1200||image.info.height!==675||image.data.length<1||image.data.length>MAX_IMAGE_SIZE)fail('変換画像の寸法または容量が一致しません。');
   return image;
  },
  preflightMedia:async slug=>{await assertPrivateBucket(client);if(await findPilotMedia(client,slug))fail('既存画像があります。上書きしません。',409);},
  create:(slug,doc)=>repo.create(slug,doc),
  storeMedia:async (slug,image,alt)=>{
   const path=mediaPath(slug);
   if(await findPilotMedia(client,slug))fail('既存画像があります。上書きしません。',409);
   const {error}=await client.storage.from(MEDIA_BUCKET).upload(path,image.data,{contentType:'image/webp',upsert:false,cacheControl:'0'});
   if(error)throw error;
   const {data,error:dbError}=await client.from('blog_media').insert({storage_path:path,status:'private',public_path:null,alt,source:MEDIA_SOURCE,width:image.info.width,height:image.info.height}).select('id,storage_path,status,public_path,source,alt,width,height').single();
   if(dbError)throw dbError;
   return pilotMediaItem(data,slug);
  },
  editor:id=>repo.editor(id),save:(id,v,doc)=>repo.save(id,v,doc)
 });
});}
