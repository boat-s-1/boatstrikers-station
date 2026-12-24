import {blogAdminRepository,blogBody,blogResponse,requireBlogAdmin} from '../../../../../../lib/blog/server';
import {findPilotMedia,pilotMediaClient} from '../../../../../../lib/blog/bsNewsPilotMedia';
import {assertPilotDocument} from '../../../../../../lib/blog/bsNewsPilot.mjs';
import {readPilotPostById,requirePilotOwner} from '../../../../../../lib/blog/bsNewsPilotServer';
export const dynamic='force-dynamic';
async function postOnly(params){const {id}=await params;const p=await readPilotPostById(id);if(!p)throw Object.assign(Error('検証記事が見つかりません。'),{status:404});return p;}
export async function GET(request,{params}){return blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request);const p=await postOnly(params);return blogAdminRepository().editor(p.id);});}
export async function PUT(request,{params}){return blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request,{write:true});const p=await postOnly(params),b=await blogBody(request);assertPilotDocument(b.document,b.document?.cover?.media_id?(await findPilotMedia(pilotMediaClient(),p.slug))?.id:null);return blogAdminRepository().save(p.id,b.version,b.document);});}
