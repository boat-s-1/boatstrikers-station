import {blogAdminRepository,blogBody,blogResponse,requireBlogAdmin} from '../../../../../../lib/blog/server';
import {findPilotMedia} from '../../../../../../lib/blog/bsNewsPilotMedia';
import {assertPilotDocument} from '../../../../../../lib/blog/bsNewsPilot.mjs';
import {readPilotPost,requirePilotOwner} from '../../../../../../lib/blog/bsNewsPilotServer';
export const dynamic='force-dynamic';
async function idOnly(params){const {id}=await params;const p=await readPilotPost();if(p?.id!==id)throw Object.assign(Error('試験記事が見つかりません。'),{status:404});return id;}
export async function GET(request,{params}){return blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request);return blogAdminRepository().editor(await idOnly(params));});}
export async function PUT(request,{params}){return blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request,{write:true});const id=await idOnly(params),b=await blogBody(request);assertPilotDocument(b.document,b.document?.cover?.media_id?(await findPilotMedia())?.id:null);return blogAdminRepository().save(id,b.version,b.document);});}
