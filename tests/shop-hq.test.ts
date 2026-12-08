import {describe,expect,it} from 'vitest'
import {buildHq,centsOf,ordersCsv} from '@/lib/shop/hq-plan'
import {IDEAS,promptOf,rankIdeas} from '@/lib/shop/ideas'
import {EMPTY_SHOP} from '@/lib/shop/types'
import {EMPTY_PF,type PfProduct} from '@/lib/shop/printful/types'
import {EMPTY_EBAY} from '@/lib/shop/ebay/types'
import {SUBJECT_IDS} from '@/lib/shop/subjects'

const NOW=Date.parse('2026-12-08T10:00:00Z')
const P=(o:Partial<PfProduct>):PfProduct=>({id:'pf-a',syncId:1,catalogId:390,catalogTitle:'All-Over Print Unisex Bomber Jacket',title:'The Jungle · Bomber jacket',description:'',art:{file:{url:'https://files.cdn.printful.com/x.png',name:'x'}},subject:'celtic',images:['https://m/1.jpg'],sizes:[],priceFrom:7699,cost:5000,status:'live',visible:true,createdAt:'',updatedAt:'',...o})
const base={printifyConnected:true,pfConnected:true,ebayKeys:false,ebayConnected:false,names:(id:string)=>id}

describe('the shop HQ',()=>{
 it('reads eBay totals in cents whatever their shape',()=>{expect(centsOf('39.99')).toBe(3999);expect(centsOf('EUR 12,50')).toBe(1250);expect(centsOf(null)).toBe(0)})
 it('counts money by window, profit only where the cost is known, and lists every order newest first',()=>{
  const pf={...EMPTY_PF,products:[P({}),P({id:'pf-b',status:'error',error:'Creating the product: too many (HTTP 429)',visible:false})],
   orders:[{id:'o1',at:'2026-12-07T10:00:00Z',email:'',name:'Ann',country:'DE',lines:[{productId:'pf-a',size:'M',sync:1,qty:1}],paid:7699,stripe:'s',pfOrderId:5,status:'draft' as const,toldOwner:true},
    {id:'o0',at:'2026-10-01T10:00:00Z',email:'',name:'Bo',country:'GR',lines:[{productId:'pf-a',size:'L',sync:1,qty:1}],paid:7699,stripe:'s',pfOrderId:4,status:'confirmed' as const,toldOwner:true}]}
  const ebay={...EMPTY_EBAY,orders:[{orderId:'e1',at:'2026-12-08T08:00:00Z',buyer:'cy',total:'EUR 30.00',lines:[],printOrderId:null,printStatus:null,tracking:null,waiting:'post' as const,shippedToEbay:false,toldOwner:true}]}
  const hq=buildHq({...base,shop:EMPTY_SHOP,pf,ebay},NOW)
  expect(hq.money.d7).toBe(7699+3000);expect(hq.money.all).toBe(7699*2+3000);expect(hq.money.orders30).toBe(2)
  expect(hq.money.profit30).toBe(7699-5000-Math.round(7699*.015+25))
  expect(hq.orders.map(o=>o.id)).toEqual(['e1','o1','o0'])
  expect(hq.orders[1]!.needs).toBe('Confirm & pay')
  const ids=hq.todo.map(t=>t.id);expect(ids.slice(0,2)).toEqual(['pf-drafts','ebay-wait']);expect(ids).toContain('pf-failed');expect(ids).toContain('ebay-keys');expect(ids).toContain('closed')
  expect(hq.months).toHaveLength(6);expect(hq.months.at(-1)!.key).toBe('2026-12');expect(hq.months.at(-1)!.orders).toBe(2)
  expect(hq.clubs[0]).toMatchObject({subject:'celtic',fullPrint:1,designs:1})
 })
 it('writes the orders as a spreadsheet with quotes doubled',()=>{
  const csv=ordersCsv([{id:'o"1',channel:'ebay',at:'2026-12-08T08:00:00Z',who:'A, B',total:1250,items:'x',status:'Shipped',needs:null,link:null}])
  expect(csv.split('\n')[1]).toBe('"2026-12-08 08:00","eBay","o""1","A, B","x","12.50","Shipped"')
 })
})

