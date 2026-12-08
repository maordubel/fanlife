'use client'
import {useEffect,useState} from 'react'

type Copy={size:string;buy:string;opening:string;free:string;error:string;thanks:string}
/**
 * BUY A PRINTFUL PRODUCT, HERE (7.12.2026): the sizes as big buttons, then our own Stripe checkout (card, address) — the
 * price is read on the server, the page only says which size. After paying the buyer lands back here with a thank-you.
 */
export function PfBuy({id,sizes,copy,money}:{id:string;sizes:{id:number;label:string;price:number}[];copy:Copy;money:Record<number,string>}){
 const [pick,setPick]=useState<number|null>(sizes.length===1?sizes[0]!.id:null),[busy,setBusy]=useState(false),[err,setErr]=useState<string|null>(null)
 const [thanks,setThanks]=useState(false)
 useEffect(()=>{setThanks(new URLSearchParams(window.location.search).get('bought')==='1')},[])
 const go=async()=>{if(!pick)return;setBusy(true);setErr(null)
  try{const r=await fetch('/api/shop/printful/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,size:pick})}),j=await r.json() as {url?:string;error?:string}
   if(j.url){window.location.href=j.url;return}setErr(j.error||copy.error)}catch{setErr(copy.error)}setBusy(false)}
 return <div className="wks-pfbuy" id="buy">
  {thanks&&<p className="wks-pfbuy-thanks" role="status">{copy.thanks}</p>}
  {sizes.length>1&&<fieldset className="wks-pfbuy-sizes"><legend className="wk-small">{copy.size}</legend>
   {sizes.map(s=><button key={s.id} type="button" className="wks-pfbuy-size min-h-tap" aria-pressed={pick===s.id} onClick={()=>setPick(s.id)}>{s.label}</button>)}</fieldset>}
  <button type="button" className="wk-btn min-h-tap wks-buybig" disabled={!pick||busy} onClick={()=>void go()} aria-busy={busy||undefined}>{busy?copy.opening:pick?`${copy.buy} · ${money[pick]}`:copy.size}</button>
  <p className="wk-small">{copy.free}</p>
  {err&&<p className="wk-small" role="alert">{err}</p>}
 </div>
}
