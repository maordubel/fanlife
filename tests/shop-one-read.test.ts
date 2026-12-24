import {beforeEach,describe,expect,it,vi} from 'vitest'

/** 24.12.2026: the shop file was read 3,800 times a day and the eBay file written for every closed account in the world. */
const h=vi.hoisted(()=>({reads:[] as string[],writes:[] as string[],files:{} as Record<string,unknown>}))
vi.mock('server-only',()=>({}))
vi.mock('@/lib/master/files',()=>({fileArea:(a:string)=>({
 read:async(f:string)=>{h.reads.push(`${a}/${f}`);await new Promise(r=>setTimeout(r,5));const d=h.files[`${a}/${f}`];return d?{text:JSON.stringify(d)}:null},
 update:async(f:string,empty:unknown,fn:(d:unknown)=>unknown)=>{h.writes.push(`${a}/${f}`);return h.files[`${a}/${f}`]=await fn(h.files[`${a}/${f}`]??empty)},
})}))
vi.mock('@/lib/shop/fx',()=>({usdToEur:async()=>1,eurGuide:(n:number)=>n}))
import {forgetPublicShop,publicShop,updateShop} from '@/lib/shop/store'
import {updateEbay} from '@/lib/shop/ebay/store'
import {POST} from '@/app/api/shop/ebay/deletion/route'

const shopReads=()=>h.reads.filter(x=>x==='shop/shop.json').length
const notice=(username:string)=>POST(new Request('https://x/api/shop/ebay/deletion',{method:'POST',body:JSON.stringify({notification:{data:{username}}})}))
beforeEach(()=>{h.reads.length=0;h.writes.length=0;h.files={};forgetPublicShop()})

describe('the shop file is read once for everybody',()=>{
 it('eight screens at once share one read, and the next visitor asks nobody',async()=>{
  await Promise.all(Array.from({length:8},()=>publicShop()));await publicShop()
  expect(shopReads()).toBe(1)
 })
 it('the owner\'s save is seen by the next visitor',async()=>{
  expect((await publicShop()).popupUrl).toBe('')
  await updateShop('owner','address',d=>{d.settings.popupUrl='https://shop.example'})
  expect((await publicShop()).popupUrl).toBe('https://shop.example')
 })
 it('a read that began before the save is not kept after it',async()=>{
  const early=publicShop();await updateShop('owner','address',d=>{d.settings.popupUrl='https://shop.example'});await early
  expect((await publicShop()).popupUrl).toBe('https://shop.example')
 })
})
describe('eBay\'s closed accounts',()=>{
 it('a stranger writes nothing; our own buyer loses the name',async()=>{
  await updateEbay(d=>{d.orders=[{id:'1',buyer:'ofir'}] as never});h.reads.length=0;h.writes.length=0
  expect((await notice('stranger')).status).toBe(204);expect(h.writes).toEqual([]);expect(h.reads).toEqual([])
  expect((await notice('ofir')).status).toBe(204);expect(h.writes).toEqual(['shop/ebay.json'])
  expect((h.files['shop/ebay.json'] as {orders:{buyer:string}[]}).orders[0]!.buyer).toBe('(account closed)')
 })
})
