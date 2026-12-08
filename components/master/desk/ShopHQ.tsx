'use client'
import {useCallback,useEffect,useMemo,useState} from 'react'
import {useAdminApi} from '@/components/master/adminApi'
import {CHANNEL_L,type Channel,type Hq} from '@/lib/shop/hq-plan'

/**
 * THE SHOP HQ (owner, 8.12.2026: "a board that runs the whole shop — reports, full management, everything, easy to work").
 * Three views over one answer: Today (money, what needs you, each with its button), Orders (every channel in one list),
 * Reports (six months, the clubs, the best sellers, a spreadsheet). Phone first: tiles stack, tables become cards.
 */
export type HqView='today'|'orders'|'reports'
type Answer={hq:Hq;names:Record<string,string>}
const eur=(c:number)=>`€${(c/100).toLocaleString('en-IE',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2})}`
const ago=(iso:string)=>{const m=Math.round((Date.now()-Date.parse(iso))/60e3);return m<1?'just now':m<60?`${m} min ago`:m<2880?`${Math.round(m/60)} h ago`:`${Math.round(m/1440)} days ago`}
const MONTH=(k:string)=>new Date(`${k}-01T00:00:00Z`).toLocaleString('en-GB',{month:'short',timeZone:'UTC'})

export function ShopHQ({view,go,showReady}:{view:HqView;go:(tab:string)=>void;showReady:()=>Promise<void>}){
 const api=useAdminApi(),[a,setA]=useState<Answer|null>(null),[ch,setCh]=useState<Channel|'all'>('all'),[q,setQ]=useState('')
 const load=useCallback(async()=>{const x=await api.get<Answer>('shop/hq');if(x)setA(x)},[api])
 useEffect(()=>{void load()},[load])
 const orders=useMemo(()=>(a?.hq.orders??[]).filter(o=>(ch==='all'||o.channel===ch)&&(!q||`${o.who} ${o.items} ${o.id}`.toLowerCase().includes(q.toLowerCase()))),[a,ch,q])
 if(!a)return <p className="desk-state" role="status">{api.error||'Reading every channel…'}</p>
 const {hq}=a,max=Math.max(1,...hq.months.map(m=>m.printful+m.ebay))
 const doAction=async(kind:'pf-retry'|'pf-finish'|'show-ready')=>{
  if(kind==='show-ready')await showReady()
  else await api.post('shop/printful',{action:kind==='pf-retry'?'retry':'finish'},kind==='pf-retry'?'Tried again — see the studio for the result.':'Mock-ups checked.')
  await load()}
 return <div className="hq">
  {api.error&&<p className="desk-state" role="alert" data-tone="bad">{api.error}</p>}
  {api.notice&&<p className="desk-state" role="status">{api.notice}</p>}

  {view==='today'&&<>
   <ul className="hq-tiles" aria-label="The shop in numbers">
    <li><span>Last 7 days</span><b>{eur(hq.money.d7)}</b></li>
    <li><span>Last 30 days</span><b>{eur(hq.money.d30)}</b><small>{hq.money.orders30} order{hq.money.orders30===1?'':'s'} · avg {eur(hq.money.avg30)}</small></li>
    <li><span>Full-print profit · 30 days</span><b>{eur(hq.money.profit30)}</b><small>after print, parcel and card fee</small></li>
    <li><span>On sale</span><b>{hq.products.shown}</b><small>{hq.products.hidden} hidden · {hq.products.making} making · {hq.products.failed} failed</small></li>
   </ul>

   <section className="desk-card" aria-labelledby="hq-todo"><h2 className="desk-h2" id="hq-todo">Needs you</h2>
    {hq.todo.length?<ul className="hq-todo">{hq.todo.map(t=><li key={t.id} data-tone={t.tone}>
     <span>{t.text}</span>
     <span className="hq-acts">
      {t.action&&<button type="button" className="desk-btn min-h-tap" disabled={api.busy} onClick={()=>void doAction(t.action!.kind)}>{t.action.label}</button>}
      {t.link&&<a className="desk-btn ghost min-h-tap" href={t.link} target="_blank" rel="noreferrer">Open ↗</a>}
      {t.tab&&<button type="button" className="desk-btn ghost min-h-tap" onClick={()=>go(t.tab!)}>Go</button>}
     </span></li>)}</ul>
    :<p className="desk-state" data-tone="good">Nothing. The shop runs by itself.</p>}
   </section>

   <section className="desk-card" aria-labelledby="hq-ch"><h2 className="desk-h2" id="hq-ch">Channels</h2>
    <ul className="hq-channels">
     <li data-ok={hq.channels.printify.connected&&hq.channels.printify.open?'1':'0'}><b>{CHANNEL_L.printify}</b><span>{hq.channels.printify.connected?'Connected':'Not connected'} · {hq.channels.printify.open?'open to the public':'closed'}</span><span>{hq.products.byChannel.printify.shown} shown of {hq.products.byChannel.printify.live}</span><button type="button" className="desk-btn ghost min-h-tap" onClick={()=>go('products')}>Manage</button></li>
     <li data-ok={hq.channels.printful.connected&&hq.channels.printful.on?'1':'0'}><b>{CHANNEL_L.printful}</b><span>{hq.channels.printful.connected?'Connected':'Not connected'} · {hq.channels.printful.on?'in the shop':'off'} · {hq.channels.printful.autoConfirm?'prints at once':'you confirm each order'}</span><span>{hq.products.byChannel.printful.shown} shown of {hq.products.byChannel.printful.live}</span><button type="button" className="desk-btn ghost min-h-tap" onClick={()=>go('printful')}>Manage</button></li>
     <li data-ok={hq.channels.ebay.connected&&hq.channels.ebay.on?'1':'0'}><b>{CHANNEL_L.ebay}</b><span>{!hq.channels.ebay.keys?'Waits for its keys':!hq.channels.ebay.connected?'Keys in — connect':hq.channels.ebay.on?'Selling':'Connected, switched off'}</span><span>{hq.channels.ebay.listed} listed</span><button type="button" className="desk-btn ghost min-h-tap" onClick={()=>go('ebay')}>Manage</button></li>
    </ul>
   </section>

   {hq.orders.length>0&&<section className="desk-card" aria-labelledby="hq-last"><h2 className="desk-h2" id="hq-last">Latest orders</h2>
    <ul className="hq-orders">{hq.orders.slice(0,5).map(o=><li key={o.channel+o.id}><span className="hq-tag" data-ch={o.channel}>{CHANNEL_L[o.channel]}</span><span><b>{eur(o.total)}</b> · {o.items}</span><small>{o.who} · {ago(o.at)} · {o.status}</small></li>)}</ul>
    <button type="button" className="desk-btn ghost min-h-tap" onClick={()=>go('orders')}>Every order</button>
   </section>}
   <p className="desk-fine">Read {ago(hq.at)}. <button type="button" className="desk-link" onClick={()=>void load()}>Read again</button></p>
  </>}

  {view==='orders'&&<section className="desk-card" aria-labelledby="hq-o"><h2 className="desk-h2" id="hq-o">Orders · {orders.length}</h2>
   <div className="hq-filter">
    {(['all','printful','ebay'] as const).map(c=><button key={c} type="button" className="desk-chip min-h-tap" aria-pressed={ch===c} onClick={()=>setCh(c)}>{c==='all'?'Every channel':CHANNEL_L[c]}</button>)}
    <input className="desk-input" type="search" placeholder="Search buyer, item or order" aria-label="Search orders" value={q} onChange={e=>setQ(e.target.value)}/>
    <a className="desk-btn ghost min-h-tap" href="/api/master/shop/hq?csv=1">Download spreadsheet</a>
   </div>
   <p className="desk-fine">Orders of the Printify shop are taken and printed by Printify — <a className="desk-link" href="https://printify.com/app/orders" target="_blank" rel="noreferrer">see them there ↗</a>.</p>
   {orders.length?<ul className="hq-orders">{orders.map(o=><li key={o.channel+o.id} data-needs={o.needs?'1':undefined}>
    <span className="hq-tag" data-ch={o.channel}>{CHANNEL_L[o.channel]}</span>
    <span><b>{eur(o.total)}</b> · {o.items}</span>
    <small>{o.who} · {new Date(o.at).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Athens'})} · {o.status}</small>
    {(o.needs||o.link)&&<span className="hq-acts">{o.needs&&<em>{o.needs}</em>}{o.link&&<a className="desk-btn ghost min-h-tap" href={o.link} target="_blank" rel="noreferrer">Open ↗</a>}</span>}
   </li>)}</ul>:<p className="desk-state">No orders yet{ch!=='all'?' on this channel':''}.</p>}
  </section>}

  {view==='reports'&&<>
   <section className="desk-card" aria-labelledby="hq-m"><h2 className="desk-h2" id="hq-m">Takings · six months</h2>
    <ol className="hq-bars" aria-label="Takings per month">{hq.months.map(m=><li key={m.key}>
     <span className="hq-bar" aria-hidden="true"><i data-ch="printful" style={{blockSize:`${(m.printful/max)*100}%`}}/><i data-ch="ebay" style={{blockSize:`${(m.ebay/max)*100}%`}}/></span>
     <b>{eur(m.printful+m.ebay)}</b><span>{MONTH(m.key)} · {m.orders}</span></li>)}</ol>
    <p className="desk-fine"><span className="hq-key" data-ch="printful"/> {CHANNEL_L.printful} · <span className="hq-key" data-ch="ebay"/> {CHANNEL_L.ebay}. All time: {eur(hq.money.all)}.</p>
   </section>
   <section className="desk-card" aria-labelledby="hq-c"><h2 className="desk-h2" id="hq-c">Clubs</h2>
    <div className="desk-table-wrap"><table className="desk-table hq-table"><thead><tr><th>Club</th><th>On sale</th><th>Full print</th><th>Designs</th><th>Sold</th></tr></thead>
     <tbody>{hq.clubs.map(c=><tr key={c.subject}><td data-label="Club">{a.names[c.subject]??c.subject}</td><td data-label="On sale">{c.live}</td><td data-label="Full print">{c.fullPrint}</td><td data-label="Designs">{c.designs}</td><td data-label="Sold">{c.sold}</td></tr>)}</tbody></table></div>
    <button type="button" className="desk-btn ghost min-h-tap" onClick={()=>go('studio')}>Design for a club with little</button>
   </section>
   <section className="desk-card" aria-labelledby="hq-t"><h2 className="desk-h2" id="hq-t">Best sellers</h2>
    {hq.top.length?<ol className="hq-top">{hq.top.map(t=><li key={t.id}>
     {/* eslint-disable-next-line @next/next/no-img-element */}
     {t.image?<img src={t.image} alt="" width={56} height={56} loading="lazy"/>:<span className="pf-noimg" aria-hidden="true"/>}
     <span><b>{t.title}</b><small>{CHANNEL_L[t.channel]}</small></span><b>{t.sold}</b></li>)}</ol>
    :<p className="desk-state">Nothing sold yet — the first sale shows here.</p>}
   </section>
  </>}
 </div>
}
