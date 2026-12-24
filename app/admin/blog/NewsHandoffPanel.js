'use client';
import {useEffect,useRef,useState} from 'react';
import {MAX_JSON_BYTES,MAX_COVER_BYTES,parseNewsHandoff,matchExisting,verifyCover,editorDocument} from '../../../lib/blog/newsHandoff.mjs';
import s from './blogAdmin.module.css';
export default function NewsHandoffPanel({posts=[],catalogue=null,onPrepare=null,capacity=false}){
 const [items,setItems]=useState([]),[selected,setSelected]=useState(''),[notice,setNotice]=useState(''),[cover,setCover]=useState(null),[imageUrl,setImageUrl]=useState('');
 const token=useRef(0);
 const p=items.find(x=>x.candidate_id===selected),existing=p&&matchExisting(p,posts);
 useEffect(()=>()=>{if(imageUrl)URL.revokeObjectURL(imageUrl);},[imageUrl]);
 const resetCover=()=>{token.current++;setCover(null);setImageUrl('');};
 async function pickJson(e){const f=e.target.files?.[0];e.target.value='';setItems([]);setSelected('');resetCover();setNotice('');if(!f)return;const request=token.current;try{if(f.size>MAX_JSON_BYTES)throw Error('JSONが大きすぎます。');const data=parseNewsHandoff(await f.text());if(request!==token.current)return;setItems(data);setSelected(data[0].candidate_id);}catch(err){if(request===token.current)setNotice(err.message);}}
 async function pickCover(e){const f=e.target.files?.[0];e.target.value='';resetCover();setNotice('');if(!p||!f)return;const selectedId=p.candidate_id,request=token.current;
 try{if(f.size>MAX_COVER_BYTES||f.type!=='image/png'||f.name!==p.cover.filename)throw Error('指定されたPNGファイルを選んでください。');const proven=await verifyCover(p,await f.arrayBuffer());const image=await createImageBitmap(f);try{if(image.width!==1200||image.height!==675)throw Error('実画像の寸法が一致しません。');}finally{image.close();}if(request!==token.current)return;setCover({...proven,id:selectedId});setImageUrl(URL.createObjectURL(f));}catch(err){if(request===token.current)setNotice(err.message);}}
 const verified=!!p&&cover?.id===p.candidate_id&&cover.sha256===p.cover.sha256&&cover.bytes===p.cover.bytes;
 function prepare(){if(!p||!verified||existing||!capacity||!catalogue||!onPrepare)return;try{const doc=editorDocument(p,catalogue);onPrepare(doc);setNotice('編集欄に反映しました。内容を確認してから下書きを保存し、画像は通常の画像登録で追加してください。');}catch(err){setNotice(err.message);}}
 return <section className={s.panel}><h2>制作チームからの受け渡し</h2>
 <p className={s.info}>Museの原稿とMEDIA STUDIOの完成PNGを、記事IDと画像の照合値で確認します。読み込みだけでは保存・公開されません。</p>
 <label className={s.field}>受け渡しJSON<input type="file" accept=".json,application/json" onChange={pickJson}/></label>
 {items.length>0&&<><label className={s.field}>記事を選ぶ<select value={selected} onChange={e=>{setSelected(e.target.value);resetCover();setNotice('');}}>{items.map(x=><option key={x.candidate_id} value={x.candidate_id}>{x.title}</option>)}</select></label>
 <div className={s.block}><strong>{p.title}</strong><p>{p.author} ／ {p.category} ／ {p.candidate_id}</p><p>{p.excerpt}</p><details><summary>本文と出典を確認</summary><p style={{whiteSpace:'pre-wrap'}}>{p.body}</p><ul>{p.sources.map((x,i)=><li key={i}>{x.label} {x.date||''} {x.url||''}</li>)}</ul></details></div>
 <label className={s.field}>対応するPNG（{p.cover.filename}）<input type="file" accept="image/png" onChange={pickCover}/></label>
 {verified&&<><p role="status">画像容量・SHA-256・実寸 1200×675 一致</p>{imageUrl&&<img src={imageUrl} alt={p.cover.alt} style={{width:'100%',maxWidth:480,height:'auto'}}/>}</>}
 <p role="status">{existing?'登録済みの記事です。再登録は行いません。':!capacity?'確認用です。検証記事の登録枠は満杯です。':'出典・原稿・画像の内容は担当者の確認が必要です。'}</p>
 {onPrepare&&<button type="button" className={s.button} disabled={!verified||!!existing||!capacity} onClick={prepare}>編集欄に反映（未保存）</button>}</>}
 {notice&&<p role="status">{notice}</p>}</section>;
}
