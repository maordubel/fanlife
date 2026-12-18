'use client'
import {useEffect,useRef,useState} from 'react'
import {secret,siteKind,type Site,type SecretEffect} from '@/lib/life/hood/district/secrets'
import css from './signal.module.css'

/**
 * Street secrets at a real prop (rule life-director-and-secrets). Mounted only in free roam: a mission, a talk, the map
 * or the pause unmounts it, and the unmount restores the picture, so every effect ends there. Stop effects is always on
 * screen while one plays. Words from the copy system.
 */
export function StreetSignal({club,year,locate,canvas,cue,w}:{club:string;year:number|null;locate:()=>Site|null;canvas:()=>HTMLCanvasElement|null;cue:(key:string)=>void;w:(k:string)=>string}){
  const [site,set]=useState<Site|null>(null),[playing,show]=useState<SecretEffect|null>(null)
  const [wrong,miss]=useState(false),[dial,tune]=useState(88)
  const dialog=useRef<HTMLDialogElement>(null)
  const read=useRef(locate);read.current=locate
  const surface=useRef(canvas);surface.current=canvas
  useEffect(()=>{
    const tick=()=>set(read.current())
    tick();const id=setInterval(tick,250)
    return ()=>clearInterval(id)
  },[])
  useEffect(()=>{dialog.current?.close();miss(false);tune(88)},[site])
  useEffect(()=>{
    if(!playing)return
    const c=surface.current(),before=c?.style.filter??''
    if(c&&playing.look)c.style.filter=playing.look
    const timer=setTimeout(()=>show(null),playing.seconds*1000)
    return ()=>{clearTimeout(timer);if(c&&playing.look)c.style.filter=before}
  },[playing])
  function tryCode(code:string){
    if(!site||read.current()!==site)return
    const result=secret(site,code,club,year)
    if(!result){miss(true);return}
    dialog.current?.close();cue(result.sound);show(result)
  }
  if(!site&&!playing)return null
  const kind=site?siteKind(site):'radio'
  return <div className={css.signal} data-life="signal">
    {playing?<><div role="status">{w(playing.line)}</div><button type="button" className={css.btn + ' min-h-tap'} onClick={()=>show(null)}>{w('hood.signal.stop')}</button></>:<>
      <button type="button" className={css.btn + ' min-h-tap'} onClick={()=>{miss(false);dialog.current?.showModal()}}>{w('hood.signal.open.'+kind)}</button>
      <dialog data-life="signal-dialog" ref={dialog} className={css.dialog}>
        <form onSubmit={e=>{e.preventDefault();tryCode(String(new FormData(e.currentTarget).get('entry')??''))}}>
          {kind==='radio'&&<label className={css.row}>{w('hood.signal.tune').replace('{fm}',String(dial))}
            <input className={css.range} type="range" min={88} max={108} value={dial} onChange={e=>tune(Number(e.target.value))}/>
            <button type="button" className={css.btn + ' min-h-tap'} onClick={()=>tryCode(dial===90?'ULTRAS':'')}>{w('hood.signal.listen')}</button></label>}
          <input name="entry" aria-label={w('hood.signal.entry')} className={css.input} maxLength={24} autoComplete="off" placeholder={w(kind==='radio'?'hood.signal.hint.radio':'hood.signal.hint.other')}/>
          {wrong&&<p role="status">{w('hood.signal.none')}</p>}
          <div className={css.row}>
            <button type="submit" className={css.btn + ' min-h-tap'}>{w('hood.signal.try')}</button>
            <button type="button" className={css.btn + ' min-h-tap'} onClick={()=>dialog.current?.close()}>{w('hood.signal.close')}</button>
          </div>
        </form>
      </dialog>
    </>}
  </div>
}
