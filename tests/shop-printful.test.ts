import {describe,expect,it} from 'vitest'
import {findCatalog,pfPrice,regionFor,sortSizes,pfTitle,styleFor,pickColours,ART_V} from '@/lib/shop/printful/plan'
import {toPublicPf} from '@/lib/shop/printful/public'
import {readSku,pfSku} from '@/lib/shop/ebay/types'
import type {PfProduct} from '@/lib/shop/printful/types'

const P:PfProduct={id:'pf-a',syncId:1,catalogId:1367,catalogTitle:'All-Over Print Boxy Football Jersey',title:'Terrace Dawn · Football jersey',description:'x',art:{library:{id:'abcdefghijklmnopqrst',name:'Terrace Dawn'}},subject:'fanlife',
 images:['https://m/1.jpg'],sizes:[{id:11,catalogId:5,label:'S',price:4999},{id:12,catalogId:6,label:'M',price:4999}],priceFrom:4999,cost:2600,status:'live',visible:true,createdAt:'2026-12-07T00:00:00Z',updatedAt:'2026-12-07T00:00:00Z'}
describe('the Printful line',()=>{
 it('prices with the mark-up, the card fee and free shipping inside, at .99',()=>{
  const p=pfPrice(2000,600,45);expect(p%100).toBe(99);expect(p).toBeGreaterThanOrEqual(Math.round(2600*1.45))
  expect(pfPrice(100,0,45)).toBe(999)
 })
 it('finds the set by title and skips what the catalogue lacks',()=>{
  const cat=[{id:1367,title:'All-Over Print Boxy Football Jersey'},{id:9,title:'All-Over Print Backpack',is_discontinued:true},{id:279,title:'All-Over Print Backpack'}]
  expect(findCatalog(cat,['jersey','backpack','hoodie']).map(c=>c.id)).toEqual([1367,279])
 })
 it('gives every print area its piece of the picture and never fills a label',()=>{
  expect(regionFor('front')).toEqual({x:0,y:0,w:1,h:1});expect(regionFor('back')).toEqual({x:0,y:0,w:1,h:1})
  expect(regionFor('sleeve_left')!.x).toBe(0);expect(regionFor('sleeve_right')!.x).toBe(.6)
  expect(regionFor('label_inside')).toBeNull();expect(regionFor('pocket')).toEqual({x:.25,y:.25,w:.5,h:.5})
 })
 it('orders sizes as they are worn',()=>{expect(sortSizes([{label:'XL'},{label:'S'},{label:'2XL'},{label:'M'}]).map(s=>s.label)).toEqual(['S','M','XL','2XL'])})
 it('titles the product by design and kind',()=>{expect(pfTitle('Terrace Dawn','Hoodie')).toBe('Terrace Dawn · Hoodie')})
 it('shows in the shop in euros with its sizes, cut by a running sale but never under cost',()=>{
  const plain=toPublicPf(P,[]);expect(plain.currency).toBe('EUR');expect(plain.pf!.sizes.length).toBe(2);expect(plain.url).toContain('/shop/p/pf-a')
  const now=new Date().toISOString(),later=new Date(Date.now()+864e5).toISOString()
  const sale=toPublicPf(P,[{id:'s1',label:'X',percent:20,scope:{type:'all'},starts:now,until:later,on:true,createdAt:now}])
  expect(sale.priceFrom).toBeLessThan(4999);expect(sale.was).toBe(4999);expect(sale.priceFrom).toBeGreaterThanOrEqual(2600)
 })
 it('reads a Printful SKU on eBay',()=>{expect(readSku(pfSku(987))).toEqual({kind:'pf',sync:987})})
})
describe('the owner’s own Printful designs',()=>{
 it('keys a design by its library picture or its Printful file, and reads only Printful’s file hosts',async()=>{
  const {artKey,PF_FILE}=await import('@/lib/shop/printful/types')
  expect(artKey({library:{id:'abcdefghijklmnopqrst',name:'x'}})).toBe('l-klmnopqrst')
  expect(artKey({file:{url:'https://files.cdn.printful.com/files/abc/123456789.png',name:'x'}})).toMatch(/^f-/)
  expect(PF_FILE.test('https://files.cdn.printful.com/files/a/b.png')).toBe(true)
  expect(PF_FILE.test('https://evil.example.com/files.cdn.printful.com/x.png')).toBe(false)
 })
})

describe('the sleeves and trims (14.12.2026)',()=>{
 it('dresses sleeves with cuff stripes, collars as trims, and the body with the scene',()=>{
  expect(styleFor('sleeve_left')).toBe('sleeve');expect(styleFor('right_sleeve')).toBe('sleeve')
  expect(styleFor('collar')).toBe('trim');expect(styleFor('front')).toBe('scene');expect(styleFor('label_inside')).toBe('scene')
  expect(ART_V).toBeGreaterThanOrEqual(2)
 })
 it('picks a strong colour and a distinct second one',()=>{
  const {a,b}=pickColours([[244,236,216],[0,120,60],[20,20,20],[200,30,30]])
  expect(a).not.toEqual([244,236,216]);expect(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])).toBeGreaterThan(60)
 })
})
describe('eBay follows the product',()=>{
 it('refreshes a full-print listing when its photos changed, not otherwise',async()=>{
  const {staleListing}=await import('@/lib/shop/ebay/run')
  expect(staleListing({images:['a']},{images:['a']})).toBe(false)
  expect(staleListing({images:['a']},{images:['b']})).toBe(true)
  expect(staleListing({},{images:['a']})).toBe(true)
 })
})
describe('eBay account-deletion endpoint',()=>{
 it('answers the challenge as eBay computes it',async()=>{
  const {challengeAnswer,EBAY_DELETION_TOKEN,EBAY_DELETION_ENDPOINT}=await import('@/lib/shop/ebay/deletion')
  const {createHash}=await import('node:crypto')
  expect(challengeAnswer('abc')).toBe(createHash('sha256').update('abc'+EBAY_DELETION_TOKEN+EBAY_DELETION_ENDPOINT).digest('hex'))
  expect(EBAY_DELETION_TOKEN.length).toBeGreaterThanOrEqual(32)
 })
})
describe('lasting photos (15.12.2026)',()=>{
 it('treats Printful temporary mock-up addresses as no photo',async()=>{
  const {lasting,hasMockup}=await import('@/lib/shop/printful/types')
  const tmp='https://printful-upload.s3-accelerate.amazonaws.com/tmp/abc/all-over-print-front.jpg'
  expect(lasting(tmp)).toBe(false);expect(lasting('https://pfy-prod-image-storage.s3.us-east-2.amazonaws.com/x.jpg')).toBe(true)
  expect(hasMockup({images:[tmp]})).toBe(false);expect(hasMockup({images:[tmp,'https://files.cdn.printful.com/m/x.jpg']})).toBe(true)
 })
})
