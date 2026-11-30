import {writeFileSync} from 'node:fs'
import {readState} from '@/lib/master/store'
import {loadClub,hasStaticPack} from '@/lib/clubs/resolver'
import {buildDeskWave,type DeskFact,type DeskWave} from '@/lib/research/desk-wave'

/**
 * `npm run research:desk-waves` — the approved player facts of every repository-pack club, from the control state, into
 * content/generated/desk-waves.json (lib/research/desk-wave.ts). Run daily by .github/workflows/desk-waves.yml with the
 * store's keys; refuses to write an empty file when the store did not answer (never wipes what was there).
 */
const OUT='content/generated/desk-waves.json'
async function run(){
 process.env.FAN_LIFE_NO_DESK_WAVE='1'
 const s=await readState()
 if(!s?.clubs?.length)throw new Error('the control state did not answer — nothing written')
 const out:{schemaVersion:1;builtOn:string;clubs:Record<string,DeskWave>}={schemaVersion:1,builtOn:new Date().toISOString().slice(0,10),clubs:{}}
 for(const c of s.clubs){
  if(!hasStaticPack(c.id))continue
  const src=new Map(c.sources.map(x=>[x.id,x]))
  const facts:DeskFact[]=c.findings.filter(f=>f.decision==='approved'&&f.field==='player'&&!f.superseded).flatMap(f=>{
   const r=f.record as {name?:string;fromYear?:number|null;toYear?:number|null;positions?:string[]}|undefined
   const name=r?.name??(typeof f.value==='string'?f.value:'');if(!name)return []
   return [{id:f.id??'',name,fromYear:r?.fromYear??null,toYear:r?.toYear??null,positions:r?.positions??[],decidedAt:f.decidedAt??new Date().toISOString(),
    sources:f.sources.map(id=>src.get(id)).filter(Boolean).map(x=>({id:x!.id,url:x!.url,title:x!.title,retrievedAt:x!.retrievedAt}))}]})
  if(!facts.length)continue
  const club=(await loadClub(c.id))?.data;if(!club?.players)continue
  const pack=club.players.map(p=>({id:p.id,name:p.value.name,aliases:p.value.aliases,fromYear:p.value.fromYear}))
  const {wave,report}=buildDeskWave(c.id,facts,pack)
  console.log(JSON.stringify(report))
  if(wave)out.clubs[c.id]=wave
 }
 writeFileSync(OUT,JSON.stringify(out,null,1)+'\n')
 console.log(`wrote ${OUT}: ${Object.keys(out.clubs).length} clubs`)
}
run().catch(e=>{console.error(e);process.exit(1)})
