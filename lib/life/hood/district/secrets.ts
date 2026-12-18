export const sites=['home.kitchen.01','home.living-room.04','home.living-room.05','kiosk.counter.01'] as const
export type Site=typeof sites[number]
export function nearby(spots:readonly {id:string;x:number;z:number}[],x:number,z:number){
  let site:Site|null=null,d=1.65
  for(const a of spots){
    if(!sites.includes(a.id as Site))continue
    const r=Math.hypot(a.x-x,a.z-z)
    if(r<d){site=a.id as Site;d=r}
  }
  return site
}
export function secret(site:Site,entry:string,club:string){
  const red=club==='hapoel-tel-aviv'
  if(!red&&club!=='panathinaikos')return null
  const code=entry.trim().toUpperCase()
  if(site===sites[1]&&code==='WRONGNUMBER')return {line:'This is not the ticket office.',seconds:3,look:'',sound:'click'}
  if(site===sites[2]&&code==='OLDSCHOOL')return {line:'Please rewind before returning.',seconds:25,look:'sepia(.52) contrast(.9)',sound:'click'}
  if(site===sites[3]&&code==='FIFTHCOFFEE')return {line:"One more and you’re the manager.",seconds:6,look:'contrast(1.13) saturate(1.24)',sound:'pickup'}
  if(site===sites[0]||site===sites[3]){
    if(code==='TIMEFLIES')return {line:'Already dusk?',seconds:15,look:'sepia(.32) brightness(.85)',sound:'click'}
    if(code==='ULTRAS'||code===(red?'GATE5':'GATE13'))return {line:'The neighbours have filed a complaint.',seconds:4,look:'',sound:'crowd-claps'}
  }
  return null
}
