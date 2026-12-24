import {blogResponse,requireBlogAdmin} from '../../../../../../../lib/blog/server';
import {requirePilotOwner} from '../../../../../../../lib/blog/bsNewsPilotServer';
import {seriesImage} from '../../../../../../../lib/blog/minamoSeriesServer';
export const dynamic='force-dynamic';
export async function GET(request,{params}){let result;const check=await blogResponse(async()=>{await requirePilotOwner();await requireBlogAdmin(request);result=await seriesImage((await params).day);return null;});return result||check;}