describe('the design ideas',()=>{
 it('cover every club the shop sells, each id once',()=>{
  const ids=IDEAS.map(i=>i.id);expect(new Set(ids).size).toBe(ids.length)
  for(const s of SUBJECT_IDS)expect(IDEAS.some(i=>i.subject===s),s).toBe(true)
 })
 it('keep every rival lock and never ask for marks or letters',()=>{
  for(const i of IDEAS){const p=promptOf(i).toLowerCase(),pal=i.palette.toLowerCase()
   expect(p).toContain('no text');expect(p).toContain('no crests')
   if(i.subject==='panathinaikos'||i.subject==='maccabi-haifa')expect(pal.replace('no red','')).not.toMatch(/\bred\b/)
   if(i.subject==='olympiacos')expect(pal.replace('no green','')).not.toMatch(/green/)
   if(i.subject==='hapoel-tel-aviv')expect(pal.replace('no yellow','')).not.toMatch(/yellow/)
  }
 })
 it('put the clubs with nothing first and never offer a design already made',()=>{
  const r=rankIdeas([{subject:'celtic',designs:['The Jungle']},{subject:'fanlife',designs:['a','b']}],40)
  expect(r.some(i=>i.name==='The Jungle')).toBe(false)
  expect(r[0]!.subject).not.toBe('fanlife');expect(r.findIndex(i=>i.subject==='fanlife')).toBeGreaterThan(r.findIndex(i=>i.subject==='celtic'))
 })
})

import {mockupPictures} from '@/lib/shop/printful/plan'
import {hasMockup} from '@/lib/shop/printful/types'
import {giftFor} from '@/lib/marketing/campaigns'
// @ts-expect-error — a plain .mjs script
import {fromPrintful} from '../scripts/marketing/kit/v4/prerender.mjs'
describe('the full-print pictures',()=>{
 it('show a product only with a real mock-up, never our own print file',()=>{
  expect(hasMockup({images:['https://fanlife.dubelteam.com/api/shop/pf-art?src=x']})).toBe(false)
  expect(hasMockup({images:['https://files.cdn.printful.com/m.jpg']})).toBe(true)
 })
 it('keep every mock-up: the front, its extras, the other views, then the back',()=>{
  const m=mockupPictures([{placement:'back',mockup_url:'b',extra:[{url:'b2'}]},{placement:'front',mockup_url:'f',extra:[{url:'f2'},{url:'f3'}]},{placement:'sleeve',mockup_url:'s'}])
  expect(m.images).toEqual(['f','f2','f3','s','b','b2']);expect(m.back).toBe('b')
 })
 it('reach the marketing posts, with real mock-ups only',()=>{
  const out=fromPrintful({settings:{on:true},products:[{id:'pf-a',title:'X · Hoodie',visible:true,status:'live',priceFrom:5999,images:['https://fanlife.dubelteam.com/api/shop/pf-art?src=1','https://files.cdn.printful.com/m.jpg']},{id:'pf-b',visible:true,status:'live',priceFrom:1,images:['https://fanlife.dubelteam.com/api/shop/pf-art?src=1']}]})
  expect(out.map((p:{id:string})=>p.id)).toEqual(['pf-a']);expect(out[0].printify).toMatchObject({currency:'EUR',url:'/shop/p/pf-a',images:['https://files.cdn.printful.com/m.jpg']})
 })
 it('give the Christmas angle only to the clubs the owner named',()=>{
  expect(giftFor({id:'celtic'} as never)).toBe(true);expect(giftFor({id:'hapoel-tel-aviv'} as never)).toBe(false);expect(giftFor({id:'raja-casablanca'} as never)).toBe(false);expect(giftFor(null)).toBe(false)
 })
})
