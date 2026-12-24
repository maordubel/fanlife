import {spareFive,type Slot,type Wing} from './view'

/**
 * THE ALBUM's next move (24.12.2026): out of everything a collector could do right now, the few that count, in order — a
 * sticker in the hand that finishes a page before any other, then the pick and the five-for-one spent where the page is
 * nearest its end, then the page he is two or three short of. Pure and only a suggestion: every move is one the database
 * allows and decides again. Aces are never aimed at (they are won, never collected).
 */
export type Move={kind:'stick'|'pick'|'trade'|'bag'|'close';slot:Slot;club:string;clubName:string;page:number;/** how many the page still misses after this move */left:number;/** the stickers a `close` move still needs */need?:Slot[]}
type Near={wing:Wing;page:Wing['pages'][number];need:Slot[]}
/** pages by how close they are: fewest men missing first, then the fan's own club, then the fuller page */
export function nearest(wings:readonly Wing[],mine:string):Near[]{
 return wings.flatMap(w=>w.pages.map(p=>({wing:w,page:p,need:p.slots.filter(s=>!s.aceCard&&!s.have)}))).filter(x=>x.need.length>0&&x.need.length<x.page.size)
  .sort((a,b)=>a.need.length-b.need.length||Number(b.wing.info.id===mine)-Number(a.wing.info.id===mine)||b.page.done-a.page.done||a.wing.info.id.localeCompare(b.wing.info.id)||a.page.no-b.page.no)
}
export function nextMoves(wings:readonly Wing[],book:{wing:string;picks:number}):Move[]{
 const out:Move[]=[],near=nearest(wings,book.wing)
 const own=()=>{const w=wings.find(x=>x.info.id===book.wing)??wings[0],p=w?.pages.find(x=>x.slots.some(s=>!s.aceCard&&!s.have));return w&&p?{wing:w,page:p,need:p.slots.filter(s=>!s.aceCard&&!s.have)}:null}
 const aims=(near.length?near:[own()]).flatMap(n=>n?n.need.map(slot=>({slot,n})):[])
 const move=(kind:Move['kind'],slot:Slot,n:Pick<Near,'wing'|'page'>,left:number,need?:Slot[]):Move=>({kind,slot,club:n.wing.info.id,clubName:n.wing.info.name,page:n.page.no,left,...(need?{need}:{})})
 // the hand first: the one whose page is nearest whole
 const hand=wings.flatMap(w=>w.pages.flatMap(p=>p.slots.filter(s=>!s.aceCard&&s.have&&!s.stuck).map(slot=>({slot,wing:w,page:p,left:p.size-p.done-1})))).sort((a,b)=>a.left-b.left||Number(b.wing.info.id===book.wing)-Number(a.wing.info.id===book.wing)||a.slot.id.localeCompare(b.slot.id))[0]
 if(hand)out.push(move('stick',hand.slot,hand,hand.left))
 let a=0
 if(book.picks>0&&aims[a]){out.push(move('pick',aims[a]!.slot,aims[a]!.n,aims[a]!.n.need.length-1));a++}
 if(spareFive(wings)&&aims[a]){const x=aims[a]!;out.push(move('trade',x.slot,x.n,Math.max(0,x.n.need.length-1-(a>0&&aims[0]!.n===x.n?1:0))));a++}
 const close=near[0]
 if(close&&close.need.length<=3)out.push(move('close',close.need[0]!,close,close.need.length,close.need))
 const spare=wings.flatMap(w=>w.pages.flatMap(p=>p.slots.filter(s=>!s.aceCard&&s.copies>1).map(slot=>({slot,wing:w,page:p}))))[0]
 if(spare&&!spareFive(wings))out.push(move('bag',spare.slot,spare,0))
 return out
}
