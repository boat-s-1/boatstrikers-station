// Editorial routing contract. No access to the admin repository or private data.
export const NEWS_SLUG_PREFIX = 'bs-news-';
export function isEditorialSlug(slug) {
  return typeof slug === 'string' && slug.length <= 150 && /^bs-news-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}
export function newsItemHref(item) {
  return isEditorialSlug(item?.editorialSlug)
    ? '/news/editorial/' + encodeURIComponent(item.editorialSlug)
    : '/news/' + encodeURIComponent(String(item?.id ?? ''));
}
function due(post, now) {
  return isEditorialSlug(post?.slug) && post.state === 'published' &&
    typeof post.id === 'string' && !!post.published_revision_id &&
    typeof post.first_published_at === 'string' &&
    Number.isFinite(Date.parse(post.first_published_at)) && Date.parse(post.first_published_at) <= now;
}
const cast = new Set(['ichika','kiina','hatsune']);

// Only accepts the result of readPublicIndex, which reads sealed, published revisions with anon+RLS.
// Explicit state/revision checks are retained here as a second boundary.
export function editorialNewsIndex(index, now = Date.now()) {
  const items = new Map(), entries = [], seenSlugs = new Set();
  const authors = new Map((index?.authors || []).map(a => [a.id,a]));
  for (const post of index?.posts || []) {
    if (!due(post, now)) continue;
    const rev = post.revision;
    if (!rev || rev.id !== post.published_revision_id || rev.post_id !== post.id ||
        typeof rev.title !== 'string' || !rev.title.trim()) continue;
    const id = 'editorial:' + post.id;
    if (items.has(id) || seenSlugs.has(post.slug)) continue;
    const bylines = [...(rev.blog_post_authors || [])].sort((a,b)=>a.position-b.position).map(a=>authors.get(a.author_id)).filter(Boolean);
    const character = bylines.map(a=>a.character_key).find(k=>cast.has(k)) || null;
    const category = (index.categories || []).find(c=>c.id===rev.category_id);
    const headline = rev.title.trim();
    const summary = typeof rev.excerpt === 'string' ? rev.excerpt.trim() : '';
    const publishedAt = post.first_published_at;
    items.set(id, {id,editorialSlug:post.slug,headline,summary,publishedAt,bucket:'editorial',bsData:false,character,isKey:false});
    seenSlugs.add(post.slug);
    entries.push({id,publishedAt,bucket:'editorial',editorial:true,bsData:false,
      women:category?.slug==='women',character,characterReason:'公開版の著者設定',
      featured:false,priority:0,hasListHeadline:true,importance:0,eventType:null,grade:null,
      isKey:false,topicKey:'',eventName:'',memberIds:[id],
      searchText:[headline,summary,category?.name,...bylines.map(a=>a.name)].filter(Boolean).join(' ').normalize('NFKC').toLowerCase()});
  }
  return {items,entries};
}

export function mergeNewsEntries(legacy, editorial) {
  return [...legacy,...editorial].sort((a,b)=>Date.parse(b.publishedAt||0)-Date.parse(a.publishedAt||0) ||
    (typeof a.id !== 'string' || !a.id.startsWith('editorial:')) - (typeof b.id !== 'string' || !b.id.startsWith('editorial:')) ||
    String(b.id).localeCompare(String(a.id),'en',{numeric:true}));
}
export function editorialSearchIds(entries, terms) {
  const normalized = terms.map(t=>t.normalize('NFKC').toLowerCase());
  return entries.filter(e=>normalized.length && normalized.every(t=>e.searchText.includes(t))).map(e=>e.id);
}
export function acceptsEditorialArticle(article, slug, now = Date.now()) {
  return isEditorialSlug(slug) && article?.post?.slug === slug && due(article.post,now) &&
    typeof article.document?.title === 'string' && !!article.document.title.trim();
}
// This switch is only read server side. No environment variable is changed by the patch.
export function newsEditorialEnabled(env) { return env?.BS_NEWS_BLOG_ENABLED === 'true'; }
