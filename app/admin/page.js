import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "./sync/_lib/adminAuth";
import { loadStatus, buildAlerts, statusText, formatJst, countText } from "../../lib/adminDashboardStatus";
import { adminPosts, blogAdminReady, blogWritesReady } from "../../lib/blog/adminData";
import { isReview, statusOf, formatDate, kindOf } from "../../lib/blog/editorialDashboard.mjs";
import IntegratedAdmin from "./IntegratedAdmin";
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  if (!(await isAdminAuthenticated().catch(() => false))) redirect("/admin-login");
  const ready=blogAdminReady(), writes=blogWritesReady();
  const [status,postResult]=await Promise.all([
    loadStatus().catch(()=>null),
    ready ? adminPosts().then(posts=>({posts,available:true})).catch(()=>({posts:[],available:false})) : Promise.resolve({posts:[],available:false}),
  ]);
  const {posts,available}=postResult;
  const review=posts.filter(isReview);
  const metrics=available?{
    review:review.length,
    draft:posts.filter(p=>p.state==='draft'&&!isReview(p)).length,
    published:posts.filter(p=>statusOf(p)==='published').length,
  }:null;
  const queue=review.slice(0,4).map(p=>({id:p.id,title:p.title,kind:kindOf(p),authors:p.authors,updated:formatDate(p.updated_at),cover_media_id:p.cover_media_id}));
  const theories=status?.theories||[];
  const theoryCount=theories.length===3&&theories.every(t=>Number.isFinite(t.today))?theories.reduce((sum,t)=>sum+t.today,0):null;
  const race=status?{today:status.today,events:status.events,predictions:countText(status.predictions),results:status.results,hits:countText(status.hits),theories:theoryCount,auto:statusText(status.runtime),last:formatJst(status.runtime?.last_success_at),heartbeat:formatJst(status.runtime?.heartbeat_at),mode:status.runtime?.current_mode||null}:null;
  const alerts=status?buildAlerts(status).filter(a=>a.tone!=="good"||[status.events,status.predictions,status.results,status.hits].every(Number.isFinite)&&!!status.runtime&&theoryCount!==null).map(a=>({title:a.title,text:a.text,icon:a.icon,href:a.href||null,tone:a.tone})):null;
  const observedAlerts=alerts?.length===0?null:alerts;
  return <IntegratedAdmin queue={queue} metrics={metrics} ready={ready} available={available} writes={writes} race={race} alerts={observedAlerts}/>;
}
