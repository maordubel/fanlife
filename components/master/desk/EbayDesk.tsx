'use client'
import {useEffect,useState} from 'react'
import {useAdminApi} from '@/components/master/adminApi'
import {CONDITIONS,MARKETPLACES,type EbayDoc,type Maker} from '@/lib/shop/ebay/types'

/**
 * THE eBay DESK (owner, 7.12.2026: "full management from the admin, full automation; my part is paying and printing").
 * One page, top to bottom: what needs you now → connect → the switch and the numbers → sell your own item → orders →
 * what is listed. The hourly run does the rest; "Run now" does it at once.
 */
type St={doc:EbayDoc;keys:boolean;connected:boolean;user:string|null}
const eur=(c:number,cur='EUR')=>`${(c/100).toFixed(2)} ${cur}`
const COND_L:Record<string,string>={NEW:'New',NEW_OTHER:'New, no tags',USED_EXCELLENT:'Used · excellent',USED_VERY_GOOD:'Used · very good',USED_GOOD:'Used · good',USED_ACCEPTABLE:'Used · acceptable'}
const asData=(f:File)=>new Promise<string>((ok,bad)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=bad;r.readAsDataURL(f)})
/** a phone photo made small enough for the request: 1600px on the long side, JPEG */
async function shrink(f:File):Promise<string>{
 const src=await asData(f),img=new Image();img.src=src;await img.decode()
 const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k)
 c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.86)
}

