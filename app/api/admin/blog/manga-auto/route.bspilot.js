import {blogResponse} from '../../../../../lib/blog/server';
import {blogWritesReady} from '../../../../../lib/blog/adminData';
import {envelope,verify} from '../../../../../lib/blog/minamoSeriesAuth.mjs';
import {readSeriesRequest,storeSeries} from '../../../../../lib/blog/minamoSeriesServer';
export const dynamic='force-dynamic';export const runtime='nodejs';
export async function POST(request){return blogResponse(async()=>{
 if(!blogWritesReady())throw Object.assign(Error('本人限定検証DBが無効です。'),{status:503});
 const e=envelope(request,process.env),input=await readSeriesRequest(request);
 verify(e,input);
 return storeSeries(input);
});}
