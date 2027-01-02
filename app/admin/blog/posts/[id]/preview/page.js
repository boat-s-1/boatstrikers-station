import {notFound} from 'next/navigation';
import ArticleDetail from '../../../../../blog/ArticleDetail';
import Link from 'next/link';
import school from '../../../../../comic/MinamoSchool.module.css';
import {draftPreviewData,blogAdminReady,blogWritesReady} from '../../../../../../lib/blog/adminData';
import {blogAdminRepository} from '../../../../../../lib/blog/server';
import {isAdminAuthenticated} from '../../../../sync/_lib/adminAuth';
import {readyMediaRelease} from '../../../../../../lib/blog/mediaPublishGuard.mjs';
import PublishMediaButton from './PublishMediaButton';
export const dynamic='force-dynamic';
export const metadata={title:'編集版プレビュー | BoatStrikers',robots:{index:false,follow:false,nocache:true}};
export default async function DraftPreview({params}){
 if(!await isAdminAuthenticated()||!blogAdminReady())notFound();
 const {id}=await params;let article,editor;
 try{editor=await blogAdminRepository().editor(id);article=await draftPreviewData(id);const after=await blogAdminRepository().editor(id);if(after.version!==editor.version)notFound();}
 catch(e){if(e.code==='P0002'||e.status===404)notFound();throw e;}
 const ready=blogWritesReady()&&readyMediaRelease(editor,editor.version)&&Boolean(article.media[editor.document.cover.media_id]);
 const h=editor.document.seo?.bs_media_release;
 const destination=ready?(h.kind==='news'?'/news/editorial/'+editor.slug:'/comic#'+h.candidate_id):null;
 const publish=ready?<PublishMediaButton id={id} version={editor.version} destination={destination}/>:null;
 if(editor.slug.startsWith('bs-minamo-release-')&&h?.kind==='minamo'){
  const doc=article.document;
  const cover=article.media[doc.cover?.media_id];
  const image=cover?.public_path==='/api/admin/blog/media/'+doc.cover?.media_id?cover.public_path:null;
  return <main className={school.page}>
   <div className={school.content}>
    <nav aria-label="管理画面" style={{marginBottom:16}}><Link href="/admin/blog">← 投稿管理へ戻る</Link></nav>
    <section className={school.section} aria-label="みなも学園の掲載確認">
     <div className={school.sectionHead}><h2>私立みなも学園｜4コマ漫画</h2></div>
     <p role="status" style={{margin:'12px 0'}}>掲載先：みなも学園　／　編集版・非公開プレビュー</p>
     <article className={school.mangaEntry}>
      <header className={school.mangaInfo} style={{padding:16}}><span className={school.mangaSeries}>ふなけん研究部の日常</span><h3>{doc.title}</h3><p>{doc.excerpt}</p></header>
      <div className={school.mangaReader}>
       {image?<img className={school.mangaArtwork} src={image} alt={doc.cover.alt||cover.alt||doc.title} />:<p role="alert">漫画画像を確認できません。管理一覧で状態を確認してください。</p>}
       <details className={school.mangaTranscript}><summary>台詞をテキストで読む</summary><ol>{doc.blocks.filter(b=>b.type==='TEXT').map(b=><li key={b.id}>{b.data.text}</li>)}</ol></details>
      </div>
     </article>
     {image?publish:null}
    </section>
   </div>
  </main>;
 }
 return <ArticleDetail article={article} preview="draft">{publish}</ArticleDetail>;
}
