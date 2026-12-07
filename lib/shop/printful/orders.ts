import 'server-only'
import {sendMail,mailOpen} from '@/lib/pay/mail'
import {stripeGet} from '@/lib/pay/stripe'
import {pfClient,readPf,updatePf} from './store'
import type {PfOrder} from './types'

type Addr={line1?:string|null;line2?:string|null;city?:string|null;state?:string|null;postal_code?:string|null;country?:string|null}
type Paid={id:string;amount_total?:number|null;metadata?:Record<string,string>;customer_details?:{email?:string|null;name?:string|null;phone?:string|null;address?:Addr|null}|null;
 shipping_details?:{name?:string|null;address?:Addr|null}|null;collected_information?:{shipping_details?:{name?:string|null;address?:Addr|null}|null}|null}
/**
 * A PRINTFUL SALE IS PAID (Stripe's signed webhook): the print order is made at Printful for the buyer's address — a draft the
 * owner confirms and pays (owner, 7.12.2026: "my part is paying for the order and sending it to print"), or straight to print
 * when he switched automatic printing on — and he gets one email. Idempotent on the Stripe session.
 */
export async function handlePfPaid(sessionId:string){
 const d0=await readPf();if(d0.orders.some(o=>o.stripe===sessionId))return
 const s=await stripeGet<Paid>(`checkout/sessions/${encodeURIComponent(sessionId)}`),m=s.metadata??{}
 const ship=s.collected_information?.shipping_details??s.shipping_details,a=ship?.address??s.customer_details?.address??{}
 const p=d0.products.find(x=>x.id===m.product),sync=Number(m.sync)
 const rec:PfOrder={id:`pfo-${Date.now().toString(36)}`,at:new Date().toISOString(),email:s.customer_details?.email??'',name:ship?.name??s.customer_details?.name??'',country:a.country??'',
  lines:[{productId:m.product??'',size:m.size??'',sync,qty:1}],paid:s.amount_total??0,stripe:sessionId,pfOrderId:null,status:'error',toldOwner:false}
 try{
  if(!p||!sync)throw new Error('The product of this payment is no longer in the line.')
  const api=await pfClient(),o=await api.createOrder({external_id:rec.id.slice(0,32),recipient:{name:rec.name||'Customer',address1:a.line1??'',address2:a.line2??'',city:a.city??'',state_code:a.state??undefined,country_code:a.country??'',zip:a.postal_code??'',email:rec.email,phone:s.customer_details?.phone??undefined},
   items:[{sync_variant_id:sync,quantity:1}],retail_costs:{currency:'EUR',subtotal:((s.amount_total??0)/100).toFixed(2),shipping:'0.00'}},d0.settings.autoConfirm)
  rec.pfOrderId=o.id;rec.status=d0.settings.autoConfirm?'confirmed':'draft'
 }catch(e){rec.error=String((e as Error).message).slice(0,300)}
 if(mailOpen()){const owner=process.env.SHOP_OWNER_EMAIL||'fanlife@dubelteam.com',what=`${p?.title??m.product} · size ${m.size}`,paid=`€${((s.amount_total??0)/100).toFixed(2)}`
  const todo=rec.status==='draft'?`Confirm and pay it in Printful: https://www.printful.com/dashboard/default/orders`:rec.status==='confirmed'?'Nothing — it is printing.':`The print order failed (${rec.error}). Make it by hand in Printful.`
  const text=`New FAN LIFE sale · ${paid}\n\n${what}\nTo: ${rec.name}, ${a.city??''} ${a.country??''}\n\nYour part: ${todo}`
  rec.toldOwner=await sendMail(owner,{subject:`Sale · ${paid} · ${what}`.slice(0,120),text,html:`<pre style="font:15px/1.5 system-ui">${text.replace(/[<>&]/g,'')}</pre>`},`pf-sale-${sessionId}`).then(()=>true).catch(()=>false)}
 await updatePf(d=>{if(!d.orders.some(o=>o.stripe===sessionId))d.orders.push(rec);const q=d.products.find(x=>x.id===m.product);if(q)q.sold=(q.sold??0)+1})
}
