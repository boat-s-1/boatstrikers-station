import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {adminCatalogue,blogWritesReady} from '../../../../lib/blog/adminData';
import {readPilotPosts} from '../../../../lib/blog/bsNewsPilotServer';
import {LEGACY_SLUGS} from '../../../../lib/blog/bsNewsPilot.mjs';
import BlogEditor from '../BlogEditor';
export const dynamic='force-dynamic';
export default async function Page(){const posts=await readPilotPosts(),slug=LEGACY_SLUGS.find(s=>!posts.some(p=>p.slug===s));if(!slug)redirect('/admin/blog?destination=news');const catalogue=await adminCatalogue(slug);const a=catalogue.authors.find(x=>x.character_key==='ichika'),c=catalogue.categories[0];const doc={schema_version:1,title:'【接続試験】',excerpt:'',category_id:c?.id??null,seo:{},cover:{},noindex:true,author_ids:a?[a.id]:[],tag_ids:[],relations:[],blocks:[{id:randomUUID(),type:'TEXT',data:{text:''}}]};return <BlogEditor catalogue={catalogue} writable={blogWritesReady()} newsDestination initialNewsSlug={slug} initialDocument={doc} handoffPosts={posts.map(p=>({id:p.id,slug:p.slug,title:p.title}))} pilotOnly/>;}
