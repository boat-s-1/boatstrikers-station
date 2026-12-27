import 'server-only';
import {loadPublicBlogIndex,loadPublicBlogArticle} from './publicServer';
import {selectMediaRelease} from './mediaProductionDraft.mjs';
// Only anonymous RLS loader. Check media belongs to the published snapshot.
const mediaPath=id=>'/api/blog/media/'+id+'.png';
export async function loadMediaRelease(kind,slug){
 const article=await loadPublicBlogArticle(slug);
 if(!article)return null;
 const {post,document:doc}=article;
 const item=selectMediaRelease({...post,revision:{id:post.published_revision_id,post_id:post.id,title:doc.title,excerpt:doc.excerpt,seo:doc.seo,cover:doc.cover}},kind);
 if(!item)return null;
 const image=article.media[item.mediaId];
 if(!image||image.public_path!==mediaPath(item.mediaId)||!Number.isInteger(image.width)||!Number.isInteger(image.height)||image.width<1||image.height<1)return null;
 return {...item,article,image:image.public_path,width:image.width,height:image.height,alt:image.alt||doc.cover.alt||doc.title};
}
export async function loadMediaList(kind){
 const index=await loadPublicBlogIndex();
 const items=index.posts.map(p=>selectMediaRelease(p,kind)).filter(Boolean);
 const ordered=items.sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt));
 const full=await Promise.all(ordered.map(item=>loadMediaRelease(kind,item.slug).catch(()=>null)));
 return full.filter(Boolean);
}
