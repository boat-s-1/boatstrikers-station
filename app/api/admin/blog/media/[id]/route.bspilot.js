import {blogResponse,requireBlogAdmin} from '../../../../../../lib/blog/server';
import {requirePilotOwner,readPilotPost} from '../../../../../../lib/blog/bsNewsPilotServer';
import {pilotMediaClient,findPilotMediaId,assertPrivateBucket,MEDIA_BUCKET} from '../../../../../../lib/blog/bsNewsPilotMedia';
import {mediaSlug} from '../../../../../../lib/blog/bsNewsPilot.mjs';
export const dynamic='force-dynamic';
export async function GET(request,{params}){let response;const check=await blogResponse(async()=>{
 await requirePilotOwner();await requireBlogAdmin(request);const client=pilotMediaClient(),row=await findPilotMediaId(client,(await params).id);
 const slug=mediaSlug(row);if(!slug||!await readPilotPost(slug))throw Object.assign(Error('画像が見つかりません。'),{status:404});
 await assertPrivateBucket(client);const {data,error}=await client.storage.from(MEDIA_BUCKET).download(row.storage_path);if(error||!data)throw Object.assign(Error('画像が見つかりません。'),{status:404});
 response=new Response(data,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'}});return null;
 });return response||check;}
