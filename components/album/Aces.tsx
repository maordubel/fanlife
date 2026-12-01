'use client'
import copy from '@/messages/en.album.json'
import {StickerFace,livery} from './Sticker'
import type {Slot,WingInfo} from '@/lib/album/view'

/**
 * THE ALBUM's aces (01.12.2026): a club's stars as cards IN the album — a gold frame on the page of the man's own years
 * (owner: "an ace card inside the album, not on a page of its own"). Won, never sold, drawn, picked or swapped. A held ace sits
 * in its foil frame for good; a missing one is a locked foil with the real count of collectors who hold him (worker_album_hall).
 */
const t=(s:string,v:Record<string,string|number>)=>s.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))
export const holders=(n:number|undefined)=>n===undefined?null:n===0?copy.aces.holders0:n===1?copy.aces.holders1:t(copy.aces.holdersN,{n})

/** an ace's face: the gold sticker inside a foil frame with its ribbon */
export function AceFace({s,w,big=false}:{s:Slot;w:WingInfo;big?:boolean}){
 return <span className="alb-ace" data-big={big||undefined} style={livery(w)}>
  <StickerFace s={s} w={w} variant="base" big={big}/>
  <span className="alb-ace-ribbon" aria-hidden="true">{copy.aces.stamp}</span>
 </span>
}
