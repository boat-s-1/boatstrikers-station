import {blogResponse,requireBlogAdmin} from '../../../../../../lib/blog/server';
import {requirePilotOwner} from '../../../../../../lib/blog/bsNewsPilotServer';
import {pilotMediaClient,findPilotMedia,assertPrivateBucket,MEDIA_BUCKET,MEDIA_PATH} from '../../../../../../lib/blog/bsNewsPilotMedia';
export const dynamic='force-dynamic';
export async function GET(request,{params}){let response;const check=await blogResponse(async()=>{
 await requirePilotOwner();await requireBlogAdmin(request);const client=pilotMediaClient(),row=await findPilotMedia(client);
 if(!row||row.id!==(await params).id)throw Object.assign(Error('画像が見つかりません。'),{status:404});
 await assertPrivateBucket(client);const {data,error}=await client.storage.from(MEDIA_BUCKET).download(MEDIA_PATH);if(error||!data)throw Object.assign(Error('画像が見つかりません。'),{status:404});
 response=new Response(data,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'}});return null;
 });return response||check;}
