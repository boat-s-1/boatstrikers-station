import {notFound} from 'next/navigation';
import {readPilotData} from '../../../../../lib/blog/bsNewsPilotServer';
import {blogWritesReady} from '../../../../../lib/blog/adminData';
import BlogEditor from '../../BlogEditor';
export const dynamic='force-dynamic';
export default async function Page({params}){const {id}=await params;const data=await readPilotData(id);if(!data)notFound();return <BlogEditor {...data} writable={blogWritesReady()} pilotOnly/>;}
