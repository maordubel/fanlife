'use client'
import {useEffect,useState} from 'react'
import {useAdminApi} from '@/components/master/adminApi'
import type {PfDoc} from '@/lib/shop/printful/types'

/**
 * THE PRINTFUL DESK (owner, 7.12.2026: "I love FULL PRINT — connect Printful to us, on the site and on eBay").
 * Top to bottom: what needs you → make a full-print set from a library picture (pick it, tick the products, Make) → the
 * line, product by product → the settings. Sales arrive by email; the order waits in Printful for you to confirm and pay.
 */
type St={doc:PfDoc;connected:boolean;set:{key:string;label:string}[];pics:{id:string;name:string;subject:string;thumb:string;fav:boolean}[]}
const eur=(c:number)=>`€${(c/100).toFixed(2)}`
export function PrintfulDesk(){
 const api=useAdminApi(),[st,setSt]=useState<St|null>(null),[pic,setPic]=useState<string|null>(null),[keys,setKeys]=useState<string[]>(['jersey','tee','hoodie','tote'])
 const [q,setQ]=useState(''),[token,setToken]=useState(''),[report,setReport]=useState<string[]>([])
 useEffect(()=>{void api.get<St>('shop/printful').then(x=>{if(x)setSt(x)})},[api])
 const act=async(data:Record<string,unknown>,msg='Saved.')=>{const out=await api.post<St&{made?:number;failed?:string[]}>('shop/printful',data,msg);if(out?.doc)setSt(out);return out}
 if(!st)return <p className="desk-state" role="status">{api.error||'Loading Printful…'}</p>
 const d=st.doc,drafts=d.orders.filter(o=>o.status==='draft').reverse(),bad=d.orders.filter(o=>o.status==='error').reverse()
 const pics=st.pics.filter(p=>!q||p.name.toLowerCase().includes(q.toLowerCase())).slice(0,60)
 return <section className="ebay-desk" aria-label="Printful">
  {api.error&&<p className="desk-state" role="alert" data-tone="bad">{api.error}</p>}
  {api.notice&&<p className="desk-state" role="status">{api.notice}</p>}
  <h3 className="desk-h">Needs you now</h3>
  {!st.connected?<form className="desk-grid" onSubmit={e=>{e.preventDefault();void act({action:'token',token},'Printful connected.')}}>
   <input className="desk-input" type="password" placeholder="Printful private token" aria-label="Printful token" value={token} onChange={e=>setToken(e.target.value)}/>
   <button className="desk-btn min-h-tap" disabled={api.busy}>Connect Printful</button></form>
  :drafts.length||bad.length?<ul className="desk-list">
   {drafts.map(o=><li key={o.id}><strong>{eur(o.paid)}</strong> · {o.lines.map(l=>`${d.products.find(p=>p.id===l.productId)?.title??l.productId} (${l.size})`).join(', ')} · {o.name}, {o.country} — <a className="desk-link" href="https://www.printful.com/dashboard/default/orders" target="_blank" rel="noreferrer">Confirm &amp; pay in Printful</a></li>)}
   {bad.map(o=><li key={o.id}>{eur(o.paid)} · the print order failed: {o.error} — make it by hand in Printful.</li>)}</ul>
  :<p className="desk-state" data-tone="good">Nothing. Sales come to your email; each waits in Printful for you to confirm.</p>}

  <h3 className="desk-h">Make a full-print set</h3>
  <p className="desk-fine">1 · Pick a picture from the library (your favourites first).</p>
  <input className="desk-input" type="search" placeholder="Search the library" aria-label="Search the library" value={q} onChange={e=>setQ(e.target.value)}/>
  <ul className="pf-pics" aria-label="Library pictures">{pics.map(p=><li key={p.id}><button type="button" className="pf-pic min-h-tap" aria-pressed={pic===p.id} onClick={()=>setPic(p.id)} title={p.name}>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={p.thumb} alt={p.name} loading="lazy" width={150} height={150}/>{p.fav?<span className="pf-fav" aria-label="Favourite">★</span>:null}</button></li>)}</ul>
  <p className="desk-fine">2 · Tick the products.</p>
  <div className="pf-keys">{st.set.map(k=><label key={k.key} className="desk-check min-h-tap"><input type="checkbox" checked={keys.includes(k.key)} onChange={e=>setKeys(x=>e.target.checked?[...x,k.key]:x.filter(y=>y!==k.key))}/> {k.label}</label>)}</div>
  <button className="desk-btn min-h-tap" disabled={api.busy||!pic||!keys.length||!st.connected} onClick={async()=>{const out=await act({action:'make',pic,keys},'Set made. Mock-ups arrive within the hour.');if(out)setReport(out.failed??[])}}>{api.busy?'Making… (about a minute a product)':`Make ${keys.length} product${keys.length===1?'':'s'}`}</button>
  {report.length>0&&<ul className="desk-list">{report.map(r=><li key={r}>{r}</li>)}</ul>}

  <h3 className="desk-h">The line · {d.products.filter(p=>p.status==='live'&&p.visible).length} in the shop</h3>
  <button className="desk-btn ghost min-h-tap" disabled={api.busy} onClick={()=>void act({action:'finish'},'Your Printful designs brought in, mock-ups checked.')}>Bring in my Printful designs · check mock-ups</button>
  <p className="desk-fine">A product you design and publish to the “FAN LIFE Site” store in Printful comes into the shop by itself within the hour. “More from this design” puts the same design on the products ticked above.</p>
  <ul className="pf-line">{d.products.slice().reverse().map(p=><li key={p.id} className="pf-item">
   {/* eslint-disable-next-line @next/next/no-img-element */}
   {p.images[0]?<img src={p.images[0]} alt="" width={96} height={96} loading="lazy"/>:<span className="pf-noimg" aria-hidden="true"/>}
   <span><strong>{p.title}</strong>{p.imported?' · your design':''}<br/>{p.status==='live'?`${eur(p.priceFrom)} · ${p.sizes.length} size${p.sizes.length===1?'':'s'} · sold ${p.sold??0}`:p.status==='making'?'Mock-ups on the way':`Failed: ${p.error}`}</span>
   <span className="pf-acts">{p.status==='live'&&<label className="desk-check min-h-tap"><input type="checkbox" checked={p.visible} onChange={e=>void act({action:'visible',id:p.id,on:e.target.checked},e.target.checked?'Shown in the shop.':'Hidden.')}/> Shown</label>}
    {p.status==='live'&&<button className="desk-btn ghost min-h-tap" disabled={api.busy||!keys.length} onClick={async()=>{const out=await act({action:'inspire',id:p.id,keys},'More made. Mock-ups arrive within the hour.');if(out)setReport(out.failed??[])}}>More from this design</button>}
    <button className="desk-btn ghost min-h-tap" disabled={api.busy} onClick={()=>{if(window.confirm(`Remove “${p.title}” from Printful and the shop?`))void act({action:'remove',id:p.id},'Removed.')}}>Remove</button></span></li>)}</ul>

  <h3 className="desk-h">Settings</h3>
  <div className="desk-grid">
   <label className="desk-check min-h-tap"><input type="checkbox" checked={d.settings.on} onChange={e=>void act({action:'settings',on:e.target.checked})}/> The Printful line is in the shop</label>
   <label>Mark-up over cost and free shipping (%) <input className="desk-input" type="number" min={20} max={150} defaultValue={d.settings.markup} onBlur={e=>void act({action:'settings',markup:Number(e.target.value)})}/></label>
   <label className="desk-check min-h-tap"><input type="checkbox" checked={d.settings.autoConfirm} onChange={e=>void act({action:'settings',autoConfirm:e.target.checked})}/> Send paid orders to print at once (the card in Printful pays). Off: you confirm each one.</label>
  </div>
  <p className="desk-fine">New prices apply to new products. Orders: {d.orders.length} · {d.orders.filter(o=>o.status==='confirmed').length} printing.</p>
 </section>
}
