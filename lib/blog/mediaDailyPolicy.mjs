export const DAILY_START='2026-12-28', DAILY_END='2027-01-23';
export const KINDS=['news','minamo'];
export const dayAt=now=>new Date(now+9*3600000).toISOString().slice(0,10);
export const dailyDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=DAILY_START&&d<=DAILY_END&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
export const dailySlug=(kind,day)=>KINDS.includes(kind)&&dailyDate(day)?'bs-'+kind+'-release-'+day+'-daily':null;
export const dailyOpen=(kind,day,now)=>dailyDate(day)&&dayAt(now)===day&&KINDS.includes(kind)&&new Date(now+9*3600000).getUTCHours()>=(kind==='news'?11:17)&&new Date(now+9*3600000).getUTCHours()<23;
export const validCandidate=(kind,id)=>KINDS.includes(kind)&&typeof id==='string'&&new RegExp('^\\d{4}-\\d{2}-\\d{2}-'+(kind==='news'?'NEWS-\\d{2,3}':'GAKUEN-\\d{2}')+'$').test(id);
export const releaseSlug=h=>validCandidate(h?.kind,h?.candidate_id)?(h.registration_day?dailySlug(h.kind,h.registration_day):'bs-'+h.kind+'-release-'+h.candidate_id.toLowerCase()):null;
