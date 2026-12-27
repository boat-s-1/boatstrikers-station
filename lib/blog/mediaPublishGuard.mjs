import {releaseSlug,dailyDate} from './mediaDailyPolicy.mjs';
import {FIRST} from './mediaIntakeAuth.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isMediaRelease(slug){return typeof slug==='string'&&/^bs-(news|minamo)-release-/.test(slug);}
export function readyMediaRelease(editor,version){
 const h=editor?.document?.seo?.bs_media_release,doc=editor?.document;
 return Boolean(editor&&isMediaRelease(editor.slug)&&editor.version===version&&editor.state==='draft'&&h&&Object.hasOwn(FIRST,h.kind)&&((h.registration_day===undefined&&h.candidate_id===FIRST[h.kind].candidate&&h.source_sha256===FIRST[h.kind].manifest)||(dailyDate(h.registration_day)&&/^[0-9a-f]{64}$/.test(h.source_sha256)&&(h.kind!=='news'||h.candidate_id?.slice(0,10)===h.registration_day)))&&/^[0-9a-f]{64}$/.test(h.image_sha256)&&editor.slug===releaseSlug(h)&&UUID.test(doc.cover?.media_id||'')&&doc.title?.trim()&&doc.blocks?.length>0&&(h.kind!=='minamo'||(h.registration_day?Number.isInteger(h.episode)&&h.episode>=3&&h.episode<=29:h.episode===2)));
}
