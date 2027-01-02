import { notFound, redirect } from 'next/navigation';
import { loadMediaRelease } from '../../../../lib/blog/mediaPublished';
import { loadPublicBlogArticle } from '../../../../lib/blog/publicServer';
import { articleMetadata } from '../../../../lib/blog/articleModel.mjs';
import ArticleDetail from '../../ArticleDetail';
export const dynamic='force-dynamic';
export async function generateMetadata({params}) {
  const {slug}=await params;
  const article=await loadPublicBlogArticle(slug);
  return article?articleMetadata(article,{env:process.env.VERCEL_ENV}):{title:{absolute:'記事が見つかりません｜BOATSTRIKERS BLOG'},robots:{index:false,follow:false}};
}
export default async function ArticlePage({params}) {
  const {slug}=await params;
  const article=await loadPublicBlogArticle(slug);
  if(!article) notFound();
  if(slug.startsWith('bs-minamo-release-')){
    const manga=await loadMediaRelease('minamo',slug);
    if(!manga)notFound();
    redirect('/comic#'+encodeURIComponent(manga.candidate_id));
  }
  return <ArticleDetail article={article}/>;
}
