import {describe,expect,it} from 'vitest'
import {CORE_CLUB_IDS,loadClubBase} from '@/lib/clubs/resolver'
import {clubKitArtwork} from '@/lib/clubs/kit-sources'
import {clubKitIndex} from '@/lib/clubs/kit-index'

describe('shirt catalogue identity and provenance',()=>{
 for(const club of CORE_CLUB_IDS)it(club,async()=>{
  const core=await loadClubBase(club)
  expect(core).toBeTruthy()
  const {records,byId,supplements}=clubKitIndex(core!.data)
  const ids=[...records,...supplements].map(r=>r.id)
  expect(new Set(ids).size).toBe(ids.length)
  for(const row of records){
   for(const id of [row.id,...row.aliases])expect(byId.get(id)?.id).toBe(row.id)
   if(row.photo)expect(row.assets.some(a=>a.url===row.photo&&a.kind==='garment-photo')).toBe(true)
   if(row.svg)expect(row.assets.some(a=>a.url===row.svg&&a.kind==='svg-reconstruction')).toBe(true)
  }
  const urls=new Set([...records.flatMap(r=>r.assets),...supplements.map(s=>s.asset)].map(a=>a.url))
  for(const art of clubKitArtwork(club))expect(urls.has('/club-kits/'+club+'/svg/'+art.id+'.svg')).toBe(true)
  console.info('KIT_INDEX',club,records.length,records.filter(r=>r.photo).length,records.filter(r=>r.svg).length,supplements.length)
 },60000)
})
