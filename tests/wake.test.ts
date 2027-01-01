import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
vi.mock('server-only',()=>({}))
let loads:string[]=[],broken='',revision=1
vi.mock('@/lib/clubs/resolver',()=>({
 hasStaticPack:(id:string)=>id!=='paok',
 loadClub:async(id:string)=>{loads.push(id);if(id===broken)throw new Error('down');return {data:{gates:{trivia:{state:'READY',playable:true,eligible:9,target:9,reasons:[]}}}}},
}))
vi.mock('@/lib/players/snapshot',()=>({refreshSnapshot:async()=>({revision}),lastError:()=>null}))
import {builtFor,clubGates,gatesForBuild} from '@/lib/home/club-gates'
import {memoryStore,useDurableStore,type DurableStore} from '@/lib/master/durable'
import {awake} from '@/lib/fixtures/service'

const G=globalThis as {fanClubGates?:unknown}
const sleep=()=>{delete G.fanClubGates;loads=[]}        // Cloud Run took the instance; only the store is left
let store:DurableStore
beforeEach(()=>{store=memoryStore();useDurableStore(store);process.env.APP_SHA='build1';broken='';revision=1;sleep()})
afterEach(()=>{delete process.env.APP_SHA;useDurableStore(null)})

describe('a server that wakes reads what the last one worked out (25.12.2026)',()=>{
 it('loads no club for the hub after the first server of a deployment did',async()=>{
  const first=await clubGates(['celtic','paok']);expect(loads).toEqual(['celtic','paok'])
  expect(first.celtic!.trivia).toEqual({state:'READY',playable:true});expect(first.celtic!.xi?.playable).toBe(false)
  sleep();expect(await clubGates(['celtic','paok'])).toEqual(first);expect(loads).toEqual([])
 })
 it('works it out again after a deployment, a player override, or an approval on the desk',async()=>{
  const ids=['celtic','paok'],again=async()=>{sleep();await clubGates(ids);return loads.length}
  await clubGates(ids);expect(await again()).toBe(0)
  process.env.APP_SHA='build2';expect(await again()).toBe(2);expect(await again()).toBe(0)
  revision=2;expect(await again()).toBe(2);expect(await again()).toBe(0)
  await store.write('desk-packs/paok.json','{}',null);expect(await again()).toBe(2);expect(await again()).toBe(0)
  await store.write('research-desk/paok.json','{}',null);expect(await again()).toBe(2)
 })
 it('keeps nothing when a club did not answer, and works without a store',async()=>{
  broken='celtic';expect((await clubGates(['celtic','paok'])).celtic).toBeNull()
  broken='';sleep();expect((await clubGates(['celtic','paok'])).celtic).toBeTruthy();expect(loads).toHaveLength(2)
  store.read=async()=>{throw new Error('refused')};sleep();expect((await clubGates(['celtic'])).celtic).toBeTruthy()
  useDurableStore(null);sleep();expect((await clubGates(['celtic'])).celtic).toBeTruthy()
 })
 it('the build works it out once, and its answer stands until an override or an approval changes it (31.12.2026)',async()=>{
  const ids=['celtic','paok'],built=await gatesForBuild(ids);expect(built!.gates).toEqual(await clubGates(ids))
  const now={revision:1,desk:{paok:' '}}
  expect(builtFor(built,ids,now)).toBe(true);expect(builtFor(built,['celtic'],{revision:1,desk:{}})).toBe(true)
  expect(builtFor(built,ids,{...now,revision:2})).toBe(false);expect(builtFor(built,ids,{revision:1,desk:{paok:'e1 '}})).toBe(false)
  expect(builtFor(built,['celtic','paok','atalanta'],now)).toBe(false);expect(builtFor(null,ids,now)).toBe(false)
  broken='celtic';expect(await gatesForBuild(ids)).toBeNull();useDurableStore(null);expect(await gatesForBuild(ids)).toBeNull()
 })
 it('a kept fixture list never calls a finished match the next one',()=>{
  const now=Date.parse('2026-12-25T20:00:00Z'),f=(kickoff:string,dateOnly=false)=>({clubId:'x',kickoff,dateOnly}) as never
  const k={at:now-9e7,ttl:1000,feed:{status:'ok',fixtures:[f('2026-12-24T19:00:00Z'),f('2026-12-25T19:00:00Z'),f('2026-12-25T00:00:00Z',true),f('2026-12-27T19:00:00Z')]} as never}
  expect(awake(k,now)!.feed.fixtures.map(x=>x.kickoff.slice(8,13))).toEqual(['25T19','25T00','27T19'])
  expect(awake({...k,at:now+1000},now)).toBeNull();expect(awake({...k,feed:{} as never},now)).toBeNull()
 })
})
