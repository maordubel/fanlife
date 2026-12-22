import {beforeEach,describe,expect,it,vi} from 'vitest'
import type {ShopDoc,ShopProduct} from '@/lib/shop/types'
/** 22.12.2026: a supporter's print with `personal:false` stood on /shop. It never may, and its buyer still gets his checkout link. */
vi.mock('server-only',()=>({}))
const mem=vi.hoisted(()=>({files:{} as Record<string,string>}))
vi.mock('@/lib/master/files',()=>({fileArea:(a:string)=>({
 read:async(n:string)=>{const t=mem.files[`${a}/${n}`];return t?{text:t,etag:'1'}:null},
 update:async(n:string,fb:unknown,fn:(c:unknown)=>unknown)=>{const k=`${a}/${n}`,next=await fn(mem.files[k]?JSON.parse(mem.files[k]!):fb);mem.files[k]=JSON.stringify(next);return next}})}))
vi.mock('@/lib/shop/fx',()=>({usdToEur:async()=>null,eurGuide:()=>null}))
const press=vi.hoisted(()=>({client:vi.fn(),pressProduct:vi.fn()}))
vi.mock('@/lib/shop/build',()=>({...press,syncListing:vi.fn(),optionsFor:vi.fn(),catalogueFor:vi.fn(),connect:vi.fn(),matchKind:vi.fn(),refreshProduct:vi.fn(),removeProduct:vi.fn()}))
vi.mock('@/lib/master/admin',()=>({adminFromRequest:()=>({role:'owner'})}))
vi.mock('@/lib/master/request',()=>({sameOrigin:()=>{}}))
import {makePersonal} from '@/lib/shop/personal/make'
import {publicShop,forgetPublicShop} from '@/lib/shop/store'
import {isPersonal} from '@/lib/shop/types'
import {POST as desk} from '@/app/api/master/shop/route'

const ID='personal.olympiacos.0440afc5c188.poster'
const product=(o:Partial<ShopProduct>):ShopProduct=>({id:'olympiacos.own-1.poster',subject:'olympiacos',kind:'poster',art:{upload:{id:'u1',name:'print.png',preview:'',width:3600,height:4800}},title:'Harbour · Poster',description:'',status:'live',visible:true,
 createdAt:'2026-11-16T07:58:22Z',updatedAt:'2026-11-16T07:58:22Z',printify:{productId:'x1',blueprintId:1,providerId:1,images:['https://images-api.printify.com/m.jpg'],priceFrom:1999,currency:'USD',url:'https://fanlife.printify.me/product/1',publishedAt:'2026-11-16T07:58:22Z'},...o})
const store=(products:ShopProduct[])=>{const d:ShopDoc={v:1,settings:{open:true,shopId:1,shopTitle:'FAN LIFE',channel:'storefront',popupUrl:'https://shop.fanlife.dubelteam.com',margin:45,matches:{}},products,audit:[]};mem.files['shop/shop.json']=JSON.stringify(d);forgetPublicShop()}
const stored=()=>(JSON.parse(mem.files['shop/shop.json']!) as ShopDoc).products
beforeEach(()=>{mem.files={};press.client.mockReset();press.pressProduct.mockReset()})

describe('a supporter’s own print',()=>{
 it.each([['true',true],['false',false],['missing',undefined]] as const)('is never in the public shop, its flag %s',async(_n,personal)=>{
  store([product({}),product({id:ID,personal})])
  expect((await publicShop()).products.map(p=>p.id)).toEqual(['olympiacos.own-1.poster'])
 })
 it('still hands its buyer the checkout link, without a second press',async()=>{
  store([product({id:ID,personal:false})])
  const out=await makePersonal(new Request('http://x'),{id:ID,subject:'olympiacos',kind:'poster',png:async()=>{throw new Error('never drawn')},size:{w:1,h:1},proof:'/p',title:'t',description:'d'})
  expect(out).toMatchObject({url:'https://shop.fanlife.dubelteam.com/product/1'})
  expect(press.client).not.toHaveBeenCalled();expect(press.pressProduct).not.toHaveBeenCalled()
 })
 it('is not copied onto shop products by the desk; a shop product is',async()=>{
  store([product({}),product({id:ID,personal:true})])
  const clone=(id:string)=>desk(new Request('http://x/api/master/shop',{method:'POST',body:JSON.stringify({action:'clone',id,kinds:['mug']})}))
  expect((await clone(ID)).status).toBe(422);expect(stored()).toHaveLength(2)
  expect((await clone('olympiacos.own-1.poster')).status).toBe(200);expect(stored()).toHaveLength(3)
  expect(stored().filter(isPersonal).map(p=>p.id)).toEqual([ID])
 })
})
