import {MANAGER_FROM} from './managerTable'
import {slipOf, type SlipQuestion} from './slip'
import type {HoodThings, KitThing} from './things'
import type {ReplayAction} from '@/lib/game/replay/vocab'
import {isZone} from '@/lib/game/goal-zones'

export type Clip = {id:string; day:string; vs:string; minute:string}
export type Touch = {actor:string; action:ReplayAction; zone:string; rival:boolean}
export type Move = {steps:Touch[]; credit:string}
export type Finish = 'shot'|'header'
export type Sheet = {day:string; name:string; q:SlipQuestion}
export type Role='GK'|'DF'|'MF'|'FW'
export type Man={id:string;name:string;from:number;roles:Role[];mystery:boolean}
export type Ballot={id:string;prompt:string}
/** the nights the club played abroad, for the café's board of the roads (lib/clubs/life/roads.ts) */
export type Road = {id: string; y: number; vs: string; city: string; lat: number; lng: number; /** both names as a Hebrew reader knows them, when the record has them */ h?: readonly [vs: string, city: string]}
export type RoadBook = {from: {lat: number; lng: number}; list: Road[]}
export type Shelf = {roads?:RoadBook|null;men:Man[];polls:Ballot[];legends:boolean;/** Legends Manager is open (managerTable.ts) */manager?:boolean;rumble:boolean;/** the first year the café's table can be dealt from men who had arrived */rumbleFrom?:number|null;shirts:boolean;lineups:Sheet[]; club:string; version:string; clips:Clip[]; kits:boolean; quiz:boolean}
export type Round = {kind:'legends';men:Man[]}|{kind:'manager'}|{kind:'cow';men:Man[];target:Man}|{kind:'vote';men:Man[];poll:Ballot}|{kind:'shirt';shirt:KitThing;q:SlipQuestion}|{kind:'rumble'}|{kind:'xi'; sheet:Sheet}|{kind:'goal'; clip:Clip}|{kind:'pairs'; shirts:KitThing[]}|{kind:'quiz'; q:SlipQuestion}
/** the café's table is his from the year a whole one can be dealt without a man from the future */
export const tableOpen=(shelf:Pick<Shelf,'rumble'|'rumbleFrom'>|null|undefined,year:number|null):boolean=>!!shelf?.rumble&&(year==null||shelf.rumbleFrom===undefined||(shelf.rumbleFrom!==null&&year>=shelf.rumbleFrom))
export const validPick=(zone:unknown,finish:unknown)=>typeof zone==='string'&&isZone(zone)&&(finish==='shot'||finish==='header')
export function dayOK(day:string|null):day is string {
  return !!day && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day
}
export function hash(key:string){
  let h=2166136261
  for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)
  return h>>>0
}
export const shape:Role[]=['GK','DF','DF','DF','DF','MF','MF','MF','MF','FW','FW']
/** Keep the user's picks fixed. Backtrack through versatile players so a thin squad can still field eleven. */
export function fillTeam(men:Man[],picks:(Man|undefined)[]=[]):Man[]|null{
  const fixed=new Set(picks.filter(Boolean).map(p=>p!.id))
  const placed=new Map<string,number>(),team:Man[]=[]
  function assign(i:number,seen:Set<string>):boolean{
    for(const man of men){
      if(fixed.has(man.id)||seen.has(man.id)||!man.roles.includes(shape[i]!))continue
      seen.add(man.id)
      const other=placed.get(man.id)
      if(other!=null&&!assign(other,seen))continue
      placed.set(man.id,i);team[i]=man;return true
    }
    return false
  }
  for(const [i,role] of shape.entries()){
    const pick=picks[i]
    if(pick){
      if(!pick.roles.includes(role)||team.some(p=>p.id===pick.id))return null
      team[i]=pick
    }else if(!assign(i,new Set()))return null
  }
  return team
}
type Kind=Round['kind']
/** Only on the way out. Leave bereavement, family choices, films and the last walk uninterrupted. */
const chapters:Record<Exclude<Kind,'manager'>,string>={
  goal:'local-oly local-pao open-wall f05-after f25-ordinary f28-their-first monday-colours the-wall m02-left-foot m07-chalk m08-dust-pitch bio-yard cup-the-final player-live pitch-with-them train-debut',
  pairs:'local-stp f06-envelope f08-table missing-square the-box m04-last-square kit-albums kit-bag hall-small-to-sew',
  shirt:'f02-colour f03-window f19-shelf the-window m18-loupe kit-practice-shirt kit-wear-it sponsor-patch intl-scarf home-red-wall',
  quiz:'local-hta local-cel local-par first-noise open-radio f01-drawer f10-way know-in-time first-away m01-frequency m03-rafis-bank m16-twenty-seconds street-kiosk-quiz cup-static hall-on-air press-shorter',
  xi:'f04-round f16-bigger f24-elsewhere f27-favour m13-one-chair the-coach train-two-names train-last-sub player-no-bench agent-rank intl-names away-abroad their-saturday',
  cow:'local-zri local-hpt f07-holder f12-face f20-picture dads-hero m19-ghost-hall street-the-name the-armchair dads-stories player-recording',
  vote:'local-aek local-uni f09-place f15-trusted f18-diary f26-one-evening f30-tickets the-vote the-calendar the-bucket the-new-gate bus-one-vote display-whose-idea civic-leaflet',
  rumble:'f13-wage bio-kiosk m15-espresso street-shutters the-shop',
  legends:'f29-open-page f31-chosen handed-on who-holds-the-tickets'
}
export const chapterKind=(id:string)=>(Object.keys(chapters) as (keyof typeof chapters)[]).find(k=>chapters[k].split(' ').includes(id))
export function rounds(things:HoodThings|undefined,club:string,year:number|null,mission:string,night:string|null,seed:string,age=0):Round[]{
  const shelf=things?.shelf
  if(!things||!shelf||club!==shelf.club)return []
  if(!Number.isInteger(year)||year==null)return mission==='cupboard'&&tableOpen(shelf,null)?[{kind:'rumble'}]:[]
  const cupboard=mission==='cupboard', bound=dayOK(night)?night:null
  const limit=bound&&Number(bound.slice(0,4))<=year?bound:(year-1)+'-12-31'
  const safeYear=Math.min(year-1,Number(limit.slice(0,4))-(limit.endsWith('12-31')?0:1))
  const pick=<T,>(a:T[])=>a[hash(seed)%a.length]
  const shuffle=<T extends {id:string}>(a:T[])=>[...a].sort((a,b)=>hash(seed+a.id)-hash(seed+b.id))
  if(['f32-road','last-away','last-knock','the-empty-seat','dads-last-away','the-way-home','local-din'].includes(mission))return []
  const clips=shelf.clips.filter(g=>dayOK(g.day)&&g.day<=limit)
  const exact=clips.filter(g=>g.day===bound)
  const preferred=chapterKind(mission)
  if(!cupboard&&!preferred&&!exact.length)return []
  const out:Round[]=[]
  const clip=pick(exact.length?exact:clips)
  if(clip)out.push({kind:'goal',clip})
  const shirts:KitThing[]=[]
  for(const k of [...things.kits].sort((a,b)=>b.year-a.year)){
    if(k.year>safeYear||!k.src||shirts.some(q=>q.src===k.src||q.year===k.year||q.season===k.season))continue
    shirts.push(k)
  }
  if(shirts.length>=3){
    const first=hash(seed+'shirts')%Math.min(shirts.length-2,5)
    const trio=shirts.slice(first,first+3)
    if(shelf.kits)out.push({kind:'pairs',shirts:trio})
    const shirt=pick(trio)!
    if(shelf.shirts)out.push({kind:'shirt',shirt,q:{id:shirt.season,prompt:'Which season is this home shirt from?',options:trio.map(k=>k.season),right:trio.indexOf(shirt),explain:shirt.season+' · From the home kit collection.'}})
  }
  const pool=shelf.lineups.filter(m=>m.day<=limit)
  const sheet=pool.find(m=>m.day===bound)??pick(pool)
  if(sheet)out.push({kind:'xi',sheet})
  if(shelf.quiz){
    const [q]=slipOf(things.quiz,safeYear,'memory/'+seed,1)
    if(q)out.push({kind:'quiz',q})
  }
  const men=shelf.men.filter(m=>m.from<=safeYear)
  const poll=pick(shelf.polls)
  if(poll&&men.length>=2)out.push({kind:'vote',men:shuffle(men).slice(0,3),poll})
  const target=pick(men.filter(m=>m.mystery))
  if(target&&men.length>=3){
    const other=shuffle(men.filter(p=>p.name!==target.name))
    const similar=other.find(p=>p.roles.some(r=>target.roles.includes(r)))??other[0]
    const third=other.find(p=>p.name!==similar?.name)
    if(similar&&third)out.push({kind:'cow',men:shuffle([target,similar,third]),target})
  }
  if(shelf.legends&&age>=54&&fillTeam(men))out.push({kind:'legends',men})
  if(tableOpen(shelf,year)&&(cupboard||preferred==='rumble'))out.push({kind:'rumble'})
  if(shelf.manager&&cupboard&&age>=MANAGER_FROM)out.push({kind:'manager'})
  if(cupboard)return out
  // Prefer an actual moment from that night over a loose association, except for the closing XI.
  const order:Kind[]=preferred==='legends'?['legends','vote']:exact.length?['goal']:preferred?[preferred]:[]
  if(preferred==='shirt')order.push('pairs')
  if(preferred==='xi')order.push('cow')
  if(preferred==='cow')order.push('xi')
  if(preferred!=='legends')order.push('quiz')
  for(const k of order){const r=out.find(q=>q.kind===k);if(r)return [r]}
  return []
}
