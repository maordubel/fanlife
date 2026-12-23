import type {ClubData,ClubPlayer} from './contract'
import {norm} from '@/lib/fixtures/names'
import {englishName,isMan} from '@/lib/clubs/rumble-xi/names'
import {overrideOf} from '@/lib/players/effective'
import {derivedRating,workbookRating,type RatingBasis} from './ratings'
import {withFeatured} from './rumble-economy'
import {priceFor} from './rumble-xi/prices'
import {extraPositions} from './rumble-xi/positions'
import {mergesFor} from './rumble-xi/merges'
/**
 * Royal Rumble for any club (gate 9). Five slots (GK · DF · MF · MF · FW), three cards each, a budget of 15.
 * STRENGTH is read only from what the club's own approved archive documents:
 *   · career span (fromYear–toYear) — longevity at the club,
 *   · goals credited to him in the club's approved matches (outfield players only).
 * Absence of data is NOT weakness: a missing span or no recorded goals ranks neutral (0.4), never 0
 * (the Worker's V3 principle). Ratings are percentile ranks inside the player's own position, spread
 * 9–99, so a goalkeeper is never measured on goals. Price (1–5) is the draft economy and follows rating.
 */
// the formats and their constants live in a dependency-free module so the client can read them without the price table (performance audit, 11.10.2026)
export {FIVE,ELEVEN,SLOTS,BUDGET,OFFERS,type Pos,type Format} from './rumble-format'
import {FIVE,type Pos,type Format} from './rumble-format'
/** a goal's worth of rating: ratings sit in a narrow band (about 60–95), so the gap is stretched before it becomes goals */
export const POWER_SCALE=3.5
/** five-a-side goals (18.11.2026): a side's base rate, how far the edge moves it, and the furthest it can */
export const RUMBLE_BASE=1.3,RUMBLE_SPREAD=65,RUMBLE_EDGE_CAP=60
const poissonDraw=(l:number,r:()=>number)=>{const L=Math.exp(-l);let k=0,p=1;do{k++;p*=r()}while(p>L&&k<9);return Math.min(7,k-1)}
export type RumbleCard={id:string;name:string;position:Pos;/** a man whose position no source states: only ever signed by a scout, into any outfield slot */free?:boolean;/** other position families he has played (a man who played in several): he fits a slot of any of them */alt?:Pos[];/** classic: 1–5 whole; XI: €0.5M steps from 1 to 5 */price:number;fromYear:number|null;toYear:number|null}
export type Rated=RumbleCard&{rating:number;/** how well known he is, 40–99 (hidden, like the rating): the Legends stars read the two together */reputation?:number;basis?:RatingBasis}
const mulberry=(seed:number)=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}
const shuffle=<T,>(a:T[],r:()=>number)=>{const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[x[i],x[j]]=[x[j]!,x[i]!]}return x}
const pct=(v:number|null,all:(number|null)[])=>{if(v===null)return 0.4;const known=all.filter((x):x is number=>x!==null);if(known.length<2)return 0.5;return known.filter(x=>x<v).length/(known.length-1)}
const first=(p:ClubPlayer):Pos|null=>p.positions[0]??null
/** goals per player (exact normalised name or alias; never fuzzy) from the club's approved matches */
export function goalsByPlayer(data:ClubData):Map<string,number>{
 const names=new Map<string,string|null>()
 for(const p of data.players||[])for(const n of [p.value.name,...p.value.aliases]){
  const key=norm(n),existing=names.get(key)
  names.set(key,existing===undefined||existing===p.value.id?p.value.id:null)
 }
 const out=new Map<string,number>()
 for(const m of data.matches||[]){const sc=(m.value as unknown as {scorers?:{name?:string}[]}).scorers
  for(const s of Array.isArray(sc)?sc:[]){const id=s.name?names.get(norm(s.name)):undefined;if(id)out.set(id,(out.get(id)||0)+1)}}
 return out
}
/**
 * The club's men with their HIDDEN ratings and no price yet (the price is the club's frozen list, `lib/clubs/rumble-xi/prices.ts`; the build
 * script that makes the list reads this). A man whose position no source names is `free`: he may be dealt into any OUTFIELD slot, rated
 * by the workbook or by his club's ordinary midfielder moved by his own record — never guessed into a position, never left out.
 * `extra` carries positions read from a named public source for men the archive and the workbook leave unplaced.
 */
