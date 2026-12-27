'use client';
import {useState} from 'react';
import Link from 'next/link';
export default function PublishMediaButton({id,version,destination}){
 const [state,setState]=useState('ready');
 async function publish(){
  if(state!=='ready')return;setState('sending');
  try{
   const res=await fetch('/api/admin/blog/posts/'+id+'/release',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version,publish_at:null}),cache:'no-store'});
   if(!res.ok)throw Error();
   setState('published');
  }catch{setState('unknown');}
 }
 return <section style={{border:'1px solid #bdd7e4',borderRadius:12,padding:20,margin:'24px 0',background:'#f3faff'}}>
  <h2>公開確認</h2><p>上の完成品を確認し、問題がなければ本番サイトに公開できます。</p>
  {state==='published'?<p role="status">公開処理完了。 <Link href={destination}>公開ページで確認する ›</Link></p>:<button type="button" onClick={publish} disabled={state!=='ready'} style={{padding:'14px 22px',border:0,borderRadius:8,color:'#fff',background:'#087b9e',fontWeight:700,cursor:'pointer'}}>{state==='sending'?'公開処理中…':'この内容で公開する'}</button>}
  {state==='unknown'?<p role="alert">公開結果が不明です。再送せず管理一覧で状態を確認してください。</p>:null}
  <p><Link href="/admin/blog">管理一覧へ戻る</Link></p>
 </section>
}
