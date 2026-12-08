import {NextResponse} from 'next/server'
import {SITE_URL} from '@/lib/brand'
import {checkoutGoods,payOpen} from '@/lib/pay/stripe'
import {readPf} from '@/lib/shop/printful/store'
import {toPublicPf} from '@/lib/shop/printful/public'
import {readShop} from '@/lib/shop/store'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const json=(d:unknown,s=200)=>NextResponse.json(d,{status:s,headers:{'Cache-Control':'no-store'}})
/**
 * POST /api/shop/printful/checkout — {id, size}: one Printful product in one size → a Stripe Checkout page (card, address,
 * phone). The price is read here, from our own record, with the shop's running sale — never from the page.
 */
export async function POST(r:Request){
 if(!payOpen())return json({error:'Payments are not open yet.'},503)
 const b=await r.json().catch(()=>({})) as {id?:string;size?:number}
 const [d,shop]=await Promise.all([readPf(),readShop()]),p=d.products.find(x=>x.id===b.id&&x.status==='live'&&x.visible)
 const size=p?.sizes.find(s=>s.id===Number(b.size))
 if(!d.settings.on||!shop.settings.open||!p||!size)return json({error:'That is not on sale.'},404)
 const cents=toPublicPf(p,shop.settings.sales).pf!.sizes.find(s=>s.id===size.id)!.price
 try{const s=await checkoutGoods({key:`pf-${p.id}-${size.id}-${Math.floor(Date.now()/6e4)}`,name:`${p.title} · ${size.label}`,blurb:p.description,image:p.images[0]!,cents,
  meta:{pf:'1',product:p.id,sync:String(size.id),size:size.label},success:`${SITE_URL}/shop/p/${encodeURIComponent(p.id)}?bought=1`,cancel:`${SITE_URL}/shop/p/${encodeURIComponent(p.id)}`})
  return s.url?json({url:s.url}):json({error:'The payment page did not open — try again.'},502)}
 catch(e){return json({error:String((e as Error).message).slice(0,200)},502)}
}
