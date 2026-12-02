'use client'
import copy from '@/messages/en.album.json'
import type {Standing,WingInfo} from '@/lib/album/view'

/**
 * The quiet race (01.12.2026): against yourself (this week against your best week) and against the album (how full yours is
 * beside every other collector's, the pages you were among the first ten to finish, and this week's race of the clubs).
 * Measured in stickers stuck, never in money. A share is said only once five collectors exist (worker_album_standing).
 */
const t=(s:string,v:Record<string,string|number>)=>s.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))

export function Race({standing,wings,mine}:{standing:Standing;wings:Map<string,WingInfo>;mine:string}){
 const top=standing.race.slice(0,6),max=Math.max(1,...top.map(r=>r.stuck)),best=Math.max(standing.bestWeek,standing.thisWeek)
 return <details className="alb-race"><summary className="min-h-tap"><span>{copy.race.title}</span>
   <span className="alb-race-peek tabular-nums">{standing.thisWeek}<small>/{best}</small></span></summary>
  <div className="alb-race-body">
   <div className="alb-race-me">
    <p><span className="alb-k">{copy.race.week}</span><b className="tabular-nums">{standing.thisWeek}</b></p>
    <p><span className="alb-k">{copy.race.best}</span><b className="tabular-nums">{best}</b></p>
    <span className="alb-race-bar" aria-hidden="true" style={{['--p' as string]:String(best?Math.min(1,standing.thisWeek/best):0)}}/>
    {standing.thisWeek>0&&standing.thisWeek>=best&&<p className="alb-race-best">{copy.race.newBest}</p>}
   </div>
   <p className="alb-race-ahead">{standing.ahead===null?t(copy.race.early,{n:standing.collectors}):t(copy.race.ahead,{n:standing.ahead})}</p>
   {standing.firsts.length>0&&<div><h3 className="alb-k">{copy.race.firsts}</h3><ul className="alb-race-firsts">{standing.firsts.map(f=><li key={`${f.club}:${f.page}`}>{t(copy.race.firstOne,{club:wings.get(f.club)?.name??f.club,page:f.page,place:f.place})}</li>)}</ul></div>}
   {top.length>0&&<div><h3 className="alb-k">{copy.race.clubs}</h3>
    <ol className="alb-race-clubs" aria-describedby="alb-race-note">{top.map(r=>{const w=wings.get(r.club);return <li key={r.club} data-mine={r.club===mine||undefined}
     style={{['--p' as string]:String(r.stuck/max)}}>
     <span className="alb-race-club">{w?.name??r.club}{r.club===mine&&<small> · {copy.race.mine}</small>}</span><b className="tabular-nums">{r.stuck}</b><i aria-hidden="true"/></li>})}</ol>
    <p id="alb-race-note" className="alb-fine">{copy.race.clubsNote}</p></div>}
   <div><h3 className="alb-k">{copy.race.earn}</h3><ul className="alb-race-earn">{copy.race.earnList.map(e=><li key={e}>{e}</li>)}</ul></div>
  </div>
 </details>
}
