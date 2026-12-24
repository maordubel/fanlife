import {readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {wingCards,squadMen} from '@/lib/clubs/life/things'
import {PILOTS} from '@/lib/life/lock/pilots'
import {loadClub} from '@/lib/clubs/resolver'
import {clubWardrobe} from '@/lib/clubs/kit-wardrobe'
import {kitFor} from '@/lib/clubs/rumble-kit'
import type {Stint} from '@/lib/people/model'

/**
 * `tsx scripts/album/life-men.ts` — every man LIFE's season pages hold beyond the wing, with the club shirt of his years
 * (the roster's own rule, scripts/album/card-kits.ts). Writes content/generated/album-life-men.json: the list
 * scripts/album/faces.py --men paints from and scripts/album/life-press.py presses from.
 */
const ROOT=process.cwd()
async function main(){
 const stints=new Map((JSON.parse(readFileSync(path.join(ROOT,'content/generated/people-stints.json'),'utf8')) as {stints:Stint[]}).stints.map(s=>[s.eid.startsWith(`${s.club}:`)?s.eid:`${s.club}:${s.eid}`,s]))
 const men:Record<string,unknown>[]=[]
 for(const club of PILOTS){
  const data=(await loadClub(club))?.data,w=data?clubWardrobe(data):null
  for(const m of squadMen(club,wingCards(club))){
   const s=stints.get(m.eid),pos=s?.pos??[]
   const worn=w?kitFor({fromYear:m.from,toYear:m.to},'us',w,{keeper:pos.includes('GK')}):null
   const kit=worn?.source==='archive'&&worn.kit.svg?worn.kit.svg:w?.classic?.home??null
   men.push({club,key:m.eid.slice(club.length+1),eid:m.eid,person_id:s?.id??m.eid,name:m.name,aliases:(s?.aliases??[]).filter(x=>x&&x!==m.name),from:m.from,to:m.to,pos,kit})
  }
 }
 writeFileSync(path.join(ROOT,'content/generated/album-life-men.json'),JSON.stringify({men},null,1)+'\n')
 console.log('album:life-men —',men.length,'men',men.filter(m=>!m.kit).length,'without a shirt')
}
void main()
