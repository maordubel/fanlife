'use client'
import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {useAdminApi} from '@/components/master/adminApi'
import type {PfDoc,PfProduct} from '@/lib/shop/printful/types'
import type {Idea} from '@/lib/shop/ideas'

/**
 * THE DESIGN STUDIO (owner, 8.12.2026: "a board that helps design, suggests designs, makes designing easy").
 * Top to bottom: what to design next (ideas ranked by what each club lacks, each with its ready prompt for Google Flow) →
 * turn a picture into a full-print set (upload or paste an address, name it, pick the club and the products, Make) → every
 * design with the products it is on and the ones it is missing → what failed, with Try again.
 */
type Pf={doc:PfDoc;connected:boolean;set:{key:string;label:string}[]}
type IdeaOut=Idea&{club:string;prompt:string}
const FLOW='https://flow.google.com'
const eur=(c:number)=>`€${(c/100).toFixed(2)}`

export function DesignStudio({subjects}:{subjects:{id:string;name:string}[]}){
 const api=useAdminApi(),[pf,setPf]=useState<Pf|null>(null),[ideas,setIdeas]=useState<IdeaOut[]>([]),[copied,setCopied]=useState('')
 const [sub,setSub]=useState('fanlife'),[name,setName]=useState(''),[url,setUrl]=useState(''),[data,setData]=useState<string|null>(null),[keys,setKeys]=useState<string[]>(['bomber','hoodie','sweatshirt','tee','bucket','tote'])
 const [report,setReport]=useState<string[]>([]),maker=useRef<HTMLElement>(null)
 const load=useCallback(async()=>{const [p,h]=await Promise.all([api.get<Pf>('shop/printful'),api.get<{ideas:IdeaOut[]}>('shop/hq')]);if(p)setPf(p);if(h)setIdeas(h.ideas)},[api])
 useEffect(()=>{void load()},[load])
 const designs=useMemo(()=>{const m=new Map<string,PfProduct[]>();for(const p of pf?.doc.products??[]){const k=p.title.split(' · ')[0]!;m.set(k,[...(m.get(k)??[]),p])}
  return [...m].map(([n,ps])=>({name:n,ps,cover:ps.find(p=>p.status==='live'&&p.images[0])?.images[0]??null,subject:ps[0]!.subject})).sort((a,b)=>b.ps.length-a.ps.length)},[pf])
 const failed=(pf?.doc.products??[]).filter(p=>p.status==='error')
 if(!pf)return <p className="desk-state" role="status">{api.error||'Opening the studio…'}</p>
 const labelOf=(k:string)=>pf.set.find(s=>s.key===k)?.label??k
 const keyOf=(p:PfProduct)=>pf.set.find(s=>p.title.endsWith(` · ${s.label}`))?.key
 const takeIdea=(i:IdeaOut)=>{setSub(i.subject);setName(i.name);setKeys(i.products.filter(k=>pf.set.some(s=>s.key===k)));maker.current?.scrollIntoView({behavior:'smooth',block:'start'})}
 const copy=async(i:IdeaOut)=>{try{await navigator.clipboard.writeText(i.prompt);setCopied(i.id)}catch{window.prompt('Copy the prompt:',i.prompt)}}
 const pick=(f:File|undefined)=>{if(!f)return;const r=new FileReader();r.onload=()=>{setData(String(r.result));setUrl('');if(!name)setName(f.name.replace(/\.\w+$/,'').replace(/[-_]+/g,' ').slice(0,60))};r.readAsDataURL(f)}
 const make=async()=>{const out=await api.post<Pf&{made:number;failed:string[]}>('shop/printful',{action:'design',name,subject:sub,keys,...(data?{data}:{url})},'Set made. Mock-ups arrive within the hour.')
  if(out){setPf(out);setReport(out.failed??[]);setData(null);setUrl('');setName('');void load()}}
 const more=async(id:string,k:string[])=>{const out=await api.post<Pf&{failed?:string[]}>('shop/printful',{action:'inspire',id,keys:k},'More made. Mock-ups arrive within the hour.');if(out){setPf(out);setReport(out.failed??[])}}
 const retry=async(ids?:string[])=>{const out=await api.post<Pf&{tried:number;made:number}>('shop/printful',{action:'retry',...(ids?{ids}:{})},'Tried again.');if(out){setPf(out);api.setNotice(`Tried ${out.tried}, made ${out.made}.`)}}
 const ready=!!name.trim()&&!!keys.length&&(!!data||/^https:\/\//.test(url))

 return <div className="studio">
  {api.error&&<p className="desk-state" role="alert" data-tone="bad">{api.error}</p>}
  {api.notice&&<p className="desk-state" role="status">{api.notice}</p>}

  <section className="desk-card" aria-labelledby="st-ideas"><h2 className="desk-h2" id="st-ideas">What to design next</h2>
   <p className="desk-fine">Ranked by what each club still lacks. Each is the Bloomfield recipe — a vintage collage of the club’s own ground and streets in its colours, no crests and no letters. Copy the prompt into Google Flow, download the picture, then make the set below.</p>
   <ul className="studio-ideas">{ideas.map(i=><li key={i.id}>
    <p className="studio-club">{i.club}</p><h3>{i.name}</h3><p>{i.story}</p><p className="studio-pal">{i.palette}</p>
    <span className="hq-acts">
     <button type="button" className="desk-btn min-h-tap" onClick={()=>void copy(i)}>{copied===i.id?'Copied ✓':'Copy prompt'}</button>
     <a className="desk-btn ghost min-h-tap" href={FLOW} target="_blank" rel="noreferrer">Google Flow ↗</a>
     <button type="button" className="desk-btn ghost min-h-tap" onClick={()=>takeIdea(i)}>I have the picture</button>
    </span></li>)}</ul>
  </section>

  <section className="desk-card" aria-labelledby="st-make" ref={maker}><h2 className="desk-h2" id="st-make">Make a full-print set</h2>
   <div className="studio-make">
    <div className="studio-drop">
     {/* eslint-disable-next-line @next/next/no-img-element */}
     {data||url?<img src={data??url} alt="The design" width={240} height={360}/>:<span aria-hidden="true">Portrait picture, 1600 px wide or more</span>}
     <label className="desk-btn ghost min-h-tap">Upload a picture<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={e=>pick(e.target.files?.[0])}/></label>
     <input className="desk-input" inputMode="url" placeholder="…or paste a picture address (https://)" aria-label="Picture address" value={url} onChange={e=>{setUrl(e.target.value.trim());setData(null)}}/>
    </div>
    <div className="desk-grid">
     <label>Design name (no club names — it travels to eBay) <input className="desk-input" value={name} maxLength={60} onChange={e=>setName(e.target.value)} placeholder="e.g. Leoforos ’78"/></label>
     <label>Club <select className="desk-input" value={sub} onChange={e=>setSub(e.target.value)}>{subjects.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
     <fieldset className="pf-keys"><legend className="desk-fine">Products</legend>{pf.set.map(k=><label key={k.key} className="desk-check min-h-tap"><input type="checkbox" checked={keys.includes(k.key)} onChange={e=>setKeys(x=>e.target.checked?[...x,k.key]:x.filter(y=>y!==k.key))}/> {k.label}</label>)}</fieldset>
     <button type="button" className="desk-btn min-h-tap" disabled={api.busy||!ready||!pf.connected} onClick={()=>void make()}>{api.busy?'Making… (under a minute a product)':`Make ${keys.length} product${keys.length===1?'':'s'}`}</button>
    </div>
   </div>
   {report.length>0&&<ul className="desk-list">{report.map(r=><li key={r}>{r}</li>)}</ul>}
  </section>

  <section className="desk-card" aria-labelledby="st-d"><h2 className="desk-h2" id="st-d">Designs · {designs.length}</h2>
   <ul className="studio-designs">{designs.map(d=>{const on=new Set(d.ps.filter(p=>p.status!=='error').map(keyOf).filter(Boolean) as string[]),miss=pf.set.map(s=>s.key).filter(k=>!on.has(k)&&k!=='kids-tee'&&k!=='jersey'),src=d.ps.find(p=>p.status==='live')??d.ps[0]!
    return <li key={d.name}>
     {/* eslint-disable-next-line @next/next/no-img-element */}
     {d.cover?<img src={d.cover} alt="" width={120} height={120} loading="lazy"/>:<span className="pf-noimg" aria-hidden="true"/>}
     <span><b>{d.name}</b><small>{subjects.find(s=>s.id===d.subject)?.name??d.subject} · {d.ps.filter(p=>p.status==='live').length} live · from {eur(Math.min(...d.ps.filter(p=>p.priceFrom).map(p=>p.priceFrom),99999))}</small>
      <small>{[...on].map(labelOf).join(' · ')||'—'}</small></span>
     {miss.length>0&&src.status==='live'&&<button type="button" className="desk-btn ghost min-h-tap" disabled={api.busy} onClick={()=>void more(src.id,miss)}>Add the missing {miss.length}</button>}
    </li>})}</ul>
  </section>

  {failed.length>0&&<section className="desk-card" aria-labelledby="st-f"><h2 className="desk-h2" id="st-f">Failed · {failed.length}</h2>
   <p className="desk-fine">Busy-Printify failures are tried again every hour by themselves.</p>
   <button type="button" className="desk-btn min-h-tap" disabled={api.busy} onClick={()=>void retry(failed.slice(0,8).map(p=>p.id))}>Try {Math.min(8,failed.length)} again now</button>
   <ul className="desk-list">{failed.map(p=><li key={p.id}>{p.title} — {p.error}</li>)}</ul>
  </section>}
 </div>
}
