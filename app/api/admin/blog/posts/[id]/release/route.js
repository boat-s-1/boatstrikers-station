import {createClient} from '@supabase/supabase-js';
import { blogAdminRepository, blogBody, blogResponse, requireBlogAdmin } from "../../../../../../../lib/blog/server";
import { releaseTime } from '../../../../../../../lib/blog/publicationRequest.mjs';
import {isMediaRelease,readyMediaRelease} from '../../../../../../../lib/blog/mediaPublishGuard.mjs';
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const fail=()=>{throw Object.assign(Error('完成した下書きと画像を確認してから公開してください。'),{status:409});};
export async function POST(request, { params }) {
  return blogResponse(async () => {
    await requireBlogAdmin(request, { write: true });
    const body = await blogBody(request),id=(await params).id,repo=blogAdminRepository(),at=releaseTime(body);
    const editor=await repo.editor(id);
    if(isMediaRelease(editor.slug)){
      if(at!==null||!readyMediaRelease(editor,body.version))fail();
      const e=process.env,client=createClient(e.BLOG_SUPABASE_URL,e.BLOG_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
      const {data:m,error}=await client.from('blog_media').select('id,storage_path,status,public_path,source,width,height').eq('id',editor.document.cover.media_id).single();
      if(error||!m||m.status!=='private'||m.public_path!==null||m.source!=='bs-media-production-intake-v1'||!m.storage_path.endsWith('/'+m.id+'.webp')||m.width<1||m.height<1)fail();
      const {data:b,error:be}=await client.storage.getBucket(e.BLOG_PRIVATE_MEDIA_BUCKET);
      if(be||!b||b.public)fail();
      const {data:info,error:ie}=await client.storage.from(e.BLOG_PRIVATE_MEDIA_BUCKET).info(m.storage_path);
      if(ie||!info||!(Number(info.size)>0))fail();
    }
    return repo.release(id,body.version,at);
  });
}
