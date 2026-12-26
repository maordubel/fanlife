import {actInput, type ActCue, type ActState, type Pt} from './acts'
import {rackAt} from './arcs'
import {dialDigit, holeAt, type Dial} from './cards'
type Pick = {p:Pt; finger:number; t:number; moved:boolean; second:boolean}
import {variantOf} from './registry'
import {variantTouch,type Fingers} from './scenes/variants'
export type Grip = {start?:Pick; selected?:Pt; phase?:string} & Fingers
type S = {held:unknown; phase?:string; items:{p:Pt;in:boolean}[]; coins:{p:Pt;onSill:boolean}[]}
const dist=(a:Pt,b:Pt)=>Math.hypot(a.x-b.x,a.y-b.y)
const pair=new Set(['three-yeses','kit-detective','four-sightlines','who-was-there','exhibition'])
export function command(s:ActState,n:number):ActCue[]{
  if(variantOf(s))return []
  const act=s.act,t=performance.now()
  let from={x:.5,y:.48},to={...from}
  if(act==='phone-call')return s.done?[]:dialDigit(s as Dial,(n+1)%10)
  if(act==='ticket-desk'||act==='leaflet-ledger')to.x=n===0?.12:.88
  else if(act==='crate-shift')from.x=to.x=n===0?.24:.76
  else if(act==='drawer-pull')to.y=.77
  else if(act==='combo-two')to=n===1?{x:.5,y:.12}:{x:n===0?.14:.86,y:.48}
  else if(act==='late-shift'){from={x:.5,y:.22};to={x:.2+.3*n,y:.78}}
  else if(act==='one-exposure'){if(n===1)from.y=to.y=.94;else to.y=.38}
  else if(act!=='dads-pace')return []
  const ev:ActCue[]=[]
  for(const [k,p] of [['down',from],['move',to],['up',to]] as const)if(!s.done)ev.push(...actInput(s,{k,p,t}))
  return ev
}
/** One finger owns the gesture. A stationary selection can be completed with a second tap. */
export function handleTouch(s:ActState,g:Grip,k:'down'|'move'|'up'|'cancel',p:Pt,t:number,finger:number):ActCue[]{
  const own=variantOf(s);if(own)return variantTouch(own,s as never,g,k,p,t,finger)
  const a=s.act,o=s as unknown as S
  // The portrait stand has its pattern above the tiles. Map each press to the original board cell.
  if(a==='tifo-mosaic'){
    if(k!=='down')return []
    const x=Math.floor((p.x-.08)/.21),y=Math.floor((p.y-.3575)/.155)
    if(x<0||x>3||y<0||y>3)return []
    return actInput(s,{k:'down',t,p:{x:.08+.13*(x+.5),y:.12+.169*(y+.5)}})
  }
  if(a==='crest-kit'&&o.phase==='rack'&&k==='up'){
    // a finger beside a shirt means the shirt
    const near=Array.from({length:6},(_,n)=>rackAt(n)).sort((x,y)=>Math.hypot(x.x-p.x,x.y-p.y)-Math.hypot(y.x-p.x,y.y-p.y))[0]!
    if(Math.hypot(near.x-p.x,near.y-p.y)<.16)p=near
  }
  const send=(kind:'down'|'move'|'up',q:Pt)=>actInput(s,{k:kind,p:q,t})
  if(g.phase!==o.phase){g.phase=o.phase;g.selected=undefined}
  const twice=pair.has(a)||((a==='chalk-goal'||a==='cup-table')&&o.phase==='place')||(a==='crest-kit'&&o.phase==='crest')
  if(k==='down'){
    if(g.start)return []
    const second=!!g.selected&&twice&&o.held!=null
    g.start={p,t,finger,moved:false,second}
    if(second)return []
    if(a==='coin-count'||a==='pocket-check'){
      const items=a==='coin-count'?o.coins.filter(c=>!c.onSill):o.items
      const near=[...items].sort((x,y)=>dist(x.p,p)-dist(y.p,p))[0]
      if(near&&dist(near.p,p)<.086)return send('down',near.p)
    }
    return send('down',p)
  }
  const b=g.start
  if(!b||b.finger!==finger)return []
  if(k==='cancel'){
    g.start=undefined;g.selected=undefined
    // Do not turn OS interruptions into irreversible choices.
    const fields=s as unknown as Record<string,unknown>
    for(const key of ['press','grab','grabbed','pulling','lastPen','lastA','from','peelFrom','finger','swipe','drag'])if(key in fields&&!Array.isArray(fields[key])&&typeof fields[key]==='object')fields[key]=null
    if(a==='raid-slip')fields.holding=false
    if((twice||a==='coin-count'||a==='pocket-check'||a==='late-shift'||a==='packet-open'||a==='keepsake-give')&&o.held!=null) o.held=null
    return []
  }
  b.moved ||= dist(b.p,p)>.026
  if(k==='move')return !b.moved&&(twice||a==='phone-call'||a==='coin-count'||a==='pocket-check')?[]:send('move',p)
  g.start=undefined
  if(twice){
    if(!b.second&&!b.moved&&o.held!=null){g.selected=b.p;return ['tick']}
    g.selected=undefined
    if(b.second){const ev=send('move',p);return [...ev,...send('up',p)]}
  }
  if(a==='fanzine-deadline'){
    const row=(v:Pt)=>Math.floor((v.y-.1)/.075)
    if(!b.moved&&row(b.p)>=0&&row(b.p)<12){
      if(g.selected&&row(g.selected)===row(b.p)){g.selected=undefined;return send('up',{x:b.p.x>.5?.05:.95,y:b.p.y})}
      g.selected=b.p;send('up',b.p);return ['tick']
    }
    g.selected=undefined
  }
  if(!b.moved){
    if(a==='coin-count'&&o.held!=null)return send('up',{x:p.x,y:.79})
    if(a==='pocket-check'&&o.held!=null)return send('up',{x:.78,y:.62})
    if(a==='late-shift'&&p.y>.62&&o.held==null)return command(s,Math.min(2,Math.max(0,Math.round((p.x-.2)/.3))))
    if(a==='phone-call'&&!s.done){
      const dial=s as Dial
      const hole=Array.from({length:10},(_,i)=>i).sort((a,b)=>dist(holeAt(a),p)-dist(holeAt(b),p))[0]!
      if(dist(holeAt(hole),p)<=.09){dial.grab=null;return dialDigit(dial,(hole+1)%10)}
    }
  }
  return send('up',p)
}

