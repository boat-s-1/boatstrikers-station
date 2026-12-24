import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {assertPilotStage,todaySlot,isDailyCandidate} from './bsNewsPilot.mjs';
export const AUTO_PATH='/api/admin/blog/handoff-auto';
export const MAX_SIGNATURE_AGE_SECONDS=300;
const fail=(message,status=403)=>{throw Object.assign(Error(message),{status});};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const isKey=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
export function autoKey(env){
 assertPilotStage(env);
 if(env.BLOG_ADMIN_ENABLED!=='true'||env.BLOG_DB_WRITES_ENABLED!=='true'||env.BLOG_NEWS_DAILY_AUTO_ENABLED!=='true'||!isKey(env.BLOG_NEWS_DAILY_HMAC_KEY))fail('NEWS日次自動登録は無効です。',503);
 return env.BLOG_NEWS_DAILY_HMAC_KEY;
}
export function autoEnvelope(request,env,now=Date.now()){
 const key=autoKey(env);
 if(request.method!=='POST'||new URL(request.url).pathname!==AUTO_PATH||new URL(request.url).search)fail('自動登録の要求が無効です。');
 const timestamp=request.headers.get('x-bs-news-timestamp'),signature=request.headers.get('x-bs-news-signature');
 if(!/^\d{10}$/.test(timestamp||'')||!/^[a-f0-9]{64}$/.test(signature||'')||Math.abs(Math.floor(now/1000)-Number(timestamp))>MAX_SIGNATURE_AGE_SECONDS||!todaySlot(now))fail('自動登録の認証または期限が無効です。',401);
 return {key,timestamp,signature};
}
export function signDailyHandoff(key,timestamp,raw,bytes){
 if(!isKey(key)||!/^\d{10}$/.test(String(timestamp)))fail('専用署名の設定が無効です。');
 const msg=['BS-NEWS-DAILY-DRAFT-V1','POST',AUTO_PATH,String(timestamp),hash(raw),hash(bytes)].join('\n');
 return createHmac('sha256',Buffer.from(key,'hex')).update(msg).digest('hex');
}
export function verifyDailyEnvelope(envelope,input,now=Date.now()){
 if(Math.abs(Math.floor(now/1000)-Number(envelope.timestamp))>MAX_SIGNATURE_AGE_SECONDS||!isDailyCandidate(input.p,now))fail('認証期限または原稿の対象日が無効です。',401);
 const expected=signDailyHandoff(envelope.key,envelope.timestamp,input.raw,input.bytes);
 if(!timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(envelope.signature,'hex')))fail('自動登録の署名が一致しません。',401);
}
