import {blogAdminRepository,blogBody,blogResponse,requireBlogAdmin} from '../../../../../lib/blog/server';
import {assertPilotDocument,requireLegacySlug} from '../../../../../lib/blog/bsNewsPilot.mjs';
import {readPilotPost,requirePilotOwner} from '../../../../../lib/blog/bsNewsPilotServer';
export const dynamic='force-dynamic';
export async function POST(request){return blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request,{write:true});const b=await blogBody(request),slug=requireLegacySlug(b.slug);if(await readPilotPost(slug))throw Object.assign(Error('指定の記事は登録済みです。'),{status:409});assertPilotDocument(b.document);return blogAdminRepository().create(slug,b.document);});}
