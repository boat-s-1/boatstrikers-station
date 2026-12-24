import {blogResponse,requireBlogAdmin} from '../../../../../lib/blog/server';
import {requirePilotOwner} from '../../../../../lib/blog/bsNewsPilotServer';
import {mangaImport} from '../../../../../lib/blog/minamoDraftServer';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function POST(request){return blogResponse(async()=>{
 await requirePilotOwner();await requireBlogAdmin(request,{write:true});
 return mangaImport(request);
});}
