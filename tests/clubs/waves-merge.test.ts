import {describe,it,expect,vi} from 'vitest'
vi.mock('server-only',()=>({}))
import {mergeWave} from '@/lib/clubs/waves'
const p=(id:string,positions:string[],extra:object={})=>({id,value:{name:id,positions},status:'approved',approvedBy:'automated:x',...extra})
describe('wave merge',()=>{
 it('retains researched seasons, trophies, stadiums and culture through repeated imports without replacing core decisions',()=>{
  const sections=['competitions','seasons','trophies','stadiums','places','culture']
  const core=Object.fromEntries(sections.map(k=>[k,[{id:`${k}-core`,status:'approved',value:{name:'curated'}}]]))
  const wave=Object.fromEntries(sections.map(k=>[k,[{id:`${k}-core`,value:{name:'incoming'}},{id:`${k}-new`,status:'review'}]]))
  const merged=mergeWave(core,wave)
  for(const k of sections){
   expect(merged[k]).toEqual([core[k]![0],wave[k]![1]])
   expect(mergeWave(merged,wave)[k]).toEqual(merged[k])
  }
  expect(core.trophies).toHaveLength(1)
 })
 it('adds new records in every section and never overwrites an existing id',()=>{
  const out=mergeWave({sources:[{id:'a'}],archive:[{id:'e1',value:{name:'core'}}]},{sources:[{id:'a'},{id:'b'}],archive:[{id:'e1',value:{name:'wave'}},{id:'e2'}],goals:[{id:'g1'}]}) as Record<string,{id:string;value?:{name:string}}[]>
  expect(out.sources!.map(s=>s.id)).toEqual(['a','b']);expect(out.archive!.map(s=>s.id)).toEqual(['e1','e2']);expect(out.archive![0]!.value!.name).toBe('core');expect(out.goals!.map(g=>g.id)).toEqual(['g1'])
 })
 it('fills a player position only where the pack documents none, and never over a legacy or owner record',()=>{
  const out=mergeWave({players:[p('blank',[]),p('known',['GK']),p('legacy',[],{approvedBy:'legacy-curation'}),p('owner',[],{approvedBy:'owner:x'})]},{players:[p('blank',['MF']),p('known',['FW']),p('legacy',['DF']),p('owner',['DF']),p('new',['FW'])]}) as {players:{id:string;value:{positions:string[]}}[]}
  const pos=Object.fromEntries(out.players.map(x=>[x.id,x.value.positions]))
  expect(pos).toEqual({blank:['MF'],known:['GK'],legacy:[],owner:[],new:['FW']})
 })
 it('fills a kit\'s missing colours, maker and sponsor from an approved record of the same id, never over a named field',()=>{
  const k=(id:string,value:object,status='approved')=>({id,value,status,sources:['s0']})
  const out=mergeWave({kits:[k('bare',{season:'2007/08',type:'home'}),k('named',{season:'2008/09',type:'home',manufacturer:'adidas',construction:{colors:'navy/yellow'}})]},
   {kits:[k('bare',{manufacturer:'adidas',sponsor:'Avea',construction:{colors:'yellow/navy',design:'stripes'}}),k('named',{manufacturer:'Puma',sponsor:'Avea',construction:{colors:'white'}}),k('new',{season:'2009/10',type:'away'},'review')]}) as {kits:{id:string;value:Record<string,unknown>}[]}
  const by=Object.fromEntries(out.kits.map(x=>[x.id,x.value]))
  expect(by.bare).toMatchObject({manufacturer:'adidas',sponsor:'Avea',construction:{colors:'yellow/navy',design:'stripes'}})
  expect(by.named).toMatchObject({manufacturer:'adidas',sponsor:'Avea',construction:{colors:'navy/yellow'}})
  expect(Object.keys(by)).toEqual(['bare','named','new'])
 })
})
