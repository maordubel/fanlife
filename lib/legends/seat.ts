import type {CareerView} from './view'

/** what LIFE's café keeps of a career (lib/life/hood/managerTable.ts): six small numbers, no name, no result. Pure. */
export function seatLine(v:Pick<CareerView,'season'|'played'|'rounds'|'table'|'history'|'phase'>):{season:number;round:number;rounds:number;place:number;of:number;titles:number}{
 const at=v.table.findIndex(r=>r.mine)
 return {season:v.season,round:Math.min(v.played,v.rounds),rounds:v.rounds,place:v.phase==='draft'||!v.played?0:at+1,of:v.table.length,titles:v.history.filter(h=>h.champion).length}
}
/** the career his chair opens: his club's, still running, the one he sat in last */
export function seatCareer<T extends {club:string;status:string;enteredAt?:string;createdAt:string}>(rows:readonly T[],club:string):T|null{
 return rows.filter(r=>r.club===club&&r.status==='active').sort((a,b)=>(b.enteredAt??b.createdAt).localeCompare(a.enteredAt??a.createdAt))[0]??null
}
