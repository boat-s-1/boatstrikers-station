'use client';
import {useState,useRef} from 'react';
import s from '../blogAdmin.module.css';
export default function MangaImportPanel(){
 const [manifest,setManifest]=useState(null),[image,setImage]=useState(null),[status,setStatus]=useState(''),[locked,setLocked]=useState(false);
 const once=useRef(false);
 async function submit(){
  if(once.current||!manifest||!image)return;once.current=true;setLocked(true);setStatus('登録中…');
  try{const form=new FormData();form.set('handoff',await manifest.text());form.set('image',image);
   const r=await fetch('/api/admin/blog/manga',{method:'POST',credentials:'same-origin',body:form});const x=await r.json();
   if(!r.ok||x.status!=='draft'||x.noindex!==true||x.cover_verified!==true||x.episode!==2)throw Error(x.error||'登録結果未確認');
   setStatus('漫画の画像付き下書き登録が完了しました。一般公開はしていません。');location.reload();
  }catch(e){setStatus(e.message+' 再送せず一覧の状態を確認してください。');}
 }
 return <section className={s.panel}><h2>完成漫画を一括登録</h2><p>制作チームの原稿と画像を受け取り、本人限定下書きに自動変換します。</p>
 <label className={s.field}>漫画原稿JSON<input type="file" accept=".json,application/json" disabled={locked} onChange={e=>setManifest(e.target.files?.[0]||null)}/></label>
 <label className={s.field}>完成漫画画像<input type="file" accept="image/png,image/webp" disabled={locked} onChange={e=>setImage(e.target.files?.[0]||null)}/></label>
 <button className={s.primary} type="button" disabled={locked||!manifest||!image} onClick={submit}>画像付き下書きを一括登録</button><p role="status">{status}</p></section>;
}
