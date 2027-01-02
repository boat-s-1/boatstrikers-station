import {createHash,createPublicKey,verify} from 'node:crypto';
export const PATH='/api/media/ichika-draft-intake', MAX_BODY=4300000;
export const sha256=x=>createHash('sha256').update(x).digest('hex');
export const signingMessage=(time,body)=>Buffer.from('BS-ICHIKA-PROD-DRAFT-V1\nPOST\n'+PATH+'\n'+time+'\n'+sha256(body),'utf8');
const fail=(message='登録条件不一致',status=400)=>{throw Object.assign(Error(message),{status});};
const check=(test,message,status)=>{if(!test)fail(message,status);};
const keys=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k.split(',').sort().join(',');
const str=(x,n)=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
const url=x=>{try{const u=new URL(x);return u.protocol==='https:'&&!u.username&&!u.password&&str(x,1500);}catch{return false;}};
export function dailyOpen(day,now=Date.now()){
 const t=new Date(now+9*3600000);return date(day)&&day>='2027-01-02'&&day<='2027-01-23'&&t.toISOString().slice(0,10)===day&&t.getUTCHours()>=17&&t.getUTCHours()<23;
}
export function verifyIntake({timestamp,signature,body,publicKey,now=Date.now()}){
 check(/^\d{13}$/.test(timestamp||'')&&Math.abs(now-Number(timestamp))<=120000&&/^[A-Za-z0-9_-]{86}$/.test(signature||'')&&publicKey&&Buffer.isBuffer(body)&&body.length<=MAX_BODY,'認証失敗',403);
 try{const k=createPublicKey({key:Buffer.from(publicKey,'base64'),format:'der',type:'spki'});if(k.asymmetricKeyType!=='ed25519'||!verify(null,signingMessage(timestamp,body),k,Buffer.from(signature,'base64url')))throw Error();}catch{fail('認証失敗',403);}
}
export function decodeIntake(body,now=Date.now()){
 check(Buffer.isBuffer(body)&&body.length<=MAX_BODY);
 let x,m;try{x=JSON.parse(body.toString('utf8'));m=JSON.parse(x.manifest);}catch{fail();}
 check(keys(x,'kind,manifest,filename,image,registration_day,news_status,minamo_status')&&x.kind==='ichika'&&typeof x.manifest==='string'&&Buffer.byteLength(x.manifest)<=262144);
 check(dailyOpen(x.registration_day,now)&&['NEWS_SAVED','DAY_CLOSED_NO_SEND'].includes(x.news_status)&&['MINAMO_SAVED','DAY_CLOSED_NO_SEND'].includes(x.minamo_status),'日次条件不一致',403);
 check(keys(m,'schema,candidate_id,curriculum_no,registration_day,title,summary,script,takeaway,article,sources,image,draft,scheduled')&&m.schema==='bs-ichika-handoff/1'&&Number.isInteger(m.curriculum_no)&&m.curriculum_no>=1&&m.curriculum_no<=999&&m.candidate_id==='ICHIKA-CURRICULUM-'+String(m.curriculum_no).padStart(3,'0')&&m.registration_day===x.registration_day&&m.draft===true&&m.scheduled===false);
 check(str(m.title,150)&&str(m.summary,1000)&&Array.isArray(m.script)&&m.script.length>=4&&m.script.length<=6&&m.script.every(s=>str(s,600))&&str(m.takeaway,500));
 check(keys(m.article,'kicker,lead,sections')&&str(m.article.kicker,80)&&str(m.article.lead,1000)&&Array.isArray(m.article.sections)&&m.article.sections.length>=1&&m.article.sections.length<=12&&m.article.sections.every(s=>keys(s,'heading,body')&&str(s.heading,120)&&str(s.body,2000)));
 check(Array.isArray(m.sources)&&m.sources.length>=1&&m.sources.length<=10&&m.sources.every(s=>keys(s,'title,url,date')&&str(s.title,200)&&url(s.url)&&date(s.date)&&s.date<=x.registration_day));
 const i=m.image;
 check(keys(i,'filename,bytes,sha256,width,height,alt')&&x.filename===i.filename&&i.filename==='BS-'+m.candidate_id+'.png'&&Number.isInteger(i.bytes)&&i.bytes>24&&i.bytes<=3145728&&/^[a-f0-9]{64}$/.test(i.sha256)&&Number.isInteger(i.width)&&Number.isInteger(i.height)&&i.width>=600&&i.height/i.width>=1.3&&i.height/i.width<=3&&i.width*i.height<=16000000&&str(i.alt,300));
 check(typeof x.image==='string'&&x.image.length<=4194304&&/^[A-Za-z0-9+/]+={0,2}$/.test(x.image));
 const bytes=Buffer.from(x.image,'base64');
 check(bytes.toString('base64')===x.image&&bytes.length===i.bytes&&sha256(bytes)===i.sha256&&bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))&&bytes.subarray(12,16).toString()==='IHDR'&&bytes.readUInt32BE(16)===i.width&&bytes.readUInt32BE(20)===i.height,'画像照合不一致');
 return {m,bytes,manifestHash:sha256(x.manifest),news:x.news_status,minamo:x.minamo_status};
}
export async function register(input,d){
 const {m,bytes,manifestHash,news,minamo}=input,day=m.registration_day,issue_no=String(1000+m.curriculum_no),path='ichika-books/sensei/auto-daily/'+day+'.png';
 await d.checkBucket();
 for(const [kind,status,saved] of [['news',news,'NEWS_SAVED'],['minamo',minamo,'MINAMO_SAVED']]){
  const state=await d.priority(kind,day);
  check(status===saved?state==='complete':state==='absent','先行登録の照合未成立',409);
 }
 const rows=await d.history();
 check(!rows.some(r=>r.issue_no===issue_no||r.title.normalize('NFKC').replace(/\s/g,'')===m.title.normalize('NFKC').replace(/\s/g,'')||(r.page_paths||[]).some(p=>p.path===path)||r.article?.bs_ichika_draft?.candidate_id===m.candidate_id),'重複・日次枠使用済み',409);
 await d.validateImage(bytes,m.image);
 check(dailyOpen(day,d.now()),'承認時間外',403);
 // A deterministic, non-upsert object is the daily concurrency gate.
 await d.upload(path,bytes);
 check(sha256(await d.download(path))===m.image.sha256,'画像保存確認未成立・再送禁止',409);
 const row={series:'sensei',issue_no,number_label:'第'+m.curriculum_no+'話',title:m.title,summary:m.summary,page_paths:[{page:1,path}],article:{...m.article,bs_ichika_draft:{candidate_id:m.candidate_id,registration_day:day,manifest_sha256:manifestHash,image_sha256:m.image.sha256,sources:m.sources}},status:'draft',published_at:null};
 const stored=await d.insert(row);
 check(stored?.id&&stored.series==='sensei'&&stored.issue_no===issue_no&&stored.title===m.title&&stored.status==='draft'&&stored.published_at===null&&stored.page_paths?.length===1&&stored.page_paths[0]?.path===path&&stored.article?.bs_ichika_draft?.manifest_sha256===manifestHash,'DB保存確認未成立・再送禁止',409);
 return {status:'draft',registration_day:day,candidate_id:m.candidate_id,issue_no,id:stored.id,image_verified:true,published_at:null};
}