export function EbayDesk(){
 const api=useAdminApi(),[st,setSt]=useState<St|null>(null)
 // the FAN LIFE Shop keyset's public identifiers (15.12.2026) come filled in: only the Cert ID, a secret, is pasted
 const [k,setK]=useState({clientId:'MaorHare-FANLIFES-PRD-d76b41e4d-3cd6d975',clientSecret:'',ruName:'Maor_Harel-MaorHare-FANLIF-wroodnbfw'}),[mk,setMk]=useState<Maker>({name:'',street:'',city:'',postalCode:'',country:'GR',email:''})
 const [it,setIt]=useState({title:'',description:'',price:'',quantity:'1',condition:'USED_GOOD'}),[files,setFiles]=useState<File[]>([])
 const [track,setTrack]=useState<Record<string,{carrier:string;number:string}>>({})
 useEffect(()=>{void api.get<St>('shop/ebay').then(x=>{if(x){setSt(x);if(x.doc.settings.maker)setMk(x.doc.settings.maker)}})},[api])
 const act=async(data:Record<string,unknown>,msg='Saved.')=>{const out=await api.post<St&{url?:string}>('shop/ebay',data,msg);if(out?.doc)setSt({doc:out.doc,keys:out.keys,connected:out.connected,user:out.user});return out}
 if(!st)return <p className="desk-state" role="status">{api.error||'Loading eBay…'}</p>
 const d=st.doc,s=d.settings,last=d.runs.at(-1)
 const waiting=d.orders.filter(o=>o.waiting).reverse(),listed=d.listings.filter(l=>l.status==='listed'),bad=d.listings.filter(l=>l.status==='error')
 const todo:string[]=[]
 if(!st.keys)todo.push('Paste the eBay keys (step 1).');else if(!st.connected)todo.push('Connect the eBay account (step 1).')
 if(!s.maker)todo.push('Add the business address: EU law (GPSR) puts it on every listing.')
 if(st.connected&&!s.on)todo.push('Switch the channel on.')
 return <section className="ebay-desk" aria-label="eBay">
  {api.error&&<p className="desk-state" role="alert" data-tone="bad">{api.error}</p>}
  {api.notice&&<p className="desk-state" role="status">{api.notice}</p>}

  <h3 className="desk-h">Needs you now</h3>
  {waiting.length||todo.length?<ul className="desk-list">
   {todo.map(t=><li key={t}>{t}</li>)}
   {waiting.map(o=><li key={o.orderId}><strong>{o.total}</strong> · {o.lines.map(l=>`${l.quantity}× ${l.title}`).join(', ')}
    {o.waiting==='approve'&&o.printOrderId&&<> — <a className="desk-link" href={`https://printify.com/app/order/${o.printOrderId}`} target="_blank" rel="noreferrer">Approve &amp; pay the print</a></>}
    {o.waiting==='approve'&&!o.printOrderId&&<> — the print order failed: {o.error}</>}
    {o.waiting==='post'&&<form className="desk-row" onSubmit={e=>{e.preventDefault();const t=track[o.orderId];if(t)void act({action:'posted',orderId:o.orderId,...t},'Tracking sent to eBay.')}}>
     <input className="desk-input" placeholder="Carrier (ELTA, ACS, DHL…)" aria-label="Carrier" value={track[o.orderId]?.carrier??''} onChange={e=>setTrack(x=>({...x,[o.orderId]:{carrier:e.target.value,number:x[o.orderId]?.number??''}}))}/>
     <input className="desk-input" placeholder="Tracking number" aria-label="Tracking number" value={track[o.orderId]?.number??''} onChange={e=>setTrack(x=>({...x,[o.orderId]:{carrier:x[o.orderId]?.carrier??'',number:e.target.value}}))}/>
     <button className="desk-btn min-h-tap" disabled={api.busy}>Posted</button></form>}
   </li>)}</ul>:<p className="desk-state" data-tone="good">Nothing. The channel runs by itself.</p>}

  <h3 className="desk-h">1 · Connect</h3>
  {st.connected?<p className="desk-state" data-tone="good">eBay is connected{st.user?` as ${st.user}`:''}.</p>:<>
   {!st.keys&&<form className="desk-grid" onSubmit={e=>{e.preventDefault();void act({action:'keys',...k},'Keys saved.')}}>
    {/* labelled fields the browser's password manager leaves alone (15.12.2026: it filled the e-mail into RuName and a saved password into the Cert ID) */}
    <label className="desk-fine">App ID (Client ID)<input className="desk-input" name="ebay-app-id" autoComplete="off" data-1p-ignore data-lpignore="true" spellCheck={false} value={k.clientId} onChange={e=>setK({...k,clientId:e.target.value})}/></label>
    <label className="desk-fine">Cert ID (Client Secret) — paste it from developer.ebay.com → Application Keys → FAN LIFE Shop<input className="desk-input" name="ebay-cert-id" autoComplete="off" data-1p-ignore data-lpignore="true" spellCheck={false} placeholder="PRD-…" value={k.clientSecret} onChange={e=>setK({...k,clientSecret:e.target.value})}/></label>
    <label className="desk-fine">RuName<input className="desk-input" name="ebay-runame" autoComplete="off" data-1p-ignore data-lpignore="true" spellCheck={false} value={k.ruName} onChange={e=>setK({...k,ruName:e.target.value})}/></label>
    <button className="desk-btn min-h-tap" disabled={api.busy}>Save keys</button></form>}
   {st.keys&&<button className="desk-btn min-h-tap" disabled={api.busy} onClick={async()=>{const out=await act({action:'connect'},'');if(out?.url)window.location.href=out.url}}>Connect the eBay account</button>}
  </>}

  <h3 className="desk-h">2 · The channel</h3>
  <div className="desk-grid">
   <label className="desk-check min-h-tap"><input type="checkbox" checked={s.on} onChange={e=>void act({action:'settings',on:e.target.checked},e.target.checked?'The channel is on.':'The channel is off.')}/> Channel on</label>
   <label>Marketplace <select className="desk-input" value={s.marketplace} onChange={e=>void act({action:'settings',marketplace:e.target.value})}>{MARKETPLACES.map(m=><option key={m}>{m}</option>)}</select></label>
   <label>Keep at least (% of the price) <input className="desk-input" type="number" min={10} max={60} defaultValue={s.floor} onBlur={e=>void act({action:'settings',floor:Number(e.target.value)})}/></label>
   <label>Promoted listings, paid only on a sale (%) <input className="desk-input" type="number" min={0} max={15} step={.5} defaultValue={s.adRate*100} onBlur={e=>void act({action:'settings',adRate:Number(e.target.value)/100})}/></label>
   <label>Buy 2, save (%) <input className="desk-input" type="number" min={0} max={30} defaultValue={s.multiBuy} onBlur={e=>void act({action:'settings',multiBuy:Number(e.target.value)})}/></label>
   <label>New listings a month (free allowance) <input className="desk-input" type="number" min={0} max={1000} defaultValue={s.monthlyCap} onBlur={e=>void act({action:'settings',monthlyCap:Number(e.target.value)})}/></label>
   <label className="desk-check min-h-tap"><input type="checkbox" checked={s.autoPrint} onChange={e=>void act({action:'settings',autoPrint:e.target.checked})}/> Send print orders to the printer at once (the card in Printify pays). Off: you approve each one.</label>
  </div>
  <form className="desk-grid" aria-label="Business address" onSubmit={e=>{e.preventDefault();void act({action:'settings',maker:mk},'Address saved.')}}>
   <p className="desk-fine">Business address (manufacturer and EU responsible person on every listing):</p>
   {(['name','street','city','postalCode','country','email'] as const).map(f=><input key={f} className="desk-input" aria-label={f} placeholder={{name:'Business name',street:'Street and number',city:'City',postalCode:'Postal code',country:'Country (GR)',email:'Email'}[f]} value={mk[f]} onChange={e=>setMk({...mk,[f]:e.target.value})}/>)}
   <button className="desk-btn min-h-tap" disabled={api.busy}>Save address</button></form>
  <p className="desk-fine">This month: {d.month.key===new Date().toISOString().slice(0,7)?d.month.made:0} of {s.monthlyCap} new listings · {listed.length} live · last run {last?new Date(last.at).toLocaleString('en-GB',{timeZone:'Europe/Athens'}):'never'}{last?.notes.length?` · ${last.notes.join(' · ')}`:''}</p>
  <button className="desk-btn min-h-tap" disabled={api.busy||!st.connected} onClick={()=>void act({action:'run'},'Run finished.')}>Run now</button>

  <h3 className="desk-h">3 · Sell something you hold</h3>
  <form className="desk-grid" onSubmit={async e=>{e.preventDefault();if(!files.length){api.setError('Add at least one photo.');return}
   const photos=await Promise.all(files.slice(0,8).map(shrink));const out=await act({action:'item',...it,price:Number(it.price),quantity:Number(it.quantity),photos},'Listed on eBay.');if(out){setIt({title:'',description:'',price:'',quantity:'1',condition:'USED_GOOD'});setFiles([])}}}>
   <input className="desk-input" required maxLength={80} placeholder="Title (what a buyer would search)" aria-label="Title" value={it.title} onChange={e=>setIt({...it,title:e.target.value})}/>
   <textarea className="desk-input" required rows={3} placeholder="Size, season, condition, anything a buyer asks" aria-label="Description" value={it.description} onChange={e=>setIt({...it,description:e.target.value})}/>
   <select className="desk-input" aria-label="Condition" value={it.condition} onChange={e=>setIt({...it,condition:e.target.value})}>{CONDITIONS.map(c=><option key={c} value={c}>{COND_L[c]}</option>)}</select>
   <input className="desk-input" required type="number" min={1} step={.01} placeholder="Price (€)" aria-label="Price" value={it.price} onChange={e=>setIt({...it,price:e.target.value})}/>
   <input className="desk-input" type="number" min={1} max={99} aria-label="Quantity" value={it.quantity} onChange={e=>setIt({...it,quantity:e.target.value})}/>
   <input className="desk-input" type="file" accept="image/*" multiple capture="environment" aria-label="Photos" onChange={e=>setFiles([...(e.target.files??[])])}/>
   <button className="desk-btn min-h-tap" disabled={api.busy||!st.connected}>List on eBay</button></form>
  {d.items.length>0&&<ul className="desk-list">{d.items.slice().reverse().map(x=><li key={x.id}>{x.title} · {eur(x.price)} · {x.status}{x.error?` — ${x.error}`:''}
   {x.status==='error'&&<button className="desk-btn ghost min-h-tap" disabled={api.busy} onClick={()=>void act({action:'relist',id:x.id},'Listed.')}>Try again</button>}
   {x.status==='listed'&&<button className="desk-btn ghost min-h-tap" disabled={api.busy} onClick={()=>void act({action:'end',id:x.id},'Listing ended.')}>End</button>}</li>)}</ul>}

  <h3 className="desk-h">4 · Orders</h3>
  {d.orders.length?<ul className="desk-list">{d.orders.slice(-20).reverse().map(o=><li key={o.orderId}>{new Date(o.at).toLocaleDateString('en-GB')} · {o.total} · {o.lines.map(l=>`${l.quantity}× ${l.title}`).join(', ')} · {o.shippedToEbay||!o.waiting&&o.tracking?'shipped':o.printStatus??(o.waiting?'waiting for you':'open')}</li>)}</ul>:<p className="desk-fine">No eBay order yet.</p>}

  <h3 className="desk-h">5 · On eBay</h3>
  <p className="desk-fine">{listed.length} listed from the shop{bad.length?` · ${bad.length} refused by eBay (shown below; the run tries others)`:''}.</p>
  {bad.length>0&&<ul className="desk-list">{bad.slice(0,10).map(l=><li key={l.productId}>{l.productId}: {l.error}</li>)}</ul>}
 </section>
}
