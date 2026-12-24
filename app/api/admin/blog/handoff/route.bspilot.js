import {blogResponse,requireBlogAdmin} from '../../../../../lib/blog/server';
import {requirePilotOwner,readPilotPosts} from '../../../../../lib/blog/bsNewsPilotServer';
import {readHandoffRequest} from '../../../../../lib/blog/newsHandoffImport.mjs';
import {storeNewsDraft} from '../../../../../lib/blog/newsHandoffService';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function POST(request){return blogResponse(async()=>{
 await requirePilotOwner();await requireBlogAdmin(request,{write:true});
 return storeNewsDraft(await readHandoffRequest(request),readPilotPosts);
 });}
