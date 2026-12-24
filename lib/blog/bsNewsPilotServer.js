import 'server-only';
import { isAdminAuthenticated } from '../../app/admin/sync/_lib/adminAuth';
import { assertPilotStage,PILOT_SLUG } from './bsNewsPilot.mjs';
import { adminPosts,draftPreviewData,editorData } from './adminData';
export async function requirePilotOwner(){assertPilotStage(process.env);if(!await isAdminAuthenticated().catch(()=>false))throw Object.assign(Error('管理者ログインが必要です。'),{status:401});}
export async function readPilotPost(){await requirePilotOwner();const [post]=await adminPosts(PILOT_SLUG);if(!post)return null;if(post.slug!==PILOT_SLUG||post.state!=='draft'||post.published_revision_id||post.scheduled_revision_id)throw Object.assign(Error('試験記事の状態が想定と異なります。'),{status:409});return post;}
export async function readPilotData(id){const p=await readPilotPost();if(!p||(id&&p.id!==id))return null;return editorData(p.id);}
export async function readPilotArticle(){const p=await readPilotPost();if(!p)return null;const a=await draftPreviewData(p.id);return {...a,post:{...a.post,saved_at:p.updated_at},pilotDraft:true};}
