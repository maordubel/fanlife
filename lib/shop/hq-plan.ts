/**
 * THE SHOP HQ (owner, 8.12.2026: "one control board for the whole shop: easy, reports, full management, designs, everything").
 * One picture of every channel the shop sells through — the Printify line (its Pop-Up store), the full-print Printful line
 * (our own checkout) and eBay — read from their three records. Pure: no I/O, so the numbers are tested as numbers.
 */
import {isPersonal,type ShopDoc} from './types'
import type {PfDoc} from './printful/types'
import type {EbayDoc} from './ebay/types'

export type Channel='printify'|'printful'|'ebay'
export const CHANNEL_L:Record<Channel,string>={printify:'Printify shop',printful:'Full print (site)',ebay:'eBay'}
export type HqOrder={id:string;channel:Channel;at:string;who:string;total:number;items:string;status:string;needs:string|null;link:string|null}
export type HqTodo={id:string;tone:'act'|'warn'|'info';text:string;tab?:string;link?:string;action?:{kind:'pf-retry'|'pf-finish'|'show-ready';label:string}}
export type HqClub={subject:string;products:number;live:number;fullPrint:number;designs:number;sold:number}
export type HqMonth={key:string;printful:number;ebay:number;orders:number}
export type HqTop={id:string;channel:Channel;title:string;sold:number;image:string|null}
export type Hq={at:string
 money:{d7:number;d30:number;all:number;profit30:number;orders30:number;avg30:number}
 products:{live:number;shown:number;hidden:number;making:number;failed:number;byChannel:Record<Channel,{live:number;shown:number;failed:number}>}
 channels:{printify:{connected:boolean;open:boolean};printful:{connected:boolean;on:boolean;autoConfirm:boolean};ebay:{keys:boolean;connected:boolean;on:boolean;listed:number}}
 todo:HqTodo[];orders:HqOrder[];months:HqMonth[];clubs:HqClub[];top:HqTop[]}

/** an eBay total ("39.99", "EUR 39.99", "39,99 €") in cents */
export const centsOf=(t:string|number|null|undefined)=>{if(typeof t==='number')return Math.round(t*100);const m=/(\d+(?:[.,]\d{1,2})?)/.exec(String(t??''));return m?Math.round(Number(m[1]!.replace(',','.'))*100):0}
export const monthOf=(iso:string)=>iso.slice(0,7)
const DAY=864e5

