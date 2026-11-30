import {describe,expect,it} from 'vitest'
import {buildDeskWave,type DeskFact} from '@/lib/research/desk-wave'
import {mergeWave} from '@/lib/clubs/waves'
import desk from '@/content/generated/desk-waves.json'

const src=[{id:'s',url:'https://example.org/p/1',title:'Profile',retrievedAt:'2026-11-20'}]
const fact=(id:string,name:string,from:number|null,to:number|null):DeskFact=>({id,name,fromYear:from,toYear:to,positions:['MF'],decidedAt:'2026-11-29T16:00:00Z',sources:src})
const pack=[{id:'testers:a',name:'Petar Alpha',aliases:[],fromYear:null},{id:'testers:b',name:'Ivan Beta',aliases:[],fromYear:1990},{id:'testers:c',name:'Jon Gamma',aliases:[],fromYear:null},{id:'testers:d',name:'Jon Gamma',aliases:[],fromYear:null}]

describe('approved desk facts into a repository pack',()=>{
 it('gives a held man his years, adds a new man with years, and leaves the rest out',()=>{
  const {wave,report}=buildDeskWave('testers',[fact('f-1','Petar Alpha',2001,2003),fact('f-2','Ivan Beta',1991,1992),fact('f-3','New Man',1980,1981),fact('f-4','Only Name',null,null),fact('f-5','Jon Gamma',1970,1971)],pack)
  expect(report).toEqual({club:'testers',years:1,added:1,skippedNoYears:1,skippedAmbiguous:1,alreadyHadYears:1})
  const ps=wave!.players as {id:string;value:{fromYear:number;archiveOnly?:true}}[]
  expect(ps.map(p=>p.id)).toEqual(['a','desk-3'])
  expect(ps[1]!.value.archiveOnly).toBe(true)
 })
 it('the merge fills the years only where the pack has none',()=>{
  const base={players:[{id:'a',value:{id:'a',name:'Petar Alpha',fromYear:null,toYear:null,positions:['FW']},sources:['old'],status:'approved'}],sources:[]}
  const {wave}=buildDeskWave('testers',[fact('f-1','Petar Alpha',2001,2003)],pack)
  const out=mergeWave(base as never,wave as never) as {players:{value:{fromYear:number;toYear:number;positions:string[]};sources:string[]}[]}
  expect(out.players[0]!.value).toMatchObject({fromYear:2001,toYear:2003,positions:['FW']})
  expect(out.players[0]!.sources[0]).toBe('old')
 })
 it('the committed file is well formed',()=>{
  expect((desk as {schemaVersion:number}).schemaVersion).toBe(1)
  for(const w of Object.values((desk as {clubs:Record<string,{players:unknown[]}>}).clubs))expect(Array.isArray(w.players)).toBe(true)
 })
})
