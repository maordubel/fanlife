import {NextResponse} from 'next/server'
import {adminOrCron} from '@/lib/master/admin'
import {readShop,printifyToken} from '@/lib/shop/store'
import {readPf,pfToken} from '@/lib/shop/printful/store'
import {readEbay,ebaySecret} from '@/lib/shop/ebay/store'
import {buildHq,ordersCsv} from '@/lib/shop/hq-plan'
import {rankIdeas,promptOf} from '@/lib/shop/ideas'
import {subjectName} from '@/lib/shop/subjects'
export const dynamic='force-dynamic'
const json=(d:unknown,s=200)=>NextResponse.json(d,{status:s,headers:{'Cache-Control':'no-store'}})
/** THE SHOP HQ (8.12.2026): every channel in one answer — money, what needs the owner, orders, reports, and design ideas. ?csv=1 gives the orders as a spreadsheet. */
export async function GET(r:Request){
 const who=adminOrCron(r);if(!who||who.role==='cron')return json({error:'Sign in to the control room first.',login:'/master/login'},401)
 const [shop,pf,ebay,pt,ft,es]=await Promise.all([readShop(),readPf(),readEbay(),printifyToken(),pfToken(),ebaySecret()])
 const hq=buildHq({shop,pf,ebay,printifyConnected:!!pt,pfConnected:!!ft,ebayKeys:!!es.keys,ebayConnected:!!(es.keys&&es.refresh),names:subjectName})
 if(new URL(r.url).searchParams.get('csv'))return new Response(ordersCsv(hq.orders),{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="fanlife-orders-${hq.at.slice(0,10)}.csv"`,'Cache-Control':'no-store'}})
 const have=[...new Set(pf.products.map(p=>p.subject))].map(s=>({subject:s,designs:[...new Set(pf.products.filter(p=>p.subject===s&&p.status!=='error').map(p=>p.title.split(' · ')[0]!))]}))
 const ideas=rankIdeas(have,12).map(i=>({...i,club:subjectName(i.subject),prompt:promptOf(i)}))
 return json({hq,ideas,names:Object.fromEntries(hq.clubs.map(c=>[c.subject,subjectName(c.subject)]))})
}
