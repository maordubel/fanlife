import 'server-only'

import type {ClubData} from './contract'
import {clubKitIndex} from './kit-index'
import type {KitView} from './gate-content'
import {kitPartsFor} from './kit-parts'
import {kitArt} from './kit-sources'
import {rumbleWardrobe} from './rumble-kit'

export function kitVisual(club:string,kit:KitView){
 const art=kitArt(club,kit.id,kit.season,kit.type,kit.also)
 return {svg:art?.svg,parts:kitPartsFor(club,kit)}
}

export function clubWardrobe(club:ClubData,_forbidden?: (hex:string)=>boolean){
 const index=clubKitIndex(club)
 return rumbleWardrobe(index.records.map(r=>r.kit),()=>false,kit=>{
  const record=index.byId.get(kit.id)!
  return {svg:record.svg??undefined,parts:record.parts}
 })
}
