import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { assertPilotStage, MEDIA_BUCKET, MEDIA_PATH, MEDIA_SOURCE, pilotMediaItem } from './bsNewsPilot.mjs';
export function pilotMediaClient(){assertPilotStage(process.env);if(!process.env.BLOG_SUPABASE_SERVICE_ROLE_KEY)throw Object.assign(Error('専用非公開画像バケットが未設定です。'),{status:503});return createClient(process.env.BLOG_SUPABASE_URL,process.env.BLOG_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});}
export async function findPilotMedia(client=pilotMediaClient()){const {data,error}=await client.from('blog_media').select('id,storage_path,status,public_path,source,alt,width,height').eq('storage_path',MEDIA_PATH).maybeSingle();if(error)throw error;if(data&&!pilotMediaItem(data))throw Object.assign(Error('既存画像の状態が想定と異なります。'),{status:409});return data;}
export async function pilotMediaCatalogue(){const row=await findPilotMedia();return row?[pilotMediaItem(row)]:[];}
export async function assertPrivateBucket(client){if(process.env.BLOG_PRIVATE_MEDIA_BUCKET!==MEDIA_BUCKET)throw Object.assign(Error('専用非公開画像バケットが未設定です。'),{status:503});const {data,error}=await client.storage.getBucket(MEDIA_BUCKET);if(error||!data||data.public!==false)throw Object.assign(Error('非公開画像バケットを確認できません。'),{status:503});}
export {MEDIA_BUCKET,MEDIA_PATH,MEDIA_SOURCE,pilotMediaItem};
