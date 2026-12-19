import type {ActId} from '../story/script/types'
import type {ActState} from './acts'
import type {Act3dState} from '../acts3d/types'
import type {ChantS} from '../acts3d/chant'
import {landings,windowOf} from '../acts3d/chant'
import {radioSignal, type Radio} from './acts'
import {powerBand, kickCharge, type KickS} from '../acts3d/kick'
import {callOff, ROPE, type RopeS} from '../acts3d/rope'
import {inBeam, type Raid, COMBO} from './arcs'
import {goalsOf, STREET, type Street} from './scenes/street-football'
import {RAIL, type Rail} from './scenes/shirt-memory'
import {doorsLeft, FARE, paidOf, type Fare} from './scenes/bus-fare'

export const guide = {
  'radio-dial': ["Tune","Slide the dial. Hold the aerial when the signal rises.","Drag slowly across the frequency strip. Fine-tune with − and +. Raise the aerial until the crowd sounds clear and keep it steady."],
  'first-touch': ["Shoot","Swipe up into space beside the keeper.","Flick up to shoot, or tap to aim and hold the power button. Release inside the bright band. A curved swipe bends the ball."],
  'drawer-pull': ["Pull","Swipe down as the handle lights up.","Watch the pulse. Pull down on it several times in rhythm. A rushed pull jams the drawer."],
  'coin-count': ["Collect","Tap real coins to put them on the sill.","Add the coins to cover the price. Leave metal washers behind. You can also drag each coin down."],
  'packet-open': ["Peel","Slide slowly across the seam.","Move sideways without tearing the foil. Tap a sticker to reveal it. Drag duplicates left and new stickers right."],
  'terrace-echo': ["Echo","Listen first. Tap back the same rhythm.","Watch the marks approach the ring. When it’s your turn, tap once for each arrival. The next round gets faster."],
  'last-bus': ["Run","Tap for speed. Swipe sideways to dodge.","Tap repeatedly to build speed. Swipe left or right to switch lanes. Swipe up to jump over obstacles before the bus leaves."],
  'spot-the-shirt': ["Inspect","Slide the lens over the shirts, then tap the real one.","Compare the details before the shuffle. Follow the genuine shirt and tap it once the shirts settle."],
  'shirt-rescue': ["Balance","Hold to walk. Slide under the lean.","Keep your finger down to move. Make small corrections left or right to keep the crates upright. Let go to stop."],
  'banner-crew': ["Pull","Pull down as the ring closes.","Match the crew’s beat. A short downward swipe or a timed tap on Pull raises the banner. Mistimed pulls make it slip."],
  'penalty-wall': ["Shoot","Flick up at the lit square.","Swipe up toward the square or tap it to aim. Hold the power button and let go when the marker is inside the band."],
  'find-my-people': ["Find","Pan across the crowd. Tap the matching scarf.","Move the crowd sideways and look for the supporter in your colours. Tap the person, or call out for a clue."],
  'pocket-check': ["Pack","Tap keys, two tickets, your card and the token.","Tap an object to pack it. Tap inside the pocket to unpack. Take the essentials before filling the last space."],
  'three-yeses': ["Match","Tap a job, then someone free that night.","Compare the night on each job with the free nights below. Give each job to a different person. Dragging works too."],
  'kit-detective': ["Sort","Tap an item, then tap its matching pile.","Check the details on the objects. Pick an item and tap a destination. You can also drag it there."],
  'sticker-triangle': ["Trade","Swipe a card to inspect it before you trade.","Check the backs. Move right to accept or left to return. On the final sticker, adjust its angle and position before releasing."],
  'tile-flick': ["Flick","Tap the lit tile. Hold for power, then release.","Tap the chalk target to set your line. Hold for power and release in the bright band. Or flick straight up to roll the ball."],
  'lost-scarf': ["Tie","Circle the knot, then pull down.","Trace a full circle around the middle without lifting your finger. Pull down to tighten, then help the kid with the next knot."],
  'programme-hunt': ["Search","Move the lens slowly. Hold it over the seam.","Look for the flaw. Rest the lens over it, choose the matching kit, then inspect the knot."],
  'phone-call': ["Dial","Tap the digits on the wheel in the order shown.","Follow the paper strip. Tap the numbered holes, or turn the dial clockwise to the stop. A wrong digit resets the number."],
  'four-journeys': ["Sprint","Tap to sprint. Swipe up to hop.","Change lanes by swiping sideways. Jump with an upward swipe. Keep tapping to reach the bus before departure."],
  'late-shift': ["Sort","Tap the tray with the same mark as the order.","Read the symbol at the top. Tap its tray or drag the slip there. Clear new orders as they arrive."],
  'one-exposure': ["Frame","Slide up to widen the frame. Tap the shutter once.","Move sideways to centre everyone. Drag up to zoom out. Wait for open eyes before taking the only photograph."],
  'who-was-there': ["Recall","Remember the marks. Tap a card, then its place.","Look carefully before the symbols disappear. Match the cards below to their original locations."],
  'ticket-desk': ["Sort","Swipe left for written, right for spoken.","Read each card. Written proof belongs on the left. A spoken promise belongs on the right. You can tap the two buttons instead."],
  'tifo-mosaic': ["Flip","Tap the big tiles to copy the small pattern.","Each tap flips one tile. Match all sixteen to the sample. Watch for gusts that change a tile you already fixed."],
  'fanzine-deadline': ["Edit","Swipe out spare lines. Keep the source.","Swipe across a line to remove it, or tap once to select and again to cut. Keep the source intact as new lines arrive."],
  'four-sightlines': ["Swap","Tap two fans to swap them. Put kids in front.","Arrange each column from shortest in front to tallest behind. Watch for late arrivals who block someone’s view."],
  'print-room': ["Print","Pull the bar straight down at a steady speed.","Start near the top and drag down without rushing or drifting sideways. Make another pass over pale patches."],
  'chalk-goal': ["Rebuild","Remember the positions. Put each piece back.","Memorise the play. Once the pieces move below the pitch, tap one and tap its old position or drag it back."],
  'cup-table': ["Rebuild","Remember the cups. Put each one back.","Use two taps or drag a cup to its original position. Watch for a nudge. Tap when the glasses line up or swipe down to walk away."],
  'dust-trials': ["Train","Swipe with each cone as it lights up.","Cut in the indicated direction on the beat. Tackle a loose ball, time the challenge and trace the signature."],
  'platform-run': ["Navigate","Steer through gaps toward the bus door.","Drag toward an opening. Keep moving to the door. If the bus goes, swipe up for the other bus or wait for a taxi."],
  'concourse-walk': ["Guide","Drag toward the steps. Stay close to Dad.","Steer through gaps in the crowd. Let Dad catch up if you get separated. Reach the terrace together."],
  'crate-shift': ["Stack","On the beat, tap left for glass or right for cans.","Move glass left and cans right. Wait for the beat before placing a crate. Then split the pay between the three piles."],
  'touchline-mic': ["Report","Keep the microphone inside the target.","Hold the mic steady, tap when the correct shirt number appears, then pull down to get the microphone back."],
  'dads-pace': ["Walk","Tap each time Dad’s foot lands.","Follow his pace, one tap per footfall. After the walk, swipe up to take out the phone, then tap to call."],
  'cuff-roll': ["Roll","Swipe up a short distance on one sleeve.","Roll each cuff three times. Start on the fabric and keep your strokes short and even on both sides."],
  'keepsake-give': ["Give","Drag one keepsake to the hands and hold.","Choose carefully. Keep holding the item inside the hands until the ring fills. The gift stays with them."],
  'encore-beat': ["Play","Press as the note hits the line. Hold to its end.","Each note has a different length. Start as it meets the line, keep pressing and lift your finger at its tail."],
  'raid-slip': ["Move","Hold in the dark. Release before the light returns.","Watch the beam. Hold only while the way is clear. Swipe down to back out."],
  'drum-tempo': ["Lead","Tap with the drum. Swipe to change sections.","Watch which row is losing the beat. Swipe toward it and tap in time. Hold the whole stand together for four beats."],
  'guarantee-sign': ["Trace","Trace along the line or swipe down to decline.","Move steadily across the signature line. Keep the pen close to the guide. A downward swipe puts it away."],
  'crest-kit': ["Design","Tap a crest, then tap the shirt.","Choose a sketch and place it on the shirt. Tap to silence the radio. Pick sixteen shirts from the rack."],
  'lost-child': ["Compare","Find the place named in both sightings.","Compare the two witness cards below. Only one location is on both. Tap that place once to go there."],
  'leaflet-ledger': ["Hand out","Tap the people who slow down.","Hand out leaflets, then swipe answered objections left and open ones right. Tap to confirm tomorrow."],
  'combo-two': ["Combine","Swipe left, up, then right as each move lights.","Wait for each cue. Swipe left to pass, up for the return, then right to shoot. There is only one chance per move."],
  'exhibition': ["Curate","Tap an item, then an empty display case.","Place each object in an empty case. Drag or use two taps. Once an item is on display, its position is final."],
  'street-football': ["Shoot","Swipe up from the ball, away from the keeper.","The swipe's direction is where the ball goes. It takes a beat to arrive and the keeper keeps moving, so aim where he is going. Too soft rolls to him; the bins are the posts."],
  'shirt-memory': ["Match","Look at the rail, then turn two at a time.","Every shirt has one twin: same cut, same colour. A pair stays up, a wrong pair folds back. Tap to turn a shirt."],
  'bus-fare': ["Pay","Drag coins into the tray. Exact fare only.","The driver gives no change: a coin that takes you over the fare comes back, and so does the washer. Pay before the doors close."],
} as const satisfies Record<ActId, readonly [string,string,string]>

