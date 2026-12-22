import type {HoodThings} from '@/lib/life/hood/things'
import type {SlipQuestion} from '@/lib/life/hood/slip'
import {dayOK,rounds} from '@/lib/life/hood/clubRounds'

export type FileCard={source:string;key:string;q:SlipQuestion;image?:string}
export type Edition={file?:FileCard;faces?:{name:string;src:string}[]}
/** Only complete years before this scene. The same catalogue, player IDs and gates as ClubBreak. */
export function edition(things:HoodThings|undefined,club:string,year:number|null,act:string,plan:string,age:number):Edition{
  if(!things||year===null||things.shelf?.club!==club)return {}
  if(act==='tile-flick'||plan==='missing-square/play-for-it'||act==='sticker-triangle'||plan==='missing-square/swap'){
    const faces:{name:string;src:string}[]=[]
    for(const c of [...things.cards].filter(c=>c.from<year&&c.src).sort((a,b)=>Math.min(year-1,b.to)-Math.min(year-1,a.to))){
      if(c.src&&!faces.some(f=>f.src===c.src||f.name===c.name))faces.push({name:c.name,src:c.src})
      if(faces.length===12)return {faces}
    }
    return {faces}
  }
  const [mission='']=plan.split('/')
  const shirt=['shirt-swap','the-window','kit-wear-it'].includes(mission)||['kit-detective','spot-the-shirt','shirt-memory','shirt-rescue'].includes(act)
  const xi=['train-two-names','train-last-sub','the-coach'].includes(mission)||['four-sightlines','who-was-there'].includes(act)
  const press=mission==='the-arts-page'||['fanzine-deadline','touchline-mic','print-room','one-exposure'].includes(act)||plan.endsWith('/the-fanzine')
  if(!shirt&&!xi&&!press)return {}
  const options=rounds(things,club,year,'cupboard',null,club+'/'+plan+'/'+act,age)
  for(const r of options){
    if(shirt&&r.kind==='shirt')return {file:{source:'Kit archive',key:r.shirt.id??r.shirt.season,q:r.q,image:r.shirt.src}}
    if(xi&&r.kind==='xi'&&dayOK(r.sheet.day))return {file:{source:'Starting XI · '+r.sheet.day,key:r.sheet.q.id,q:r.sheet.q}}
    if(press&&r.kind==='quiz')return {file:{source:'Press desk · Trivia',key:r.q.id,q:r.q}}
  }
  return {}
}
