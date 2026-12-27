export const PILOT_BRANCH='verify/blog-ai-drafts-main-20261021';
export const PILOT_SLUG='bs-news-cms-pilot-20261224-01';
export const LEGACY_SLUGS=Object.freeze(Array.from({length:9},(_,i)=>'bs-news-cms-pilot-20261224-'+String(i+1).padStart(2,'0')));
// One immutable slot for each JST collection date. No unbounded wildcard, no schema changes.
export const DAILY_DATES=Object.freeze(Array.from({length:30},(_,i)=>new Date(Date.UTC(2026,11,25+i)).toISOString().slice(0,10)));
export const dailySlug=date=>'bs-news-cms-pilot-daily-'+date.replaceAll('-','');
export const DAILY_SLUGS=Object.freeze(DAILY_DATES.map(dailySlug));
export const PILOT_SLUGS=Object.freeze([...LEGACY_SLUGS,...DAILY_SLUGS]);
export function jstDay(now=Date.now()){return new Date(now+9*60*60*1000).toISOString().slice(0,10);}
export function todaySlot(now=Date.now()){const day=jstDay(now);return DAILY_DATES.includes(day)?dailySlug(day):null;}
export function isDailyCandidate(p,now=Date.now()){return p?.kind==='news'&&typeof p.candidate_id==='string'&&/^\d{4}-\d{2}-\d{2}-NEWS-\d{2,3}$/.test(p.candidate_id)&&p.candidate_id.slice(0,10)===jstDay(now)&&todaySlot(now)!==null;}
export function hasDailyCapacity(posts,now=Date.now()){const slot=todaySlot(now);return Boolean(slot&&LEGACY_SLUGS.every(s=>posts.some(p=>p.slug===s))&&!posts.some(p=>p.slug===slot));}
export function requireLegacySlug(slug){if(!LEGACY_SLUGS.includes(slug))throw Object.assign(Error('日次枠は確認済み原稿と画像の一括登録専用です。'),{status:403});return slug;}
export const MEDIA_BUCKET='blog-drafts-staging';
export const MEDIA_SOURCE='bs-news-owner-pilot-20261224';
export const MAX_IMAGE_SIZE=2*1024*1024;
export function isPilotSlug(slug){return typeof slug==='string'&&PILOT_SLUGS.includes(slug);}
export function requirePilotSlug(slug){if(!isPilotSlug(slug))throw Object.assign(Error('指定された本人限定検証記事のみ利用できます。'),{status:404});return slug;}
export function mediaPath(slug){return 'drafts/'+requirePilotSlug(slug)+'/cover.webp';}
export const MEDIA_PATH=mediaPath(PILOT_SLUG);
export function isPilotBuild(env){return env.VERCEL_ENV==='preview' && env.VERCEL_GIT_COMMIT_REF===PILOT_BRANCH;}
export function isPilotStage(env){return isPilotBuild(env) && /^https:\/\/usieipnicxzzwgrzngtt\.supabase\.co\/?$/.test(env.BLOG_SUPABASE_URL||'');}
export function assertPilotStage(env){if(!isPilotStage(env))throw Object.assign(Error('NEWS専用の検証DB接続を確認できません。'),{status:503});}
export function assertPilotDocument(d,mediaId=null){if(!d||d.noindex!==true||!String(d.title||'').startsWith('【接続試験】')||!Array.isArray(d.blocks)||d.blocks.length>12||d.blocks.some(b=>!['TEXT','HEADING'].includes(b.type))||(d.cover?.media_id&&d.cover.media_id!==mediaId)||d.seo?.og_media_id||d.relations?.length)throw Object.assign(Error('非公開の検証記事と記事ごとの指定画像1枚だけを保存できます。'),{status:400});}
export function pilotMediaItem(row,slug=PILOT_SLUG){if(!row||row.status!=='private'||row.public_path!==null||row.storage_path!==mediaPath(slug)||row.source!==MEDIA_SOURCE)return null;return {id:row.id,alt:row.alt,width:row.width,height:row.height,status:'private',public_path:'/api/admin/blog/media/'+row.id};}
export function mediaSlug(row){const slug=PILOT_SLUGS.find(s=>row?.storage_path===mediaPath(s));return slug&&pilotMediaItem(row,slug)?slug:null;}
export function assertDraftPost(post){if(!post||!isPilotSlug(post.slug)||post.state!=='draft'||post.published_revision_id||post.scheduled_revision_id)throw Object.assign(Error('検証記事の非公開状態が想定と異なります。'),{status:409});return post;}
export function newestFirst(posts){return [...posts].sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at))||a.slug.localeCompare(b.slug));}