export function rawPool(data:ClubData,opts:{extra?:Readonly<Record<string,Pos>>;/** read the archive alone, ignoring the owner's published overrides (the Player Control Center's "base" view) */base?:boolean}={}):Rated[]{
 const goals=goalsByPlayer(data),club=data.identity?.id??''
 const ov=(id:string)=>opts.base?undefined:overrideOf(club,id)
 // an explicit owner position list (even an empty one = unknown) beats every fallback; otherwise archive → workbook → named public source
 const posOf=(p:ClubPlayer):Pos|null=>ov(p.id)?.positions?(ov(p.id)!.positions![0]??null):first(p)??workbookRating(club,[p.name,...p.aliases])?.pos??opts.extra?.[p.id]??null
 // a man the archive holds only from a club's all-players table is not a card (no reviewed position or price yet)
 const all=(data.players||[]).map(f=>f.value).filter(p=>isMan(p.name)&&!p.archiveOnly),byId=new Map(all.map(p=>[p.id,p]))
 // one man, one card: a record that is the same man as another (rumble-merges.json) is folded into the one kept — his names, years and goals travel along
 const dropped=new Set<string>(),everyone:ClubPlayer[]=[]
 for(const m of mergesFor(club)){const d=byId.get(m.drop),k=byId.get(m.keep);if(d&&k&&!dropped.has(k.id))dropped.add(d.id)}
 for(const p of all){if(dropped.has(p.id))continue
  const mine=mergesFor(club).filter(m=>m.keep===p.id).map(m=>byId.get(m.drop)).filter((x):x is ClubPlayer=>!!x)
  if(!mine.length){everyone.push(p);continue}
  const names=[p.name,...mine.map(x=>x.name)].sort((a,b)=>a.length-b.length)
  for(const d of mine)goals.set(p.id,(goals.get(p.id)||0)+(goals.get(d.id)||0))
  const allRecords=[p,...mine],yearsFrom=allRecords.map(x=>x.fromYear).filter((x):x is number=>x!==null),yearsTo=allRecords.map(x=>x.toYear).filter((x):x is number=>x!==null)
  everyone.push({...p,name:names[0]!,aliases:[...new Set([p.name,...mine.map(x=>x.name),...p.aliases,...mine.flatMap(x=>x.aliases)])],positions:[...new Set(allRecords.flatMap(x=>x.positions))],fromYear:yearsFrom.length?Math.min(...yearsFrom):null,toYear:yearsTo.length?Math.max(...yearsTo):null,career:p.career??mine.find(x=>x.career)?.career})}
 const span=(p:ClubPlayer)=>p.fromYear!==null&&p.toYear!==null?p.toYear-p.fromYear+1:null
 const by=new Map<Pos|'free',ClubPlayer[]>()
 for(const p of everyone){const k=posOf(p)??'free';by.set(k,[...(by.get(k)||[]),p])}
 /** reputation: how far his name carries inside his own club — years and league caps, and scoring (a keeper on tenure alone), each against everyone at the club */
 const sp=everyone.map(span),ca=everyone.map(p=>p.career?.apps??null),cgl=everyone.map(p=>p.career?.goals??null),gl=everyone.map(p=>goals.has(p.id)?goals.get(p.id)!:null)
 const fame=new Map(everyone.map((p,i)=>{const ten=Math.max(pct(sp[i]!,sp),ca[i]!==null?pct(ca[i]!,ca):0),sc=Math.max(gl[i]!==null?pct(gl[i]!,gl):0.4,cgl[i]!==null?pct(cgl[i]!,cgl):0);return [p.id,Math.round(45+50*(posOf(p)==='GK'?ten:0.6*ten+0.4*sc))] as const}))
 const out:Rated[]=[]
 for(const [pos,ps] of by){
  const spans=ps.map(span),gs=ps.map(p=>goals.has(p.id)?goals.get(p.id)!:null)
  // a man's weight at the club: his years, or the league caps a named source states (whichever places him higher); his scoring: goals from the club's approved
  // matches, or the career goals a named source states — each measured against his own kind, so the two scales are never mixed
  const caps=ps.map(p=>p.career?.apps??null),cg=ps.map(p=>p.career?.goals??null)
  const tenure=(i:number)=>Math.max(pct(spans[i]!,spans),caps[i]!==null?pct(caps[i]!,caps):0)
  const scoring=(i:number)=>Math.max(gs[i]!==null?pct(gs[i]!,gs):0.4,cg[i]!==null?pct(cg[i]!,cg):0)
  const scores=ps.map((p,i)=>pos==='GK'?tenure(i):0.5*tenure(i)+0.5*scoring(i))
  const given=ps.map(p=>workbookRating(club,[p.name,...p.aliases]))
  const base:Pos=pos==='free'?'MF':pos
  ps.forEach((p,i)=>{
   const rating=given[i]?.score??derivedRating(club,base,scores[i]!)
   const alts=[...new Set([...(ov(p.id)?.positions??p.positions)])].filter(x=>x!==base&&pos!=='free') as Pos[]
   const given2=ov(p.id)?.rating
   out.push({id:p.id,name:ov(p.id)?.name??englishName(club,p.id,p.name),position:base,price:1,rating:given2??rating,reputation:ov(p.id)?.reputation??fame.get(p.id)!,basis:given2!==undefined?'individual':given[i]?.basis??'derived',fromYear:p.fromYear,toYear:p.toYear,...(alts.length?{alt:alts}:{}),...(pos==='free'?{free:true}:{})})})
 }
 return out.sort((a,b)=>a.id.localeCompare(b.id))
}
/** the pool a game deals from: every man of the club, on the club's one frozen price list (the same price in five a side and in the eleven) */
export function ratedPool(data:ClubData,opts:{extra?:Readonly<Record<string,Pos>>;base?:boolean}={}):Rated[]{
 const club=data.identity?.id??'',extra=opts.extra??extraPositions(club)
 return rawPool(data,{extra,base:opts.base}).map(r=>({...r,price:(opts.base?undefined:overrideOf(club,r.id)?.price)??priceFor(club,r.id)}))
}
/** can this man fill a slot of this position? a free man (no recorded position) fits any outfield slot */
export const fits=(x:{position:Pos;free?:boolean;alt?:readonly Pos[]},pos:Pos)=>x.free?pos!=='GK':x.position===pos||!!x.alt?.includes(pos)
export const strip=(r:Rated):RumbleCard=>({id:r.id,name:r.name,position:r.position,price:r.price,fromYear:r.fromYear,toYear:r.toYear,...(r.alt?{alt:r.alt}:{}),...(r.free?{free:true}:{})})
/**
 * LIFE's café table (mini-games wave 1): the men a year could have known. Whoever has no sourced first year is left out,
 * because nobody can say he had arrived, and one who is still there has no last year yet (nor its shirt). `yearReady` is the point from which a whole table can be dealt from them.
 */
