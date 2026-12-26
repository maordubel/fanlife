import type {ActId} from '../story/script/types'
import type {ActState} from './acts'
import type {Act3dState} from '../acts3d/types'
import {variantCue} from './scenes/variants'
import {ripe, type ChantS} from '../acts3d/chant'
import {radioSignal, type Radio} from './acts'
import {KICK3, kickCharge, type KickS} from '../acts3d/kick'
import {touching, type FriskS} from '../acts3d/frisk'
import {canFetch, type RunS} from '../acts3d/run'
import {canCall, sees, type SneakS} from '../acts3d/sneak'
import {gapOf, inWard, isRed, WALK, type MarchS} from '../acts3d/march'
import {blueOf, type WakeS} from '../acts3d/wake'
import type {ConvoyS} from '../acts3d/convoy'
import type {ClothS} from '../acts3d/cloth'
import {MOSAIC, type MosaicS} from '../acts3d/mosaic'
import {voice, type PressS} from '../acts3d/press'
import {facing, weakest, type CapoS} from '../acts3d/capo'
import {manU,STALL,urgent,type StallS} from '../acts3d/stall'
import {tell,type SwapS} from '../acts3d/swap'
import {alone,type TossS} from '../acts3d/ballback'
import {body,PEN,type PawS} from '../acts3d/shelter'
import {clearOf,coming,type HandS} from '../acts3d/hand'
import {moans,outside,ready,type CabS} from '../acts3d/cab'
import {dueIn,myBall,type RallyS} from '../acts3d/rally'
import {chargeOf, heldCap, type CapsS} from '../acts3d/caps'
import type {MovesS} from '../acts3d/moves'
import {MARK,pinning,winnable,type MarkS} from '../acts3d/mark'
import {open,shown,sightOf,type UpS} from '../acts3d/shoulders'
import {ahead,type RideS} from '../acts3d/drive'
import {free,type BusS} from '../acts3d/bus'
import {atToll,gustAt,jumpNow,type RoofS} from '../acts3d/roof'
import {plugOf} from '../acts3d/plugs'
import {callOff, ROPE, type RopeS} from '../acts3d/rope'
import {inBeam, type Raid, COMBO} from './arcs'
import {goalsOf, STREET, type Street} from './scenes/street-football'
import {RAIL, type Rail} from './scenes/shirt-memory'
import {doorsLeft, FARE, paidOf, type Fare} from './scenes/bus-fare'

/** the touch guide's English (verb, one line, the pause card's detail): the table lives in `guide-words.ts`, the words in `story.act.<id>.verb|touch|detail` */
export {guide} from './guide-words'
import {CUE_WORDS, guide} from './guide-words'

