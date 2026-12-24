import {slipOf} from '@/lib/life/hood/slip'
import routes from './crewMissions.json'
import type {HoodThings} from '@/lib/life/hood/things'
import type {SlipQuestion} from '@/lib/life/hood/slip'
import {dayOK,rounds} from '@/lib/life/hood/clubRounds'

/** `source`: a words key (`acts/crew-lines.ts`), with the day of the match when it has one */
export type FileCard={source:string;day?:string;key:string;q:SlipQuestion;image?:string}
export type Edition={age?:number;row?:SlipQuestion;file?:FileCard;faces?:{name:string;src:string}[]}
/** Only complete years before this scene. The same catalogue, player IDs and gates as ClubBreak. */
export function edition(things:HoodThings|undefined,club:string,year:number|null,act:string,plan:string,age:number):Edition{
  const row=things?.shelf?.club===club&&year!==null&&['four-sightlines','who-was-there','terrace-echo','drum-tempo','encore-beat'].includes(act)
    ?slipOf(things.quiz,year-1,club+'/'+plan,1)[0]:undefined
  return {age,row,...archiveFor(things,club,year,act,plan,age)}
}
function archiveFor(things:HoodThings|undefined,club:string,year:number|null,act:string,plan:string,age:number):Edition{
  if(!things||year===null||things.shelf?.club!==club)return {}
  if(act==='tile-flick'||plan===routes.sticker+'/play-for-it'||act==='sticker-triangle'||plan===routes.sticker+'/swap'){
    const faces:{name:string;src:string}[]=[]
    for(const c of [...things.cards].filter(c=>c.from<year&&c.src).sort((a,b)=>Math.min(year-1,b.to)-Math.min(year-1,a.to))){
      if(c.src&&!faces.some(f=>f.src===c.src||f.name===c.name))faces.push({name:c.name,src:c.src})
      if(faces.length===12)return {faces}
    }
    return {faces}
  }
  const [mission='']=plan.split('/')
  const shirt=routes.shirt.includes(mission)||['kit-detective','spot-the-shirt','shirt-memory','shirt-rescue'].includes(act)
  const xi=routes.xi.includes(mission)||['four-sightlines','who-was-there'].includes(act)
  const press=mission===routes.press||['fanzine-deadline','touchline-mic','print-room','one-exposure'].includes(act)||plan.endsWith('/the-fanzine')
  if(!shirt&&!xi&&!press)return {}
  const options=rounds(things,club,year,'cupboard',null,club+'/'+plan+'/'+act,age)
  for(const r of options){
    if(shirt&&r.kind==='shirt')return {file:{source:'hood.crew.file.kit',key:r.shirt.id??r.shirt.season,q:r.q,image:r.shirt.src}}
    if(xi&&r.kind==='xi'&&dayOK(r.sheet.day))return {file:{source:'hood.crew.file.xi',day:r.sheet.day,key:r.sheet.q.id,q:r.sheet.q}}
    if(press&&r.kind==='quiz')return {file:{source:'hood.crew.file.press',key:r.q.id,q:r.q}}
  }
  return {}
}
