const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const kindOf=p=>p.slug?.startsWith('bs-news-release-')?'news':p.slug?.startsWith('bs-minamo-release-')?'minamo':'other';
export const isReview=p=>kindOf(p)!=='other'&&p.state==='draft'&&!!p.editing_revision_id&&!p.published_revision_id&&!p.scheduled_revision_id;
export function statusOf(p){
 if(p.scheduled_revision_id)return 'scheduled';
 if(p.state==='published')return 'published';
 if(p.state==='unpublished')return 'unpublished';
 if(p.state==='draft')return isReview(p)?'review':'draft';
 return 'unknown';
}
export function mediaURL(id){return UUID.test(id||'')?'/api/admin/blog/media/'+id:null;}
export function formatDate(v){if(!v||!Number.isFinite(Date.parse(v)))return '—';return new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(v));}
export const labels={news:'BS NEWS',minamo:'みなも学園',other:'その他',review:'公開待ち',draft:'下書き',published:'公開中',scheduled:'予約',unpublished:'非公開',unknown:'状態不明'};
export function filterPosts(posts,{kind='all',status='all',query=''}={}){
 const q=query.trim().toLocaleLowerCase('ja');
 return posts.filter(p=>(kind==='all'||kindOf(p)===kind)&&(status==='all'||(status==='review'?isReview(p):status==='draft'?p.state==='draft' :statusOf(p)===status))&&(!q||[p.title,p.category,...(p.authors||[])].join(' ').toLocaleLowerCase('ja').includes(q)));
}