export const poolOfYear=(pool:Rated[],year?:number|null):Rated[]=>year==null?pool:pool.filter(p=>p.fromYear!==null&&p.fromYear<=year).map(p=>p.toYear!==null&&p.toYear>year?{...p,toYear:null}:p)
export const isRumbleYear=(y:unknown):y is number=>Number.isInteger(y)&&(y as number)>=1900&&(y as number)<=2100
export function yearReady(pool:Rated[]):boolean{const n=(p:Pos)=>pool.filter(x=>x.position===p).length;return n('GK')>=5&&n('DF')>=14&&n('MF')>=14&&n('FW')>=14}
export function rumbleFrom(pool:Rated[]):number|null{
 const years=[...new Set(pool.map(p=>p.fromYear).filter((y):y is number=>y!==null))].sort((a,b)=>a-b)
 let lo=0,hi=years.length
 while(lo<hi){const mid=(lo+hi)>>1;if(yearReady(poolOfYear(pool,years[mid]!)))hi=mid;else lo=mid+1}
 return years[lo]??null
}
const count=(f:Format,p:Pos)=>f.slots.filter(x=>x===p).length
/** how many of each position a club needs before the gate can deal (offers + an opponent who is not the same men): twice the slots, and a full pool at three times */
export function rumbleReadiness(pool:Rated[],format:Format=FIVE){
 const n=(p:Pos)=>pool.filter(x=>fits(x,p)).length,all=['GK','DF','MF','FW'] as Pos[]
 const need=Object.fromEntries(all.map(p=>[p,2*count(format,p)])) as Record<Pos,number>
 const short=all.filter(p=>count(format,p)>0&&n(p)<need[p])
 return {playable:short.length===0,full:all.every(p=>count(format,p)===0||n(p)>=3*count(format,p)),short:short.map(p=>`${need[p]-n(p)} more ${p}`)}
}
/**
 * The opponent is COMMITTED from the pool, the seed and the rules alone — never from what the player picks.
 * (Before 8.10.2026 the rival was built from "men the player did not take", so swapping one legal pick
 * silently changed the opponent's midfield. A fan could not trust a replay, and a link could not hand over the same match.)
 * It plays by the same budget: per slot the strongest of three seeded cards that still leaves the rest fillable.
 * The draft is then dealt from everyone the opponent did NOT field, so the two sides can never share a man.
 * `pool` is the club the rival is drawn from — your own club's pool for the classic round, another club's for a head-to-head.
 */
