import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { assertPilotStage, MEDIA_BUCKET, MEDIA_SOURCE, PILOT_SLUG, PILOT_SLUGS, mediaPath, mediaSlug, pilotMediaItem } from './bsNewsPilot.mjs';
export function pilotMediaClient(){assertPilotStage(process.env);if(!process.env.BLOG_SUPABASE_SERVICE_ROLE_KEY)throw Object.assign(Error('専用非公開画像バケットが未設定です。'),{status:503});return createClient(process.env.BLOG_SUPABASE_URL,process.env.BLOG_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});}
const columns='id,storage_path,status,public_path,source,alt,width,height';
export async function findPilotMedia(client=pilotMediaClient(),slug=PILOT_SLUG){const {data,error}=await client.from('blog_media').select(columns).eq('storage_path',mediaPath(slug)).maybeSingle();if(error)throw error;if(data&&!pilotMediaItem(data,slug))throw Object.assign(Error('既存画像の状態が想定と異なります。'),{status:409});return data;}
export async function findPilotMediaId(client,id){const {data,error}=await client.from('blog_media').select(columns).in('storage_path',PILOT_SLUGS.map(mediaPath)).eq('id',id).maybeSingle();if(error)throw error;return mediaSlug(data)?data:null;}
export async function pilotMediaCatalogue(slug=PILOT_SLUG){const row=await findPilotMedia(pilotMediaClient(),slug);return row?[pilotMediaItem(row,slug)]:[];}
export async function assertPrivateBucket(client){if(process.env.BLOG_PRIVATE_MEDIA_BUCKET!==MEDIA_BUCKET)throw Object.assign(Error('専用非公開画像バケットが未設定です。'),{status:503});const {data,error}=await client.storage.getBucket(MEDIA_BUCKET);if(error||!data||data.public!==false)throw Object.assign(Error('非公開画像バケットを確認できません。'),{status:503});}
export {MEDIA_BUCKET,MEDIA_SOURCE,pilotMediaItem};