export type Cue = {line:string; locked?:boolean; hot?:boolean; value?:number; actions?:readonly string[]}
type PhaseData = {phase?:string; pt:number; at:number; open:boolean; level:number; t:number; dialed:number[]; number:number[]; held:number|null; ang:number; tr:{target:number;t:number;bpm:number;free:number}; pattern:number[]; period:number; out:boolean; notes:{at:number;len:number;hit:string|null}[]; amit:number; cone:number; sides:string[]; k:number; seen:number; picked:boolean[]; items:{in:boolean}[]; lines:boolean[]; fit:number; pos:number; hold:number; signal:number; v:string; rolls:number[]; plan:boolean[]; now:boolean[]; people:number[]; cx:number; w:number; station:number; dial:number; tilt:number; seam:number; cards:unknown[]}
const pct=(n:number)=>Math.round(n*100)
const offset=(t:number,period:number)=>Math.abs(t/period-Math.round(t/period))
export function liveCue(id:ActId,state:ActState|Act3dState,selected=false):Cue{
  const s=state as unknown as PhaseData
  const p=s.phase,t=s.t
  const cue=(line:string,hot=false,value?:number,actions?:string[]):Cue=>({line,hot,value,actions})
  const base=guide[id][1]
  switch(id){
    case 'radio-dial':{
      const r=state as Radio, close=radioSignal({...r,aerial:1})
      if(r.signal>=.78)return cue('Clear signal · keep holding',true,r.held/1.6)
      return cue(close>.82?'Hold Aerial now':close>.34?'Very close · fine-tune with − or +':r.dial<r.station?'Slide the dial to the right →':'← Slide the dial to the left',close>.82,close)
    }
    case 'first-touch':case 'tile-flick':case 'penalty-wall':{
      const k=state as KickS
      const power=k.charge!=null?kickCharge(k):k.swipe?k.power:null
      if(!k.ball.rest)return cue('Watch the ball')
      if(power!==null){const [lo,hi]=powerBand(k),good=power>=lo&&power<=hi;return cue(good?'Release now!':power<lo?'Build power…':'Too hard · wait for the band',good,power)}
      if(k.pickedAim)return cue('Hold Power · release in the band',false,0)
      return cue(k.variant==='pass'?'Flick ahead of the runner':k.variant==='goal'?'Aim beside the keeper':'Tap a target or flick up at it',false,0)
    }
    case 'drawer-pull':{const f=offset(t,.9),hit=f<=.22-.03*s.level;return cue(hit?'Pull down now ↓':'Wait for the pulse',hit,1-f*2,['Pull ↓'])}
    case 'packet-open':return s.open?cue('Tap to reveal · ← double / new →'):cue('Slowly slide along the seam →',false,s.seam)
    case 'terrace-echo':{
      const c=state as ChantS,beats=landings(c),nearest=Math.min(...beats.map(n=>Math.abs(n-c.phaseT))),hit=nearest<=windowOf(c)
      return {...cue(p==='call'?'Listen · watch the rhythm':p==='rest'?'Get ready for the next call':hit?'Clap now!':'Your turn · follow the ring',p==='answer'&&hit,p==='rest'?0:Math.max(0,1-nearest/.32),['Clap']),locked:p!=='answer'}}
    case 'last-bus':case 'four-journeys':return cue('Tap to sprint · dodge or jump',false,undefined,['←','Run','Jump','→'])
    case 'shirt-rescue':return cue(Math.abs(s.tilt)<.12?'Hold to walk · keep it level':s.tilt>0?'Slide right under the crates':'Slide left under the crates',Math.abs(s.tilt)<.12,1-Math.abs(s.tilt)/.62)
    case 'banner-crew':{const f=callOff(state as RopeS);return cue(f<ROPE.window?'Pull now ↓':'Follow the ring',f<ROPE.window,1-f*2,['Pull ↓'])}
    case 'coin-count':{
      const money=state as {coins:{v:number;onSill:boolean}[];price:number}
      const paid=money.coins.reduce((sum,c)=>sum+(c.onSill?c.v:0),0)
      return cue('Tap real coins · '+paid+' / '+money.price+' on the sill',paid>=money.price,paid/money.price)
    }
    case 'pocket-check':return cue('Keys · 2 tickets · card · token',false,s.items.filter(x=>x.in).length/5)
    case 'kit-detective':return cue(selected?'Tap the destination pile':s.v==='shirts'?'Inspect the shirts · pick one':s.v==='wages'?'Pick a payment, then a pile':base)
    case 'sticker-triangle':return cue(p==='paste'?'Straighten the sticker, then release':'Check the back · ← return / take →')
    case 'lost-scarf':return cue(Math.abs(s.ang)>5.34?'Pull down to tie it ↓':p==='kid'?'Loop the kid’s scarf':'Draw a circle around the knot',Math.abs(s.ang)>5.34,Math.abs(s.ang)/5.34)
    case 'programme-hunt':return cue(p==='pick'?'Tap the matching shirt':p==='knot'?'Hold the lens over the knot':base)
    case 'phone-call':return cue('Dial   '+s.number.map((v,i)=>i<s.dialed.length?'✓':String(v)).join('  ·  '),false,undefined,['1','2','3','4','5','6','7','8','9','0'])
    case 'late-shift':return cue('Choose the matching tray',false,undefined,['Left','Centre','Right'])
    case 'one-exposure':{const n=s.people.filter(x=>Math.abs(x-s.cx)<=s.w/2).length;return cue(n===s.people.length?'Check their eyes before shooting':n+' in frame · slide up to widen',n===s.people.length,n/s.people.length,['Wider','Shoot'])}
    case 'who-was-there':return cue(selected?'Tap the place you remember':t<5-((s as unknown as {lv:number}).lv??0)?'Remember the symbols':'Match a card to its old place')
    case 'ticket-desk':return cue('Sort the evidence',false,undefined,['← Written','Spoken →'])
    case 'tifo-mosaic':{const n=s.now.filter((b,i)=>s.plan[i]!==b).length;return cue('Copy the plan · '+n+' left',n===1,1-n/16)}
    case 'fanzine-deadline':return cue(selected?'Tap the same line again to cut':'Cut '+Math.max(0,s.lines.filter(Boolean).length-s.fit)+' · keep the source')
    case 'four-sightlines':return cue(selected?'Tap another fan to swap':'Swap fans · shortest in front')
    case 'chalk-goal':case 'cup-table':return cue(p==='look'?'Remember these positions':p==='toast'?'Tap to clink or swipe down to go':selected?'Tap the remembered spot':'Pick a piece to put it back')
    case 'dust-trials':return cue(p==='cones'?(s.sides[s.cone]==='L'?'Cut left ←':'Cut right →'):p==='tackle'?'Tap when the ball is loose':p==='fifty'?'Tap as the ball crosses the band':'Trace the signature line',p==='cones'&&Math.abs(s.pt-1.1-s.cone*1.05)<.3)
    case 'platform-run':return cue(p==='rival'?'Swipe up for the bus or wait':p==='cab'?'Seat fans and pay the driver':base)
    case 'crate-shift':return p==='split'?cue(selected?'Choose a pay pile':'Split the wages across three piles'):cue('Stack gently before the next beat',false,undefined,['← Glass','Cans →'])
    case 'touchline-mic':return cue(p==='board'?'Tap when you see '+s.amit:p==='pull'?'Swipe down to take it back':base)
    case 'dads-pace':{const f=offset(s.pt,s.period);return p==='call'?cue(s.out?'Tap the phone to call':'Swipe up to get the phone'):cue(f*s.period<.2?'Step now':'Follow Dad’s footsteps',f*s.period<.2,1-f*2,['Step'])}
    case 'cuff-roll':return cue('Short swipes up · '+s.rolls.join(' / ')+' rolls')
    case 'keepsake-give':return cue(s.hold>0?'Hold still to give it away':base,s.hold>0,s.hold/.9)
    case 'encore-beat':{const n=s.notes.find(a=>a.hit===null);if(!n)return cue('Last note');const end=n.at+n.len;return s.held!==null?cue(t>=end-.14?'Release now':'Keep holding…',t>=end-.14,(t-n.at)/n.len):cue(Math.abs(t-n.at)<.2?'Press now':'Wait for the line',Math.abs(t-n.at)<.2,1-(n.at-t)/.8)}
    case 'raid-slip':{const danger=inBeam(state as Raid);return cue(danger?'Release · wait for darkness':'Hold to move · avoid the beam',!danger,s.pos)}
    case 'drum-tempo':{const f=offset(s.tr.t,60/s.tr.bpm);return cue(s.tr.free?'Listen to the crowd':(['Left','Middle','Right'][s.tr.target]+' · '+(f<.22?'tap now':'swipe to switch')),f<.22,1-2*f)}
    case 'crest-kit':return cue(p==='radio'?'Tap to silence the radio':p==='rack'?'Pick 16 shirts':selected?'Tap the shirt to place the crest':base)
    case 'leaflet-ledger':return p==='log'?cue('Sort each objection',false,undefined,['← Answered','Open →']):cue(p==='confirm'?'Tap to confirm tomorrow':base)
    case 'combo-two':{const time=(s.at as unknown as number[])[s.k]??0,hot=Math.abs(time-t)<=COMBO.win;return cue((hot?'Now · ':'Ready · ')+(['pass left ←','return ↑','shoot right →'][s.k]??'finish'),hot,1-(time-t)/1.6,['←','↑','→'])}
    case 'street-football':{const f=state as unknown as Street;if(f.ball)return cue('Watch the ball');const n=f.shots.length;return cue(n>=STREET.balls-1?'Next goal wins · '+goalsOf(f)+' in':'Ball '+(n+1)+' of '+STREET.balls+' · aim where he is going',n>=STREET.balls-1,goalsOf(f)/STREET.need)}
    case 'shirt-memory':{const r=state as unknown as Rail;return r.t<RAIL.lookS?cue('Remember the rail…',true,1-r.t/RAIL.lookS):cue(r.open.length===1?'Now find its twin':'Turn a shirt',false)}
    case 'bus-fare':{const b=state as unknown as Fare,left=doorsLeft(b);return cue('Paid '+paidOf(b)+' of '+b.fare+' · doors in '+Math.ceil(left)+' s',left<=FARE.goodS,paidOf(b)/b.fare)}
    default:return cue(selected?'Tap where it belongs':base)
  }
}

