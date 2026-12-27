import {notFound} from 'next/navigation';
import ArticleDetail from '../../../../../blog/ArticleDetail';
import {draftPreviewData,blogAdminReady,blogWritesReady} from '../../../../../../lib/blog/adminData';
import {blogAdminRepository} from '../../../../../../lib/blog/server';
import {isAdminAuthenticated} from '../../../../sync/_lib/adminAuth';
import {readyMediaRelease} from '../../../../../../lib/blog/mediaPublishGuard.mjs';
import PublishMediaButton from './PublishMediaButton';
export const dynamic='force-dynamic';
export const metadata={title:'編集版プレビュー | BOATSTRIKERS BLOG',robots:{index:false,follow:false,nocache:true}};
export default async function DraftPreview({params}){
 if(!await isAdminAuthenticated()||!blogAdminReady())notFound();
 const {id}=await params;let article,editor;
 try{editor=await blogAdminRepository().editor(id);article=await draftPreviewData(id);const after=await blogAdminRepository().editor(id);if(after.version!==editor.version)notFound();}
 catch(e){if(e.code==='P0002'||e.status===404)notFound();throw e;}
 const ready=blogWritesReady()&&readyMediaRelease(editor,editor.version)&&Boolean(article.media[editor.document.cover.media_id]);
 const h=editor.document.seo?.bs_media_release;
 return <ArticleDetail article={article} preview="draft">{ready?<PublishMediaButton id={id} version={editor.version} destination={h.kind==='news'?'/news/editorial/'+editor.slug:'/comic#'+h.candidate_id}/>:null}</ArticleDetail>;
}
