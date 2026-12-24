/* Single new draft, bounded to slot 09. No publish, scheduler, external fetch or retry. */
import {parseNewsHandoff,verifyCover,editorDocument,matchExisting,MAX_JSON_BYTES,MAX_COVER_BYTES} from './newsHandoff.mjs';
import {PILOT_SLUGS,assertDraftPost,assertPilotDocument} from './bsNewsPilot.mjs';
export const IMPORT_SLOT='bs-news-cms-pilot-20261224-09';
export const IMPORT_MAX_BYTES=MAX_JSON_BYTES+MAX_COVER_BYTES+65536;
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
export async function validateImportForm(form){
 const keys=[...form.keys()];
 if(keys.length!==2||!keys.includes('handoff')||!keys.includes('cover'))fail('原稿JSONとPNGを1件ずつ指定してください。');
 const raw=form.get('handoff'),file=form.get('cover');
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_JSON_BYTES)fail('原稿JSONの容量を確認してください。');
 if(!(file instanceof File)||file.type!=='image/png'||file.size<1||file.size>MAX_COVER_BYTES)fail('2MB以下の完成PNGが必要です。');
 let items;try{items=parseNewsHandoff(raw);}catch(e){fail(e.message);}
 if(items.length!==1||items[0].kind!=='news')fail('今回の一括登録はNEWS記事1件だけに限定します。');
 const p=items[0];
 if(file.name!==p.cover.filename)fail('固定画像名が一致しません。');
 const bytes=new Uint8Array(await file.arrayBuffer());
 try{await verifyCover(p,bytes);}catch(e){fail(e.message);}
 return {p,bytes};
}
export async function importValidatedNews({p,bytes},deps){
 // Re-validate at server boundary before any mutation; all external resources are fixed by the caller.
 await verifyCover(p,bytes);
 const posts=await deps.readPosts();
 if(matchExisting(p,posts))fail('同一記事は登録済みです。新規登録しません。',409);
 if(!PILOT_SLUGS.includes(IMPORT_SLOT)||posts.length!==8||posts.some(x=>x.slug===IMPORT_SLOT)||PILOT_SLUGS.slice(0,8).some(s=>!posts.some(p=>p.slug===s)))fail('9本目専用の未使用枠を確認できません。',409);
 posts.forEach(assertDraftPost);
 const catalogue=await deps.catalogue(IMPORT_SLOT);
 const doc=editorDocument(p,catalogue);
 assertPilotDocument(doc);
 deps.validateDocument(doc);
 // Image decoding + storage/bucket preflight before all mutations.
 const converted=await deps.prepareImage(bytes);
 await deps.preflightMedia(IMPORT_SLOT);
 // Unique fixed slug is the single-use boundary. No overwrite and no retry on any uncertain outcome.
 let created;
 try{created=await deps.create(IMPORT_SLOT,doc);}catch{fail('下書き作成の結果を確認できません。再実行せず管理一覧を確認してください。',409);}
 if(!created?.id||created.version!==1)fail('下書き作成結果が不明です。再実行せず管理一覧を確認してください。',409);
 const fields=['schema_version','title','excerpt','category_id','seo','cover','noindex','author_ids','tag_ids','relations','blocks'];
 const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
 const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 let editor;
 try{
  editor=await deps.editor(created.id);
  if(editor.slug!==IMPORT_SLOT||editor.state!=='draft'||editor.version!==created.version||fields.some(k=>!same(editor.document[k],doc[k])))throw Error('changed draft');
 }catch{fail('作成した下書きの版を確認できません。画像登録前に停止しました。',409);}
 let media;
 try{media=await deps.storeMedia(IMPORT_SLOT,converted,p.cover.alt);}catch{fail('下書きは作成されました。画像登録の状態を管理画面で確認してください。再実行しないでください。',409);}
 if(!media?.id||media.status!=='private')fail('下書きは作成されましたが画像状態が不明です。再実行せず確認してください。',409);
 const finalDoc={...doc,cover:{media_id:media.id,alt:p.cover.alt}};
 try{
  assertPilotDocument(finalDoc,media.id);
  deps.validateDocument(finalDoc);
  // A concurrent change after the first read is rejected by the existing versioned RPC.
  await deps.save(created.id,editor.version,finalDoc);
  const confirmed=await deps.editor(created.id);
  if(confirmed.slug!==IMPORT_SLOT||confirmed.state!=='draft'||confirmed.version!==created.version+1||fields.some(k=>!same(confirmed.document[k],finalDoc[k])))throw Error('unconfirmed');
  const persisted=(await deps.readPosts()).find(x=>x.id===created.id);
  assertDraftPost(persisted);
 }catch{fail('記事と画像の保存確認が未完了です。再実行せず、既存の下書きを確認してください。',409);}
 return {id:created.id,slug:IMPORT_SLOT,candidate_id:p.candidate_id,status:'draft',noindex:true,cover_verified:true};
}