export function dealRival(pool:Rated[],seed:number,format:Format=FIVE):Rated[]|null{
 const r=mulberry(seed^0x9e3779b9),taken=new Set<string>(),rival:Rated[]=[],slots=format.slots
 let money=format.budget
 for(let i=0;i<slots.length;i++){
  const pos=slots[i]!,left=pool.filter(x=>fits(x,pos)&&!taken.has(x.id)),options=shuffle(left,r).slice(0,format.offers)
  if(!options.length)return null
  const floor=slots.slice(i+1).reduce((t,p,j,rest)=>{const free=pool.filter(x=>fits(x,p)&&!taken.has(x.id)).map(x=>x.price).sort((a,b)=>a-b);return t+(free[rest.slice(0,j).filter(q=>q===p).length]??1)},0)
  const affordable=options.filter(o=>o.price+floor<=money).sort((a,b)=>b.rating-a.rating||a.price-b.price)
  const best=affordable[0]??[...left].sort((a,b)=>a.price-b.price||b.rating-a.rating)[0]!
  taken.add(best.id);rival.push(best);money-=best.price
 }
 return rival
}
/** Who the player faces: the classic AI rival from his own pool, an AI rival from ANOTHER club's pool, or a human's locked side (a duel link). */
export type Opponent={kind:'self'}|{kind:'club';pool:Rated[]}|{kind:'locked';cards:Rated[];club?:string}
export const SELF:Opponent={kind:'self'}
export function rivalFor(pool:Rated[],seed:number,vs:Opponent=SELF,format:Format=FIVE):Rated[]|null{
 if(vs.kind==='locked')return vs.cards
 return dealRival(vs.kind==='club'?vs.pool:pool,seed,format)
}
/** The deal: per slot, up to `offers` cards of that position, never repeating a man across slots and never a man the opponent fields (only possible when both sides draw on one pool). Deterministic in the seed. */
export function dealDraft(pool:Rated[],seed:number,vs:Opponent=SELF,format:Format=FIVE):RumbleCard[][]{
 const r=mulberry(seed),used=new Set<string>(vs.kind==='self'?(dealRival(pool,seed,format)||[]).map(c=>c.id):vs.kind==='locked'?vs.cards.map(c=>c.id):[]),rivalIds=new Set(used)
 const board=format.slots.map(pos=>{
  const cards=shuffle(pool.filter(x=>fits(x,pos)&&!used.has(x.id)),r).slice(0,format.offers)
  cards.forEach(c=>used.add(c.id));return cards
 })
 // the rulebook: at least one €5M man in every board, and one who can really be bought inside the budget
 const free=pool.filter(x=>!board.flat().some(c=>c.id===x.id)&&!rivalIds.has(x.id))
 const featured=withFeatured(board,free,(c,i)=>fits(c,format.slots[i]!),mulberry(seed^0x5bd1e995),format.budget)
 return (featured??board).map(cards=>cards.map(strip))
}
export type RumbleResult={you:{cards:Rated[];power:number;cost:number};rival:{cards:Rated[];power:number;club?:string};verdict:'win'|'draw'|'loss';goals:[number,number]}
/** The five a player would field are checked against the board the seed deals, the budget and the slots — shared by `play` and the duel-link validator. */
export function checkFive(pool:Rated[],ids:string[],format:Format=FIVE):Rated[]|null{
 if(ids.length!==format.slots.length||new Set(ids).size!==ids.length)return null
 const chosen=ids.map(id=>pool.find(x=>x.id===id)).map((c,i)=>c&&fits(c,format.slots[i]!)?c:null)
 if(chosen.some(c=>!c))return null
 const cards=chosen as Rated[]
 return cards.reduce((s,c)=>s+c.price,0)<=format.budget?cards:null
}
/** Plays the dealt draft against the committed opponent. The score reads only hidden ratings, so it stays on the server. */
export function play(pool:Rated[],seed:number,picks:string[],vs:Opponent=SELF,format:Format=FIVE):RumbleResult|null{
 const draft=dealDraft(pool,seed,vs,format)
 if(picks.length!==format.slots.length||new Set(picks).size!==picks.length)return null
 const chosen:Rated[]=[]
 for(let i=0;i<format.slots.length;i++){const offered=draft[i]!.find(c=>c.id===picks[i]);const full=offered&&pool.find(x=>x.id===offered.id);if(!full)return null;chosen.push(full)}
 const cost=chosen.reduce((s,c)=>s+c.price,0)
 if(cost>format.budget)return null
 const rival=rivalFor(pool,seed,vs,format)
 if(!rival)return null
 return settle(chosen,rival,seed,cost,vs.kind==='locked'?vs.club:undefined)
}
/** Two fives, one match. Deterministic in the seed; a pure function of the hidden ratings, so a head-to-head can be replayed from the two fives alone. */
export function settle(youCards:Rated[],rivalCards:Rated[],seed:number,cost:number,rivalClub?:string):RumbleResult{
 const r=mulberry(seed^0x51ed270b)
 const you=youCards.reduce((s,c)=>s+c.rating,0),them=rivalCards.reduce((s,c)=>s+c.rating,0),edge=(you-them)*POWER_SCALE/Math.max(1,youCards.length/5)
 // 18.11.2026 (owner: "too many goals, not realistic; it must really depend on the squad"): measured on 3,080 rounds the old
 // rule gave 4 goals a match, never a 0–0, and the side with the higher hidden rating won every single time. Now each side's
 // goals are a Poisson draw around a football rate that the better five pushes up and the weaker pushes down: about 2.8 goals,
 // draws and upsets possible, the better five clearly favoured (≈75% at a big edge). Still a pure function of the seed.
 const e=Math.max(-RUMBLE_EDGE_CAP,Math.min(RUMBLE_EDGE_CAP,edge))
 const goals:[number,number]=[poissonDraw(RUMBLE_BASE*Math.exp(e/RUMBLE_SPREAD),r),poissonDraw(RUMBLE_BASE*Math.exp(-e/RUMBLE_SPREAD),r)]
 return {you:{cards:youCards,power:you,cost},rival:{cards:rivalCards,power:them,...(rivalClub?{club:rivalClub}:{})},verdict:goals[0]>goals[1]?'win':goals[0]<goals[1]?'loss':'draw',goals}
}
