import sharp from 'sharp';
import {blogResponse,requireBlogAdmin} from '../../../../../lib/blog/server';
import {readPilotPost,requirePilotOwner} from '../../../../../lib/blog/bsNewsPilotServer';
import {MAX_IMAGE_SIZE,requirePilotSlug,mediaPath} from '../../../../../lib/blog/bsNewsPilot.mjs';
import {pilotMediaClient,findPilotMedia,assertPrivateBucket,MEDIA_BUCKET,MEDIA_SOURCE,pilotMediaItem} from '../../../../../lib/blog/bsNewsPilotMedia';
export const dynamic='force-dynamic';
export async function POST(request){return blogResponse(async()=>{
 await requirePilotOwner();await requireBlogAdmin(request,{write:true});
 const client=pilotMediaClient();await assertPrivateBucket(client);
 
 const len=Number(request.headers.get('content-length'));if(!Number.isSafeInteger(len)||len<1||len>MAX_IMAGE_SIZE+65536)throw Object.assign(Error('画像は2MB以下にしてください。'),{status:413});
 const form=await request.formData(),slug=requirePilotSlug(form.get('slug')),file=form.get('file'),alt=String(form.get('alt')||'').trim();
 if(!await readPilotPost(slug))throw Object.assign(Error('先に検証記事を保存してください。'),{status:409});
 if(await findPilotMedia(client,slug))throw Object.assign(Error('各記事の画像は1枚のみです。'),{status:409});
 const path=mediaPath(slug);
 if(!(file instanceof File)||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>MAX_IMAGE_SIZE||!alt||alt.length>500)throw Object.assign(Error('JPEG・PNG・WebPの2MB以下の画像と説明文を指定してください。'),{status:400});
 let converted;try{converted=await sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:16000000,failOn:'error'}).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).webp({quality:88}).toBuffer({resolveWithObject:true});}catch{throw Object.assign(Error('画像ファイルを確認してください。'),{status:400});}
 if(converted.data.length>MAX_IMAGE_SIZE)throw Object.assign(Error('変換後の画像が大きすぎます。'),{status:413});
 const {error}=await client.storage.from(MEDIA_BUCKET).upload(path,converted.data,{contentType:'image/webp',upsert:false,cacheControl:'0'});if(error)throw error;
 const {data,error:dbError}=await client.from('blog_media').insert({storage_path:path,status:'private',public_path:null,alt,source:MEDIA_SOURCE,width:converted.info.width,height:converted.info.height}).select('id,storage_path,status,public_path,source,alt,width,height').single();
 if(dbError)throw Object.assign(Error('画像保管は完了しましたが管理記録を確認できません。再試行せず点検してください。'),{status:409});
 return pilotMediaItem(data,slug);
 });}
