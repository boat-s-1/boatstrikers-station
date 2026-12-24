import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {adminCatalogue,blogWritesReady} from '../../../../lib/blog/adminData';
import {readPilotPost} from '../../../../lib/blog/bsNewsPilotServer';
import {PILOT_SLUG} from '../../../../lib/blog/bsNewsPilot.mjs';
import BlogEditor from '../BlogEditor';
export const dynamic='force-dynamic';
export default async function Page(){const post=await readPilotPost();if(post)redirect(`/admin/blog/posts/${post.id}`);const catalogue=await adminCatalogue();const a=catalogue.authors.find(x=>x.character_key==='ichika'),c=catalogue.categories[0];const doc={schema_version:1,title:'【接続試験】BS NEWS 投稿確認',excerpt:'本人限定の投稿テストです。',category_id:c?.id??null,seo:{},cover:{},noindex:true,author_ids:a?[a.id]:[],tag_ids:[],relations:[],blocks:[{id:randomUUID(),type:'TEXT',data:{text:'管理画面から保存した記事がNEWSに表示されることを確認します。一般公開記事ではありません。'}}]};return <BlogEditor catalogue={catalogue} writable={blogWritesReady()} newsDestination initialNewsSlug={PILOT_SLUG} initialDocument={doc} pilotOnly/>;}
