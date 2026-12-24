import {blogResponse} from '../../../../../lib/blog/server';
import {adminPosts,blogWritesReady} from '../../../../../lib/blog/adminData';
import {assertDraftPost,newestFirst} from '../../../../../lib/blog/bsNewsPilot.mjs';
import {autoEnvelope,verifyDailyEnvelope} from '../../../../../lib/blog/newsDailyAuth.mjs';
import {readHandoffRequest} from '../../../../../lib/blog/newsHandoffImport.mjs';
import {storeNewsDraft} from '../../../../../lib/blog/newsHandoffService';
export const dynamic='force-dynamic';
export const runtime='nodejs';
// Separate capability: no browser session, no read/edit/publish methods. Disabled by default.
export async function POST(request){return blogResponse(async()=>{
 const envelope=autoEnvelope(request,process.env);
 if(!blogWritesReady())throw Object.assign(Error('検証DBの保存は無効です。'),{status:503});
 const input=await readHandoffRequest(request);
 verifyDailyEnvelope(envelope,input);
 return storeNewsDraft(input,async()=>newestFirst((await adminPosts()).map(assertDraftPost)));
 });}
