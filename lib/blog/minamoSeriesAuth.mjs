import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {isIntakeOpen,parseManifest} from './minamoSeries.mjs';
export const AUTO_PATH='/api/admin/blog/manga-auto';
const fail=(m,status=403)=>{throw Object.assign(Error(m),{status});};
const hash=b=>createHash('sha256').update(b).digest('hex');
const safeKey=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
export function sign(key,timestamp,raw,bytes){
 if(!safeKey(key)||!/^\d{10}$/.test(String(timestamp)))fail('専用署名が無効です。');
 return createHmac('sha256',Buffer.from(key,'hex')).update(['BS-MINAMO-DAILY-DRAFT-V2','POST',AUTO_PATH,String(timestamp),hash(raw),hash(bytes)].join('\n')).digest('hex');
}
const timely=(t,now)=>/^\d{10}$/.test(t||'')&&Math.abs(Math.floor(now/1000)-Number(t))<=300&&isIntakeOpen(now);
export function envelope(req,env,now=Date.now()){
 const key=env.BLOG_MINAMO_DAILY_HMAC_KEY;
 if(env.BLOG_MINAMO_DAILY_AUTO_ENABLED!=='true'||env.BLOG_ADMIN_ENABLED!=='true'||env.BLOG_DB_WRITES_ENABLED!=='true'||!safeKey(key))fail('漫画自動登録は停止中です。',503);
 if(req.method!=='POST'||new URL(req.url).pathname!==AUTO_PATH||new URL(req.url).search)fail('対象外の要求です。');
 const timestamp=req.headers.get('x-bs-minamo-timestamp'),signature=req.headers.get('x-bs-minamo-signature');
 if(!timely(timestamp,now)||!/^[a-f0-9]{64}$/.test(signature||''))fail('署名または期限が無効です。',401);
 return {key,timestamp,signature};
}
export function verify(e,input,now=Date.now()){
 if(!timely(e.timestamp,now))fail('期限が無効です。',401);
 const expected=sign(e.key,e.timestamp,input.raw,input.bytes);
 if(!timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(e.signature,'hex')))fail('署名が一致しません。',401);
 return parseManifest(input.raw,input.bytes,input.filename,now);
}