export type Cue = {line:string; locked?:boolean; hot?:boolean; value?:number; actions?:readonly string[]}
type PhaseData = {phase?:string; pt:number; at:number; open:boolean; level:number; t:number; dialed:number[]; number:number[]; held:number|null; ang:number; tr:{target:number;t:number;bpm:number;free:number}; pattern:number[]; period:number; out:boolean; notes:{at:number;len:number;hit:string|null}[]; amit:number; cone:number; sides:string[]; k:number; seen:number; picked:boolean[]; items:{in:boolean}[]; lines:boolean[]; fit:number; pos:number; hold:number; signal:number; v:string; rolls:number[]; plan:boolean[]; now:boolean[]; people:number[]; cx:number; w:number; station:number; dial:number; tilt:number; seam:number; cards:unknown[]}
const pct=(n:number)=>Math.round(n*100)
const offset=(t:number,period:number)=>Math.abs(t/period-Math.round(t/period))
/** a coach line in his language: `story.act.cue.<k>` through the card's words (`tr`), else the English of `CUE_WORDS` */
type Tr = (k: string, vars?: Record<string, string>) => string
const fill = (k: string, vars?: Record<string, string>): string => (CUE_WORDS[`story.act.cue.${k}`] ?? k).replace(/\{(\w+)\}/g, (_, v: string) => vars?.[v] ?? '')
export function liveCue(id:ActId,state:ActState|Act3dState,selected=false,tr?:Tr):Cue{
  // a scene of the script plays the game by its own rules and has its own coach line. Never wired until 26.12.2026: six of them took the page down
  const mine=variantCue(state,tr);if(mine)return mine
  const s=state as unknown as PhaseData
  const p=s.phase,t=s.t
  const L=(k:string,vars?:Record<string,string>)=>tr?tr(`story.act.cue.${k}`,vars):fill(k,vars)
  const cue=(line:string,hot=false,value?:number,actions?:string[]):Cue=>({line,hot,value,actions})
  const own=plugOf((state as {kind?:string}).kind)
  if(own)return own.cue(state as Act3dState,L)
  if((state as {kind?:string}).kind==='frisk'){const f=state as unknown as FriskS,hot=touching(f)>.35
    return f.phase==='pick'?cue(f.pick?L('frisk-'+f.pick):L('frisk-pick')):f.phase==='search'&&f.i<f.order.length?cue(L(hot?'frisk-hold':'frisk-breathe'),hot):cue('')}
  const kind=(state as {kind?:string}).kind
  if(kind==='sneak'){const x=state as unknown as SneakS
    if(x.phase==='doors')return cue(L(x.look===null?'sneak-doors':'sneak-open'),x.look!==null)
    if(x.phase==='chase')return cue(L(x.run>72?'sneak-under':'sneak-side'),x.run>72,undefined,['←','→'])
    if(x.phase!=='sneak')return cue('')
    const seen=x.watch.some(q=>sees(x,q,x.at,x.speed<.25)>0)
    return cue(L(seen?'sneak-freeze':canCall(x)?'sneak-call':x.taking>0?'sneak-take':x.speed>2?'sneak-loud':x.t<9?'sneak-hold':'sneak-throw'),seen||canCall(x))}
  if(kind==='convoy'){const x=state as unknown as ConvoyS,lost=x.riders.some(r=>r.state==='lost'&&x.s-r.s<95),wait=x.riders.some(r=>r.state==='kerb'&&r.s>x.s-10&&r.s<x.s+26);return cue(L(lost?'ride-horn':wait?'ride-slow':x.t<8?'ride-thumb':x.market?'ride-market':'ride-gap'),lost||wait)}
  if(kind==='march'){const x=state as unknown as MarchS,g=gapOf(x);if(x.way==='dad')return x.solo&&x.solo.back===null?cue(''):cue(L('walk-clap'));return cue(L(isRed(x)?'walk-stop':inWard(x)||(x.along>x.ward[0]-4&&x.along<x.ward[0])?'walk-hush':x.way==='fire'&&x.lit===null&&x.along>x.len-24?'walk-light':g===null?'walk-tap':g<WALK.fast?'walk-slower':'walk-good'),isRed(x)||inWard(x))}
  if(kind==='wake'){const x=state as unknown as WakeS;return x.phase==='count'?cue(L('eve-hold')):x.phase==='noise'?cue(L(blueOf(x)>0?'eve-leave':x.drum.jam>0||x.horn.jam>0?'eve-hot':x.pt<7?'eve-both':x.rockets.length<5?'eve-rocket':'eve-both'),blueOf(x)>0):cue('')}
  if(kind==='cloth'){const x=state as unknown as ClothS;return cue(x.endT?'':L(x.load<=0?'roll-dry':x.dog?'roll-dog':x.t<8?'roll-pull':x.load<.25?'roll-low':'roll-wet'),x.load<=0)}
  if(kind==='mosaic'){const x=state as unknown as MosaicS;return cue(x.shot?'':L(x.gust&&!x.gust.saved?'card-hold':x.right>.75&&x.wrong.some(w=>!w.fixed)?'card-tell':'card-sweep'),!!x.gust&&!x.gust.saved,x.gust?x.gust.held/MOSAIC.hold:undefined)}
  if(kind==='press'){const x=state as unknown as PressS,v=voice(x);return x.phase==='done'?cue(''):cue(L(x.phase==='square'?'press-square':x.phase==='jam'?'press-jam':x.phase==='cut'?'press-cut':v==='fast'?'press-hot':v==='fine'?'press-good':'press-turn'),x.phase==='jam'||v==='fast')}
  if(kind==='stall'){const x=state as unknown as StallS,u=manU(x),near=u!==null&&u<STALL.sees,b=urgent(x);return cue(x.endT>=0?'':near?(x.shut?'':L('stall-cloth')):x.shut?L('stall-lift'):b?L(b.k==='pay'?'stall-coin':'stall-good'):'',near&&!x.shut)}
  if(kind==='swap'){const x=state as unknown as SwapS;return cue(x.phase==='riffle'?L(tell(x)>0?'swap-pull':'swap-flick'):x.phase==='wall'&&x.turn%2===1?L('swap-throw'):'',tell(x)>0)}
  if(kind==='toss'){const x=state as unknown as TossS;return cue(x.phase==='held'||x.phase==='in'?L(alone(x,x.free)>0?'toss-pull':'toss-wait'):'')}
  if(kind==='paw'){const x=state as unknown as PawS,stiff=x.phase==='near'&&x.v==='first'&&body(x)==='stiff';return cue(x.phase==='end'||(x.phase==='near'&&x.v==='max')?'':L(stiff?'paw-lift':x.phase==='near'?'paw-creep':x.phase==='hand'?'paw-hold':x.phase==='brush'?'paw-brush':'paw-walk'),stiff,x.phase==='hand'?x.held/PEN.holdS:undefined)}
  if(kind==='hand'){const x=state as unknown as HandS,c=coming(x),near=c&&c.v<6.5?c:null;return cue(x.phase==='lost'?L('hand-raise'):x.phase!=='walk'?'':!x.finger?L('hand-take'):x.stop?L('hand-still'):near&&!clearOf(x,near)?L(near.k==='small'?'hand-up':near.k==='left'?'hand-right':'hand-left'):L('hand-close'),x.phase==='lost'||!!(near&&!clearOf(x,near)))}
  if(kind==='cab'){const x=state as unknown as CabS;return cue(x.phase!=='load'?'':ready(x)&&!moans(x)?L('cab-go'):outside(x).length||x.held?L('cab-drag'):x.flag==='kerb'?L('cab-flag'):L('cab-go'),ready(x)&&!moans(x))}
  if(kind==='rally'){const x=state as unknown as RallyS,due=x.phase==='fly'&&!!x.leg?.mine&&dueIn(x)<.42;return cue(x.phase==='serve'?L('rally-serve'):x.phase==='fly'&&myBall(x)?L(x.asked?'rally-good':due?'rally-now':'rally-wait'):'',due)}
  if(kind==='caps'){const x=state as unknown as CapsS;const held=heldCap(x);return cue(x.phase==='mine'?L(held?'caps-let':'caps-pull'):'',held,x.charge!==null?chargeOf(x):x.aim?.p)}
  if(kind==='moves'){const x=state as unknown as MovesS;return cue(x.phase==='give'||(x.phase==='set'&&x.n===0)?L(x.draw?'moves-let':x.n===0?'moves-draw':'moves-round'):x.phase==='go'?L(x.mode==='pass'?'moves-through':'moves-shoot'):'',x.phase==='go')}
  if(kind==='mark'){const x=state as unknown as MarkS;return cue(x.phase!=='come'?'':L(winnable(x)?'mark-now':pinning(x)?'mark-pin':'mark-slide'),winnable(x),pinning(x)?x.pinned/MARK.sideS:undefined)}
  if(kind==='up'){const x=state as unknown as UpS,w=sightOf(x);return cue(x.phase!=='watch'?'':Math.abs(x.tip)>0.55?L('up-steady'):!w||open(x,w)<=0.35?L('up-slide'):shown(x)?'':L('up-point'),!!w,x.now?x.now.got/1.25:undefined)}
  if(kind==='ride'){const x=state as unknown as RideS,a=ahead(x);return cue(x.phase!=='drive'?'':x.asked&&x.station==='ahead'&&a?.k==='station'?L('ride-station'):a&&a.d<48&&(a.red||a.k==='hump')&&x.v>5?L('ride-ease'):x.v<6?L('ride-push'):L('ride-soft'),!!a?.red,x.tale?x.tale.got/6.4:undefined)}
  if(kind==='roof'){const x=state as unknown as RoofS,g=gustAt(x)>0,j=x.held&&x.air<=0&&jumpNow(x);return cue(x.phase==='climb'?L(g?'roof-gust':'roof-hand'):x.phase==='line'?(x.swap>0?'':L(x.thumb?'roof-follow':'roof-thumb')):x.phase!=='run'?'':atToll(x)?L('roof-toll'):L(j?'roof-now':'roof-hold'),g||j)}
  if(kind==='bus'){const x=state as unknown as BusS;return cue(x.phase==='load'?(x.packed.length===1?L('bus-turn'):L('bus-slide')):x.phase==='door'&&x.step?L(free(x)?'bus-door':'bus-full'):'',x.phase==='door')}
  if(kind==='capo'){const x=state as unknown as CapoS,weak=weakest(x);return cue(L(x.callT!==null?'capo-drum':facing(x)!==weak&&x.voice[weak]<.42?(weak<facing(x)?'capo-left':'capo-right'):'capo-hold'),x.callT!==null)}
  const base=tr?tr(`story.act.${id}.touch`):guide[id][1]
  switch(id){
    case 'radio-dial':{
      const r=state as Radio, close=radioSignal({...r,aerial:1})
      if(r.signal>=.78)return cue(L('radio-clear'),true,r.held/1.6)
      return cue(close>.82?L('radio-aerial'):close>.34?L('radio-close'):r.dial<r.station?L('radio-right'):L('radio-left'),close>.82,close)
    }
    case 'first-touch':case 'tile-flick':case 'penalty-wall':return cue(base)
    case 'street-football':{
      if((state as {kind?:string}).kind!=='kick'){const f=state as unknown as Street;if(f.ball)return cue(L('football-watch'));const n=f.shots.length;return cue(n>=STREET.balls-1?L('football-last',{n:String(goalsOf(f))}):L('football-ball',{n:String(n+1),of:String(STREET.balls)}),n>=STREET.balls-1,goalsOf(f)/STREET.need)}
      const k=state as KickS
      // he takes one at you: his eyes go before his foot does
      if(k.his)return k.his.over?cue(L(k.his.saved?'kick-saved':'kick-beaten')):k.his.dive!==null?cue(L('kick-watch')):cue(L('kick-dive'),true,undefined,['←',L('kick-stay'),'→'])
      const power=k.charge!=null?kickCharge(k):k.swipe?k.power:null
      if(k.draw)return cue(L('kick-draw'),true)
      if(!k.ball.rest)return cue(L('kick-watch'))
      if(power!==null){const [lo,hi]=KICK3.sweet,good=power>=lo&&power<=hi;return cue(good?L('kick-release'):power<lo?L('kick-build'):L('kick-hard'),good,power)}
      return cue(L('kick-goal'))
    }
    case 'drawer-pull':{const f=offset(t,.9),hit=f<=.22-.03*s.level;return cue(hit?L('drawer-now'):L('drawer-wait'),hit,1-f*2,[L('pull')])}
    case 'packet-open':return s.open?cue(L('packet-reveal')):cue(L('packet-seam'),false,s.seam)
    case 'terrace-echo':{if((state as {kind?:string}).kind!=='chant')return cue(base);const c=state as ChantS;return cue(L(c.phase==='rest'?'echo-ready':ripe(c)?'echo-go':c.phase==='hold'?'echo-hold':c.round===0?'echo-turn':'echo-sweep'),ripe(c))}
    case 'last-bus':case 'four-journeys':{const r=state as RunS;return cue(L(r.pal.fetch?'run-back':r.winded?'run-breath':r.t>=r.depart?'run-door':canFetch(r)?'run-pal':r.way==='leave'?(r.v<14?'run':''):r.way==='street'&&r.v<5?'run-race':r.v>5&&r.v<15?'run-dodge':'run'),r.winded||canFetch(r),undefined,['←',L('run-jump'),'→'])}
    case 'shirt-rescue':return cue(Math.abs(s.tilt)<.12?L('carry-level'):s.tilt>0?L('carry-right'):L('carry-left'),Math.abs(s.tilt)<.12,1-Math.abs(s.tilt)/.62)
    case 'banner-crew':{const f=callOff(state as RopeS);return cue(f<ROPE.window?L('rope-now'):L('rope-ring'),f<ROPE.window,undefined,[L('pull')])}
    case 'coin-count':{
      const money=state as {coins:{v:number;onSill:boolean}[];price:number}
      const paid=money.coins.reduce((sum,c)=>sum+(c.onSill?c.v:0),0)
      return cue(L('coins',{paid:String(paid),price:String(money.price)}),paid>=money.price,paid/money.price)
    }
    case 'pocket-check':return cue(L('pocket'),false,s.items.filter(x=>x.in).length/5)
    case 'kit-detective':return cue(selected?L('kit-pile'):s.v==='shirts'?L('kit-shirts'):s.v==='wages'?L('kit-wages'):s.v==='match'?L('kit-match'):base)
    case 'sticker-triangle':return cue(p==='paste'?L('swap-paste'):L('swap-check'))
    case 'lost-scarf':return cue(Math.abs(s.ang)>5.34?L('scarf-pull'):p==='kid'?L('scarf-kid'):L('scarf-circle'),Math.abs(s.ang)>5.34,Math.abs(s.ang)/5.34)
    case 'programme-hunt':return cue(p==='pick'?L('hunt-pick'):p==='slip'?L('hunt-slip'):p==='knot'?L('hunt-knot'):base)
    case 'phone-call':return cue(L('dial',{n:s.number.map((v,i)=>i<s.dialed.length?'✓':String(v)).join('  ·  ')}),false,undefined,['1','2','3','4','5','6','7','8','9','0'])
    case 'late-shift':return cue(L('tray'),false,undefined,[L('tray-left'),L('tray-centre'),L('tray-right')])
    case 'one-exposure':{const n=s.people.filter(x=>Math.abs(x-s.cx)<=s.w/2).length;return cue(n===s.people.length?L('photo-eyes'):L('photo-in',{n:String(n)}),n===s.people.length,n/s.people.length,[L('photo-wider'),L('photo-shoot')])}
    case 'who-was-there':return cue(selected?L('recall-place'):t<5-((s as unknown as {lv:number}).lv??0)?L('recall-look'):L('recall-match'))
    case 'ticket-desk':return cue(L('desk'),false,undefined,[L('desk-written'),L('desk-spoken')])
    case 'tifo-mosaic':{const n=s.now.filter((b,i)=>s.plan[i]!==b).length;return cue(L('tifo',{n:String(n)}),n===1,1-n/16)}
    case 'fanzine-deadline':return cue(selected?L('zine-again'):L('zine-cut',{n:String(Math.max(0,s.lines.filter(Boolean).length-s.fit))}))
    case 'four-sightlines':return cue(selected?L('sight-other'):L('sight-swap'))
    case 'chalk-goal':case 'cup-table':return cue(p==='look'?L('rebuild-look'):p==='toast'?L('rebuild-toast'):selected?L('rebuild-spot'):L('rebuild-pick'))
    case 'dust-trials':return cue(p==='cones'?(s.sides[s.cone]==='L'?L('trial-left'):L('trial-right')):p==='tackle'?L('trial-tackle'):p==='fifty'?L('trial-fifty'):L('trial-sign'),p==='cones'&&Math.abs(s.pt-1.1-s.cone*1.05)<.3)
    case 'platform-run':return cue(p==='rival'?L('bus-rival'):p==='cab'?L('bus-cab'):base)
    case 'crate-shift':return p==='pay'?cue(''):cue(L('crate-stack'),false,undefined,[L('crate-glass'),L('crate-cans')])
    case 'touchline-mic':return cue(p==='board'?L('mic-board',{n:String(s.amit)}):p==='pull'?L('mic-pull'):base)
    case 'dads-pace':{const f=offset(s.pt,s.period);return p==='call'?cue(s.out?L('pace-call'):L('pace-phone')):cue(f*s.period<.2?L('pace-now'):L('pace-follow'),f*s.period<.2,1-f*2,[L('pace-step')])}
    case 'cuff-roll':return cue(L('cuff',{n:String((s.rolls[0]??0)+(s.rolls[1]??0))}))
    case 'keepsake-give':return cue(s.hold>0?L('give-hold'):base,s.hold>0,s.hold/.9)
    case 'encore-beat':{const n=s.notes.find(a=>a.hit===null);if(!n)return cue(L('note-last'));const end=n.at+n.len;return s.held!==null?cue(t>=end-.14?L('note-release'):L('note-keep'),t>=end-.14,(t-n.at)/n.len):cue(Math.abs(t-n.at)<.2?L('note-press'):L('note-wait'),Math.abs(t-n.at)<.2,1-(n.at-t)/.8)}
    case 'raid-slip':{const danger=inBeam(state as Raid);return cue(danger?L('raid-release'):L('raid-hold'),!danger,s.pos)}
    case 'drum-tempo':{const f=offset(s.tr.t,60/s.tr.bpm);return cue(s.tr.free?L('drum-listen'):L(f<.22?'drum-tap':'drum-switch',{row:L(['drum-left','drum-middle','drum-right'][s.tr.target]!)}),f<.22,1-2*f)}
    case 'crest-kit':return cue(p==='radio'?L('crest-radio'):p==='rack'?L('crest-rack'):selected?L('crest-place'):base)
    case 'leaflet-ledger':return cue(p==='empty'?'':base)
    case 'combo-two':{const time=(s.at as unknown as number[])[s.k]??0,hot=Math.abs(time-t)<=COMBO.win;return cue(L(hot?'combo-now':'combo-ready',{move:L(['combo-pass','combo-return','combo-shoot'][s.k]??'combo-finish')}),hot,1-(time-t)/1.6,['←','↑','→'])}
    case 'shirt-memory':{const r=state as unknown as Rail;return r.t<RAIL.lookS?cue(L('rail-look'),true,1-r.t/RAIL.lookS):cue(r.open.length===1?L('rail-twin'):L('rail-turn'),false)}
    case 'bus-fare':{const b=state as unknown as Fare,left=doorsLeft(b);return cue(L('fare',{paid:String(paidOf(b)),fare:String(b.fare),s:String(Math.ceil(left))}),left<=FARE.goodS,paidOf(b)/b.fare)}
    default:return cue(selected?L('belongs'):base)
  }
}
