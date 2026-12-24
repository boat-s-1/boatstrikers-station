export const PILOT_BRANCH='verify/blog-ai-drafts-main-20261021';
export const PILOT_SLUG='bs-news-cms-pilot-20261224-01';
export function isPilotBuild(env){return env.VERCEL_ENV==='preview' && env.VERCEL_GIT_COMMIT_REF===PILOT_BRANCH;}
export function isPilotStage(env){return isPilotBuild(env) && /^https:\/\/usieipnicxzzwgrzngtt\.supabase\.co\/?$/.test(env.BLOG_SUPABASE_URL||'');}
export function assertPilotStage(env){if(!isPilotStage(env))throw Object.assign(Error('NEWS専用の検証DB接続を確認できません。'),{status:503});}
export function assertPilotDocument(d){if(!d||d.noindex!==true||!String(d.title||'').startsWith('【接続試験】')||!Array.isArray(d.blocks)||d.blocks.length>12||d.blocks.some(b=>!['TEXT','HEADING'].includes(b.type))||d.cover?.media_id||d.seo?.og_media_id||d.relations?.length)throw Object.assign(Error('接続試験用の非公開テキスト記事だけを保存できます。'),{status:400});}
