import {dailyOpen,KINDS} from './mediaDailyPolicy.mjs';
import {createHash,createPublicKey,verify} from 'node:crypto';
export const INTAKE_PATH='/api/media/draft-intake';
export const MAX_BODY=4300000;
export const FIRST={news:{candidate:'2026-12-27-NEWS-01',manifest:'9a846f8282988e11879f7efb4abfd73298a97539c939845ca53a1e56abcf0c63'},minamo:{candidate:'2026-12-22-GAKUEN-01',manifest:'a392464f16f826362f611b27425e7a59d08be0ff9954a9e9558c9eb1bab1b9a5'}};
const fail=(message='登録条件が一致しません。',status=400)=>{throw Object.assign(Error(message),{status});};
export const sha256=x=>createHash('sha256').update(x).digest('hex');
export const signingMessage=(time,body)=>Buffer.from('BS-MEDIA-PROD-DRAFT-V1\nPOST\n'+INTAKE_PATH+'\n'+time+'\n'+sha256(body),'utf8');
export function verifyIntake({timestamp,signature,body,publicKey,now=Date.now()}){
 if(!/^\d{13}$/.test(timestamp||'')||Math.abs(now-Number(timestamp))>120000||!/^[-_a-zA-Z0-9]{86}$/.test(signature||'')||!publicKey||!body||body.length>MAX_BODY)fail('認証に失敗しました。',403);
 try{const key=createPublicKey({key:Buffer.from(publicKey,'base64'),format:'der',type:'spki'});if(key.asymmetricKeyType!=='ed25519'||!verify(null,signingMessage(timestamp,body),key,Buffer.from(signature,'base64url')))throw Error();}catch{fail('認証に失敗しました。',403);}
}
export function decodeIntake(body,now=Date.now()){
 let input;try{input=JSON.parse(body.toString('utf8'))}catch{fail();}
 const keys=Object.keys(input||{}).sort().join(',');
 const daily=keys==='filename,image,kind,manifest,news_status,registration_day';
 if(!input||(!daily&&keys!=='filename,image,kind,manifest')||!KINDS.includes(input.kind)||typeof input.manifest!=='string'||Buffer.byteLength(input.manifest)>262144||typeof input.filename!=='string'||typeof input.image!=='string'||input.image.length>4194304||!/^[A-Za-z0-9+/]+={0,2}$/.test(input.image))fail();
 if(daily){if(!dailyOpen(input.kind,input.registration_day,now)||!(input.kind==='news'?input.news_status==='NEWS_JOB':['NEWS_SAVED','DAY_CLOSED_NO_SEND'].includes(input.news_status)))fail('日次登録条件が一致しません。',403);}
 else if(sha256(input.manifest)!==FIRST[input.kind].manifest)fail('初回原稿は固定値のみです。');
 const bytes=Buffer.from(input.image,'base64');if(bytes.toString('base64')!==input.image)fail();
 return {kind:input.kind,raw:input.manifest,filename:input.filename,bytes,...(daily?{registration_day:input.registration_day,news_status:input.news_status}:{})};
}
