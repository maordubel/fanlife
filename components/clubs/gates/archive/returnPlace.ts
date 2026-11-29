/**
 * Back from a feature, the supporter lands where he left (owner, 29.11.2026): the same entry, tab and search (all in the
 * address already) AND the same place in the scroll. Kept for this tab only (sessionStorage), for half an hour, for the
 * exact address he left from; anything else is ignored.
 */
const KEY=(club:string)=>`fl-archive-return:${club}`
const TTL=30*60_000
type Place={href:string;y:number;sheet:number;at:number}
const sheetBox=()=>document.querySelector<HTMLElement>('[data-testid="archive-detail"]')?.closest<HTMLElement>('[role="dialog"], [data-sheet-scroll]')??null
export function rememberArchivePlace(club:string){
 try{sessionStorage.setItem(KEY(club),JSON.stringify({href:location.href,y:window.scrollY,sheet:sheetBox()?.scrollTop??0,at:Date.now()} satisfies Place))}catch{/* private mode: the address alone still brings him back */}
}
export function restoreArchivePlace(club:string){
 try{
  const raw=sessionStorage.getItem(KEY(club));if(!raw)return
  const p=JSON.parse(raw) as Place;sessionStorage.removeItem(KEY(club))
  if(p.href!==location.href||Date.now()-p.at>TTL)return
  requestAnimationFrame(()=>{window.scrollTo({top:p.y});const box=sheetBox();if(box)box.scrollTop=p.sheet})
 }catch{/* nothing to restore */}
}
