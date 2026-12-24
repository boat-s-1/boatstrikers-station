import {blogResponse,requireBlogAdmin} from '../../../../../../lib/blog/server';
import {requirePilotOwner} from '../../../../../../lib/blog/bsNewsPilotServer';
import {mangaImage} from '../../../../../../lib/blog/minamoDraftServer';
export const dynamic='force-dynamic';
export async function GET(request){let result;const check=await blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request);result=await mangaImage();return null;});return result||check;}
