'use client'
import {useRef,useState} from 'react'
import copy from '@/messages/en.album.json'
import {albumSound} from '../sound'
import {Confetti} from '../Confetti'
import {StickerFace,livery} from '../Sticker'
import {withStuck,type Page,type Slot,type WingInfo} from '@/lib/album/view'
import {StickScene} from './StickScene'

/**
 * "Stick them all" (24.12.2026): the hand goes round the album by itself — each sticker peels, flies to its own frame on its
 * own page and is pressed in, quicker as it finds its rhythm, a page made whole stopping the run for its stamp. It can be
 * cut short at any moment: the rest go in without the show. The database is asked one sticker at a time, as ever, so
 * a run that stops half-way has stuck exactly what it says.
 */
const say=(t:string,v:Record<string,string|number>)=>t.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))
export function StickRun({items,pageOf,onStick,onDone,muted,setMuted}:{items:{slot:Slot;wing:WingInfo}[];pageOf:(id:string)=>Page|undefined;/** answers a line to say when a page or a club was made whole */onStick:(id:string)=>Promise<{ok:boolean;note?:string|null}>;onDone:(n:number,note:string|null)=>void;muted:boolean;setMuted:(m:boolean)=>void}){
 const [i,setI]=useState(0),[inn,setIn]=useState<ReadonlySet<string>>(new Set()),[end,setEnd]=useState<'done'|'failed'|null>(null),[rush,setRush]=useState(false)
 const note=useRef<string|null>(null),stop=useRef(false),count=useRef(0)
 const cur=items[i],page=cur?pageOf(cur.slot.id):undefined
 // each sticker is asked for once: a run cut short while one is in the air waits for that same answer
 const asked=useRef(new Map<string,Promise<boolean>>())
 const one=(id:string)=>{const a=asked.current,hit=a.get(id);if(hit)return hit
  const p=onStick(id).then(r=>{if(r.ok){count.current++;note.current=r.note??note.current}return r.ok});a.set(id,p);return p}
 const next=(ok:boolean)=>{
  if(stop.current)return
  if(!ok){setEnd('failed');return}
  setIn(x=>new Set(x).add(cur!.slot.id))
  if(i+1>=items.length){setEnd('done');albumSound.glint()}else setI(i+1)
 }
 /** the rest without the show: the one in the air lands by itself, everything after it is stuck straight in */
 const skip=async()=>{
  stop.current=true;setRush(true)
  const left=items.slice(i),done=new Set(inn)
  for(const x of left){const ok=await one(x.slot.id);if(!ok){setIn(done);setEnd('failed');return}done.add(x.slot.id);setIn(new Set(done))}
  albumSound.thup();setEnd('done')
 }
 const wings=[...new Map(items.filter(x=>inn.has(x.slot.id)).map(x=>[x.wing.id,x.wing])).values()]
 return <div className="rk rk-wide" style={cur?livery(cur.wing):undefined}>
  <div className="rk-top">
   <p className="alb-k tabular-nums">{end?copy.run.over:say(copy.run.at,{n:Math.min(items.length,(rush?inn.size:i)+1),all:items.length})}</p>
   <button type="button" className="alb-mute min-h-tap" aria-pressed={muted} onClick={()=>setMuted(!muted)}>{muted?'Sound off':'Sound on'}</button>
   {!end&&!rush&&<button type="button" className="alb-skip min-h-tap" onClick={()=>void skip()}>{copy.run.skip}</button>}
   <span className="rk-run-bar" aria-hidden="true" style={{['--p' as string]:String(items.length?inn.size/items.length:0)}}/>
  </div>
  {!end&&!rush&&cur&&page&&<StickScene key={cur.slot.id} s={cur.slot} w={cur.wing} variant={cur.slot.best} page={withStuck(page,inn)} fast pace={Math.max(.25,1-i*.12)} onStick={()=>one(cur.slot.id)} onDone={next}/>}
  {!end&&rush&&<p className="rk-say" role="status">{copy.run.rush}</p>}
  {end&&<div className="rk-end">
   {end==='done'&&<span className="rk-burst-center"><Confetti size={2.4} seed={`run-${items.length}`}/></span>}
   <p className="rk-end-title">{count.current===1?copy.run.one:say(copy.run.many,{n:count.current})}</p>
   <ul className="rk-haul" aria-hidden="true">{items.filter(x=>inn.has(x.slot.id)).slice(-5).map((x,k,a)=><li key={x.slot.id} style={{['--k' as string]:k-(a.length-1)/2}}><span className="rk-haul-card"><StickerFace s={x.slot} w={x.wing} variant={x.slot.best}/></span></li>)}</ul>
   <p className="rk-say">{end==='failed'?copy.run.failed:note.current??(wings.length>1?say(copy.run.across,{n:wings.length}):say(copy.run.into,{club:wings[0]?.name??''}))}</p>
   <button type="button" className="alb-btn min-h-tap" onClick={()=>onDone(count.current,note.current)}>To my album</button>
  </div>}
 </div>
}
