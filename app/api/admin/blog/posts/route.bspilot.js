import {blogAdminRepository,blogBody,blogResponse,requireBlogAdmin} from '../../../../../lib/blog/server';
import {assertPilotDocument,PILOT_SLUG} from '../../../../../lib/blog/bsNewsPilot.mjs';
import {readPilotPost,requirePilotOwner} from '../../../../../lib/blog/bsNewsPilotServer';
export const dynamic='force-dynamic';
export async function POST(request){return blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request,{write:true});const b=await blogBody(request);if(b.slug!==PILOT_SLUG||await readPilotPost())throw Object.assign(Error('試験記事は指定の1件のみです。'),{status:409});assertPilotDocument(b.document);return blogAdminRepository().create(b.slug,b.document);});}
