import 'server-only';
import sharp from 'sharp';
import {blogAdminRepository} from './server';
import {adminCatalogue} from './adminData';
import {validateDocument} from './document.mjs';
import {importValidatedNews} from './newsHandoffImport.mjs';
import {MAX_IMAGE_SIZE,mediaPath} from './bsNewsPilot.mjs';
import {pilotMediaClient,findPilotMedia,assertPrivateBucket,MEDIA_BUCKET,MEDIA_SOURCE,pilotMediaItem} from './bsNewsPilotMedia';
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
// Called only after the respective authenticated route guard.
export async function storeNewsDraft(input,readPosts){
 const client=pilotMediaClient(),repo=blogAdminRepository();
 return importValidatedNews(input,{
  readPosts,catalogue:adminCatalogue,validateDocument,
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
}
