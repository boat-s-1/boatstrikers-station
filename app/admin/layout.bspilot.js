import {redirect} from 'next/navigation';
import Link from 'next/link';
import {isAdminAuthenticated} from './sync/_lib/adminAuth';
import {isPilotStage} from '../../lib/blog/bsNewsPilot.mjs';
export const dynamic='force-dynamic';
export default async function Layout({children}){if(!isPilotStage(process.env))return <main>検証DBの接続が確認できません。操作を停止しました。</main>;if(!await isAdminAuthenticated().catch(()=>false))redirect('/admin-login');return <><nav style={{background:'#12395d',color:'white',padding:14,display:'flex',gap:18,alignItems:'center'}}><Link href="/admin/blog?destination=news" style={{color:'white'}}>BS NEWS 記事管理</Link><Link href="/news" style={{color:'white'}}>NEWS表示確認</Link><form action="/api/admin/logout" method="post"><button>ログアウト</button></form></nav>{children}</>;}
