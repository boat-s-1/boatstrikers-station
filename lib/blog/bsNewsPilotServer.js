import 'server-only';
import { isAdminAuthenticated } from '../../app/admin/sync/_lib/adminAuth';
import { assertPilotStage,PILOT_SLUG,requirePilotSlug,assertDraftPost,assertPilotDocument,newestFirst } from './bsNewsPilot.mjs';
import { adminPosts,draftPreviewData,editorData } from './adminData';
export async function requirePilotOwner(){assertPilotStage(process.env);if(!await isAdminAuthenticated().catch(()=>false))throw Object.assign(Error('管理者ログインが必要です。'),{status:401});}
export async function readPilotPosts(){await requirePilotOwner();return newestFirst((await adminPosts()).map(assertDraftPost));}
export async function readPilotPost(slug=PILOT_SLUG){await requirePilotOwner();const [post]=await adminPosts(requirePilotSlug(slug));if(!post)return null;return assertDraftPost(post);}
export async function readPilotPostById(id){await requirePilotOwner();return (await readPilotPosts()).find(p=>p.id===id)||null;}
export async function readPilotData(id){const p=await readPilotPostById(id);if(!p)return null;const data=await editorData(p.id,p.slug);if(data.editor.slug!==p.slug)throw Object.assign(Error('記事の識別情報が不一致です。'),{status:409});assertPilotDocument(data.editor.document,data.catalogue.media[0]?.id??null);return data;}
async function articleFor(p){const a=await draftPreviewData(p.id,p.slug);if(a.post.slug!==p.slug)throw Object.assign(Error('記事の識別情報が不一致です。'),{status:409});assertPilotDocument(a.document,Object.keys(a.media)[0]??null);return {...a,post:{...a.post,saved_at:p.updated_at},pilotDraft:true};}
export async function readPilotArticle(slug=PILOT_SLUG){const p=await readPilotPost(slug);return p?articleFor(p):null;}
export async function readPilotArticles(){return Promise.all((await readPilotPosts()).map(articleFor));}
