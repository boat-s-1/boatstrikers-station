export const PILOT_BRANCH='verify/blog-ai-drafts-main-20261021';
export const PILOT_SLUG='bs-news-cms-pilot-20261224-01';
export const MEDIA_BUCKET='blog-drafts-staging';
export const MEDIA_PATH='drafts/bs-news-cms-pilot-20261224-01/cover.webp';
export const MEDIA_SOURCE='bs-news-owner-pilot-20261224';
export const MAX_IMAGE_SIZE=2*1024*1024;
export function isPilotBuild(env){return env.VERCEL_ENV==='preview' && env.VERCEL_GIT_COMMIT_REF===PILOT_BRANCH;}
export function isPilotStage(env){return isPilotBuild(env) && /^https:\/\/usieipnicxzzwgrzngtt\.supabase\.co\/?$/.test(env.BLOG_SUPABASE_URL||'');}
export function assertPilotStage(env){if(!isPilotStage(env))throw Object.assign(Error('NEWS専用の検証DB接続を確認できません。'),{status:503});}
export function assertPilotDocument(d,mediaId=null){if(!d||d.noindex!==true||!String(d.title||'').startsWith('【接続試験】')||!Array.isArray(d.blocks)||d.blocks.length>12||d.blocks.some(b=>!['TEXT','HEADING'].includes(b.type))||(d.cover?.media_id&&d.cover.media_id!==mediaId)||d.seo?.og_media_id||d.relations?.length)throw Object.assign(Error('接続試験用の非公開記事と指定画像1枚だけを保存できます。'),{status:400});}
export function pilotMediaItem(row){if(!row||row.status!=='private'||row.public_path!==null||row.storage_path!==MEDIA_PATH||row.source!==MEDIA_SOURCE)return null;return {id:row.id,alt:row.alt,width:row.width,height:row.height,status:'private',public_path:'/api/admin/blog/media/'+row.id};}
