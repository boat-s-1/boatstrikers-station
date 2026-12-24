import { randomUUID } from 'node:crypto';
import { adminCatalogue,blogAdminReady,blogWritesReady } from '../../../../lib/blog/adminData';
import BlogEditor from '../BlogEditor';
export const dynamic='force-dynamic';
export const metadata={title:'新しい記事 | BOATSTRIKERS BLOG',robots:{index:false,follow:false}};
export default async function NewBlogPost({searchParams}){const news=(await searchParams)?.destination==='news';let catalogue={authors:[],categories:[],tags:[],media:[]};if(blogAdminReady()) try{catalogue=await adminCatalogue();}catch{}return <BlogEditor catalogue={catalogue} writable={blogWritesReady()} newsDestination={news} initialNewsSlug={news?`bs-news-${new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())}-${randomUUID().slice(0,8)}`:undefined}/>;}
