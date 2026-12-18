'use client'
import {useEffect,useRef,useState} from 'react'
import {nearby,secret,sites,type Site} from '@/lib/life/hood/district/secrets'

export function StreetSignal({club,locate,canvas,cue}:{club:string;locate:()=>ReturnType<typeof nearby>;canvas:()=>HTMLCanvasElement|null;cue:(key:string)=>void}){
  const [site,set]=useState<Site|null>(null),[playing,show]=useState<ReturnType<typeof secret>>(null)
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
    const result=secret(site,code,club)
    if(!result){miss(true);return}
    dialog.current?.close();cue(result.sound);show(result)
  }
  if(!site&&!playing)return null
  const radio=site===sites[0]||site===sites[3]
  return <div style={{position:'absolute',top:'22%',left:'50%',transform:'translateX(-50%)',zIndex:65,background:'var(--lg-glass-solid)',color:'var(--lg-paper)',borderRadius:12,padding:'0 10px',textAlign:'center'}}>
    {playing?<><div role="status">{playing.line}</div><button className="min-h-tap" onClick={()=>show(null)}>Stop effects</button></>:<>
      <button className="min-h-tap" onClick={()=>{miss(false);dialog.current?.showModal()}}>{radio?'Tune in':site===sites[1]?'Dial':'Inspect frame'}</button>
      <dialog data-life="signal" ref={dialog} style={{margin:'auto',padding:18,borderRadius:14,background:'var(--lg-glass-solid)',color:'var(--lg-paper)'}}>
        <form onSubmit={e=>{e.preventDefault();tryCode(String(new FormData(e.currentTarget).get('entry')??''))}}>
          {radio&&<label>Find the full ninety · {dial} FM
            <input className="block min-h-tap" type="range" min={88} max={108} value={dial} onChange={e=>tune(Number(e.target.value))}/>
            <button type="button" className="min-h-tap block" onClick={()=>tryCode(dial===90?'ULTRAS':'')}>Listen</button></label>}
          <input name="entry" aria-label="Secret" className="block min-h-tap" maxLength={24} autoComplete="off" placeholder={radio?'Dedication':'Leave a message'}/>
          {wrong&&<p role="status">No signal.</p>}
          <button type="submit" className="min-h-tap px-3">Try</button>
          <button type="button" className="min-h-tap px-3" onClick={()=>dialog.current?.close()}>Close</button>
        </form>
      </dialog>
    </>}
  </div>
}
