import {beforeEach,describe,expect,it,vi} from 'vitest'
import type {PfDoc,PfProduct} from '@/lib/shop/printful/types'
/** 25.12.2026: the scheduled run went down with the server and forgot what it had done, so the same products were begun for ever. */
vi.mock('server-only',()=>({}))
const m=vi.hoisted(()=>({doc:{} as unknown,api:{} as Record<string,unknown>}))
vi.mock('@/lib/shop/printful/store',()=>({readPf:async()=>structuredClone(m.doc),pfClient:async()=>m.api,
 updatePf:async(fn:(d:unknown)=>unknown)=>{const d=structuredClone(m.doc);m.doc=(await fn(d))||d;return m.doc}}))
vi.mock('@/lib/shop/fx',()=>({usdToEur:async()=>1}))
import {ART_TRIES,upgradeArt} from '@/lib/shop/printful/make'
import {ART_V} from '@/lib/shop/printful/plan'
const old=(id:string,o:Partial<PfProduct>={}):PfProduct=>({id,syncId:1,catalogId:1,catalogTitle:'c',title:id,description:'',art:{library:{id:'abcdefghijklmnopqrst',name:'x'}},subject:'fanlife',images:['https://m/1.jpg'],sizes:[{id:1,catalogId:5,label:'M',price:1}],priceFrom:1,cost:1,status:'live',visible:true,createdAt:'',updatedAt:'',...o})
const products=()=>(m.doc as PfDoc).products,of=(id:string)=>products().find(p=>p.id===id)!
beforeEach(()=>{m.doc={v:1,settings:{},products:[old('a'),old('b')],orders:[]}
 m.api={printfiles:async()=>({printfiles:[{printfile_id:1,width:100,height:100}],variant_printfiles:[{variant_id:5,placements:{front:1}}]}),product:async()=>({sync_variants:[{id:9,variant_id:5}]}),updateVariant:async()=>({}),createMockups:async()=>({task_key:'t'})}})
describe('dressing the Printful products again',()=>{
 it('keeps the first product when the server goes down on the second',async()=>{
  let n=0;m.api.product=()=>++n===1?Promise.resolve({sync_variants:[{id:9,variant_id:5}]}):new Promise(()=>{})
  void upgradeArt(2);await vi.waitFor(()=>expect(of('b').artTries).toBe(1),{timeout:5000})
  expect(of('a')).toMatchObject({artV:ART_V,mockTask:'t'});expect(of('a').artTries).toBeUndefined()
 })
 it('takes the least tried first, leaves one after its starts are spent, names it, and the desk can still ask',async()=>{
  m.doc={...(m.doc as PfDoc),products:[old('spent',{artTries:ART_TRIES}),old('once',{artTries:1}),old('new')]}
  expect(await upgradeArt(1)).toEqual({done:1,failed:[],stuck:['spent']});expect(of('new').artV).toBe(ART_V)
  await upgradeArt(1);expect(of('once').artV).toBe(ART_V)
  expect((await upgradeArt(1)).done).toBe(0);expect((await upgradeArt(1,true)).done).toBe(1)
 })
 it('counts a failure and says what failed',async()=>{
  m.api.updateVariant=async()=>{throw new Error('HTTP 500')}
  const r=await upgradeArt(1);expect(r.done).toBe(0);expect(r.failed[0]).toContain('HTTP 500');expect(of('a')).toMatchObject({artTries:1})
 })
})
