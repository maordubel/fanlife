/**
 * LIFE · street secrets (rule life-director-and-secrets): cosmetic, session-only, time-limited and reversible.
 * No money, relationship, mission, ending or advantage. Placed on real props by stable id, era-correct, free roam only.
 * The catalogue is shown to the owner in the admin's LIFE desk (SECRET_CATALOGUE), never in public help.
 * Lines are copy keys (lib/life/hood/words.ts, `hood.signal.*`).
 */
import {CLUB_GATES} from '../cinema/gate'
import {LIFE_NEXT} from '../pilots'

export const sites=['home.kitchen.01','home.living-room.04','home.living-room.05','kiosk.counter.01'] as const
export type Site=typeof sites[number]
/** the years a site's device stands in the home (the video recorder only from 1980 to 2006) */
const ERA:Record<Site,[number,number]>={'home.kitchen.01':[1900,2100],'home.living-room.04':[1900,2100],'home.living-room.05':[1980,2006],'kiosk.counter.01':[1900,2100]}
export const siteOpen=(site:Site,year:number|null)=>year===null||(year>=ERA[site][0]&&year<=ERA[site][1])
export const siteKind=(site:Site):'radio'|'phone'|'video'=>site===sites[1]?'phone':site===sites[2]?'video':'radio'
export const SECRET_CLUBS=['hapoel-tel-aviv','panathinaikos',...LIFE_NEXT] as const

export function nearby(spots:readonly {id:string;x:number;z:number}[],x:number,z:number,year:number|null=null){
  let site:Site|null=null,d=1.65
  for(const a of spots){
    if(!sites.includes(a.id as Site)||!siteOpen(a.id as Site,year))continue
    const r=Math.hypot(a.x-x,a.z-z)
    if(r<d){site=a.id as Site;d=r}
  }
  return site
}

export type SecretEffect={line:string;seconds:number;look:string;sound:string}
type Row={code:string|((club:string)=>string);sites:readonly Site[];fx:SecretEffect}
/** the private catalogue: code, where, what it does, how long (admin LIFE desk) */
export const SECRET_CATALOGUE:readonly Row[]=[
  {code:'WRONGNUMBER',sites:[sites[1]],fx:{line:'hood.signal.wrongnumber',seconds:3,look:'',sound:'click'}},
  {code:'OLDSCHOOL',sites:[sites[2]],fx:{line:'hood.signal.oldschool',seconds:25,look:'sepia(.52) contrast(.9)',sound:'click'}},
  {code:'FIFTHCOFFEE',sites:[sites[3]],fx:{line:'hood.signal.fifthcoffee',seconds:6,look:'contrast(1.13) saturate(1.24)',sound:'pickup'}},
  {code:'TIMEFLIES',sites:[sites[0],sites[3]],fx:{line:'hood.signal.timeflies',seconds:15,look:'sepia(.32) brightness(.85)',sound:'click'}},
  {code:'ULTRAS',sites:[sites[0],sites[3]],fx:{line:'hood.signal.ultras',seconds:4,look:'',sound:'crowd-claps'}},
  {code:club=>'GATE'+(CLUB_GATES[club]?.ultras??'5'),sites:[sites[0],sites[3]],fx:{line:'hood.signal.ultras',seconds:4,look:'',sound:'crowd-claps'}},
]
export const codeOf=(r:Row,club:string)=>typeof r.code==='string'?r.code:r.code(club)

export function secret(site:Site,entry:string,club:string,year:number|null=null):SecretEffect|null{
  if(!(SECRET_CLUBS as readonly string[]).includes(club)||!siteOpen(site,year))return null
  const code=entry.trim().toUpperCase()
  return SECRET_CATALOGUE.find(r=>r.sites.includes(site)&&codeOf(r,club)===code)?.fx??null
}