export function buildHq(x:{shop:ShopDoc;pf:PfDoc;ebay:EbayDoc;printifyConnected:boolean;pfConnected:boolean;ebayKeys:boolean;ebayConnected:boolean;names:(id:string)=>string},now=Date.now()):Hq{
 const {shop,pf,ebay}=x,own=shop.products.filter(p=>!isPersonal(p))
 // every order, newest first: the Printful line's (our checkout) and eBay's; Printify's Pop-Up orders live in Printify
 const orders:HqOrder[]=[
  ...pf.orders.map(o=>({id:o.id,channel:'printful' as const,at:o.at,who:`${o.name}, ${o.country}`,total:o.paid,
   items:o.lines.map(l=>`${pf.products.find(p=>p.id===l.productId)?.title??l.productId} (${l.size})${l.qty>1?` ×${l.qty}`:''}`).join(', '),
   status:o.status==='draft'?'Waits for you in Printful':o.status==='confirmed'?'Printing':'Failed',needs:o.status==='draft'?'Confirm & pay':o.status==='error'?(o.error??'Make it by hand'):null,
   link:o.pfOrderId?`https://www.printful.com/dashboard/default/orders?search=${o.pfOrderId}`:'https://www.printful.com/dashboard/default/orders'})),
  ...ebay.orders.map(o=>({id:o.orderId,channel:'ebay' as const,at:o.at,who:o.buyer,total:centsOf(o.total),items:o.lines.map(l=>`${l.title}${l.quantity>1?` ×${l.quantity}`:''}`).join(', '),
   status:o.error?'Failed':o.waiting==='approve'?'Print waits for approval':o.waiting==='post'?'Post your item':o.tracking?'Shipped':o.printStatus??'Received',
   needs:o.error??(o.waiting==='approve'?'Approve the print':o.waiting==='post'?'Post it and add tracking':null),link:`https://www.ebay.com/sh/ord/details?orderid=${encodeURIComponent(o.orderId)}`})),
 ].sort((a,b)=>b.at.localeCompare(a.at))
 const since=(d:number)=>orders.filter(o=>now-Date.parse(o.at)<=d*DAY&&o.status!=='Failed')
 const sum=(a:HqOrder[])=>a.reduce((s,o)=>s+o.total,0)
 // the profit is counted only where it is known exactly: the full-print line keeps each product's cost (print + parcel) and
 // Stripe's card fee is fixed; eBay's and Printify's costs are not in our records, so no number is guessed for them
 const pfCost=(o:PfDoc['orders'][number])=>o.lines.reduce((s,l)=>s+(pf.products.find(p=>p.id===l.productId)?.cost??0)*l.qty,0)
 const profit30=pf.orders.filter(o=>now-Date.parse(o.at)<=30*DAY&&o.status!=='error').reduce((s,o)=>s+o.paid-pfCost(o)-Math.round(o.paid*.015+25),0)
 const d30=since(30)
 const pfLive=pf.products.filter(p=>p.status==='live'),prLive=own.filter(p=>p.status==='live')
 const byChannel={printify:{live:prLive.length,shown:prLive.filter(p=>p.visible).length,failed:own.filter(p=>p.status==='error').length},
  printful:{live:pfLive.length,shown:pfLive.filter(p=>p.visible).length,failed:pf.products.filter(p=>p.status==='error').length},
  ebay:{live:ebay.listings.filter(l=>l.status==='listed').length+ebay.items.filter(i=>i.status==='listed').length,shown:ebay.listings.filter(l=>l.status==='listed').length,failed:ebay.listings.filter(l=>l.status==='error').length+ebay.items.filter(i=>i.status==='error').length}}
 const live=byChannel.printify.live+byChannel.printful.live,shown=byChannel.printify.shown+byChannel.printful.shown

 // what needs the owner, most urgent first — each with the tab or the button that does it
 const todo:HqTodo[]=[]
 const drafts=pf.orders.filter(o=>o.status==='draft')
 if(drafts.length)todo.push({id:'pf-drafts',tone:'act',text:`${drafts.length} full-print order${drafts.length===1?'':'s'} paid and waiting — confirm & pay in Printful to print.`,link:'https://www.printful.com/dashboard/default/orders',tab:'orders'})
 const ebWait=ebay.orders.filter(o=>o.waiting)
 if(ebWait.length)todo.push({id:'ebay-wait',tone:'act',text:`${ebWait.length} eBay order${ebWait.length===1?'':'s'} need${ebWait.length===1?'s':''} you (approve a print or post your own item).`,tab:'ebay'})
 const pfFailed=pf.products.filter(p=>p.status==='error'&&!/in stock/i.test(p.error||''))
 if(pfFailed.length)todo.push({id:'pf-failed',tone:'warn',text:`${pfFailed.length} full-print product${pfFailed.length===1?'':'s'} failed to make — most often Printful was busy. They are tried again every hour.`,tab:'studio',action:{kind:'pf-retry',label:'Try again now'}})
 const pfMaking=pf.products.filter(p=>p.status==='making').length
 if(pfMaking)todo.push({id:'pf-making',tone:'info',text:`${pfMaking} full-print mock-up${pfMaking===1?'':'s'} on the way — they go live by themselves.`,action:{kind:'pf-finish',label:'Check now'}})
 const ready=own.filter(p=>p.status==='live'&&!p.visible&&(p.printify?.quality??1)>=.5)
 if(ready.length)todo.push({id:'hidden',tone:'warn',text:`${ready.length} Printify product${ready.length===1?' is':'s are'} made and sharp but hidden — a hidden product sells nothing.`,action:{kind:'show-ready',label:'Show them'}})
 if(!x.printifyConnected)todo.push({id:'printify',tone:'act',text:'Printify is not connected.',tab:'printify'})
 if(!x.pfConnected)todo.push({id:'printful',tone:'act',text:'Printful is not connected.',tab:'printful'})
 if(!shop.settings.open)todo.push({id:'closed',tone:'act',text:'The shop is closed to the public.',tab:'health'})
 if(!x.ebayKeys)todo.push({id:'ebay-keys',tone:'info',text:'eBay waits for its developer keys (App ID, Cert ID, RuName) — paste them in the eBay tab once eBay approves the account.',tab:'ebay'})
 else if(!x.ebayConnected)todo.push({id:'ebay-connect',tone:'act',text:'eBay keys are in — press “Connect eBay” to sign in once.',tab:'ebay'})
 else if(!ebay.settings.on)todo.push({id:'ebay-on',tone:'act',text:'eBay is connected but switched off.',tab:'ebay'})
 if(shop.health&&!shop.health.ok)todo.push({id:'health',tone:'warn',text:`The hourly check-up needs a look: ${shop.health.notes[0]??''}`,tab:'health'})
 if(!(shop.settings.sales??[]).some(s=>s.on))todo.push({id:'sale',tone:'info',text:'No sale is running — a weekend −15% before a derby is the classic lift.',tab:'sales'})

 // six months of takings, per channel
 const months:HqMonth[]=[];const d=new Date(now)
 for(let i=5;i>=0;i--){const k=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-i,1)).toISOString().slice(0,7)
  const mo=orders.filter(o=>monthOf(o.at)===k&&o.status!=='Failed');months.push({key:k,printful:sum(mo.filter(o=>o.channel==='printful')),ebay:sum(mo.filter(o=>o.channel==='ebay')),orders:mo.length})}

 // every club: how much it has, how much is full print, what sold
 const subjects=[...new Set([...own.map(p=>p.subject),...pf.products.map(p=>p.subject)])]
 const designsOf=(s:string)=>new Set(pf.products.filter(p=>p.subject===s).map(p=>p.title.split(' · ')[0])).size
 const clubs:HqClub[]=subjects.map(s=>({subject:s,products:own.filter(p=>p.subject===s).length+pf.products.filter(p=>p.subject===s).length,
  live:own.filter(p=>p.subject===s&&p.status==='live').length+pf.products.filter(p=>p.subject===s&&p.status==='live').length,
  fullPrint:pf.products.filter(p=>p.subject===s&&p.status==='live').length,designs:designsOf(s),
  sold:own.filter(p=>p.subject===s).reduce((a,p)=>a+(p.sold??0),0)+pf.products.filter(p=>p.subject===s).reduce((a,p)=>a+(p.sold??0),0)}))
  .sort((a,b)=>b.sold-a.sold||b.live-a.live||x.names(a.subject).localeCompare(x.names(b.subject)))
 const top:HqTop[]=[...own.filter(p=>(p.sold??0)>0).map(p=>({id:p.id,channel:'printify' as const,title:p.title,sold:p.sold??0,image:p.printify?.images[0]??null})),
  ...pf.products.filter(p=>(p.sold??0)>0).map(p=>({id:p.id,channel:'printful' as const,title:p.title,sold:p.sold??0,image:p.images[0]??null}))].sort((a,b)=>b.sold-a.sold).slice(0,10)

 return {at:new Date(now).toISOString(),
  money:{d7:sum(since(7)),d30:sum(d30),all:sum(orders.filter(o=>o.status!=='Failed')),profit30,orders30:d30.length,avg30:d30.length?Math.round(sum(d30)/d30.length):0},
  products:{live,shown,hidden:live-shown,making:pfMaking+own.filter(p=>p.status==='building'||p.status==='draft').length,failed:byChannel.printify.failed+byChannel.printful.failed,byChannel},
  channels:{printify:{connected:x.printifyConnected,open:shop.settings.open},printful:{connected:x.pfConnected,on:pf.settings.on,autoConfirm:pf.settings.autoConfirm},ebay:{keys:x.ebayKeys,connected:x.ebayConnected,on:ebay.settings.on,listed:byChannel.ebay.live}},
  todo,orders:orders.slice(0,100),months,clubs,top}
}

/** the orders as a spreadsheet the owner can open (CSV, comma, quoted) */
export function ordersCsv(orders:HqOrder[]):string{
 const q=(v:string|number)=>`"${String(v).replace(/"/g,'""')}"`
 return ['Date,Channel,Order,Buyer,Items,Total (EUR),Status',...orders.map(o=>[o.at.slice(0,16).replace('T',' '),CHANNEL_L[o.channel],o.id,o.who,o.items,(o.total/100).toFixed(2),o.status].map(q).join(','))].join('\n')
}
