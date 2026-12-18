import {describe,expect,it} from 'vitest'
import {ebayPrice,ebayKeep,nameFree,pickForEbay,ebayTitle,ebayDescription,optionsOf,listingVariants,fillAspects,regulatoryOf,monthKey} from '@/lib/shop/ebay/plan'
import {printSku,ownSku,readSku,EMPTY_EBAY} from '@/lib/shop/ebay/types'
import type {ShopProduct} from '@/lib/shop/types'

const S=EMPTY_EBAY.settings
const prod=(o:Partial<ShopProduct>):ShopProduct=>({id:'p1',subject:'fanlife',kind:'tee',art:{library:{id:'abcdefghijklmnop',name:'x'}},title:'Terrace Dawn',description:'Paper-cut terrace at dawn.',status:'live',visible:true,
 printify:{productId:'pf1',blueprintId:1,providerId:2,images:['https://i/1.png'],priceFrom:2499,currency:'USD',url:'https://shop/p1',publishedAt:'2026-11-01T00:00:00Z',quality:1},createdAt:'2026-11-01T00:00:00Z',updatedAt:'2026-11-01T00:00:00Z',...o})

describe('eBay price',()=>{
 it('keeps the margin floor after every fee, at a .99 price',()=>{
  const p=ebayPrice(1000,450,S)
  expect(p%100).toBe(99)
  expect(ebayKeep(p,1000,450,S)).toBeGreaterThanOrEqual(Math.floor(p*S.floor/100))
  expect(ebayKeep(p-100,1000,450,S)).toBeLessThan(Math.floor((p-100)*S.floor/100))
 })
 it('never lists under €9.99 and refuses impossible settings',()=>{
  expect(ebayPrice(100,0,S)).toBe(999)
  expect(()=>ebayPrice(1000,0,{...S,floor:60,adRate:.15,feeShare:.25})).toThrow()
 })
})
describe('name-free marketplace catalogue',()=>{
 const names=['Olympiacos','Panathinaikos','AEK Athens','Hapoel Tel Aviv']
 it('finds a club name as a word, not inside another word',()=>{
  expect(nameFree('Olympiacos night poster',names)).toBe(false)
  expect(nameFree('Red and white terrace',names)).toBe(true)
  expect(nameFree('AEK Athens 1994',names)).toBe(false)
 })
 it('lists only public, sharp, name-free products, one per design and kind, favourites then best sellers',()=>{
  const a=prod({id:'a',sold:1}),b=prod({id:'b',title:'Olympiacos gate 7'}),c=prod({id:'c',sold:9,art:{library:{id:'zzzzzzzzzzzzzzzz',name:'y'}}}),
   dup=prod({id:'d',sold:0}),hidden=prod({id:'e',visible:false,art:{library:{id:'qqqqqqqqqqqqqqqq',name:'q'}}})
  expect(pickForEbay([a,b,c,dup,hidden],names,new Set(),10).map(p=>p.id)).toEqual(['c','a'])
  expect(pickForEbay([a,c],names,new Set(['c']),10).map(p=>p.id)).toEqual(['a'])
  expect(pickForEbay([a,c],names,new Set(),1).map(p=>p.id)).toEqual(['c'])
 })
 it('writes a title of at most 80 characters with the brand and never a club name',()=>{
  const t=ebayTitle(prod({title:'Olympiacos gate 7'}),['Olympiacos'])
  expect(t).not.toMatch(/Olympiacos/);expect(t).toMatch(/FAN LIFE/);expect(t.length).toBeLessThanOrEqual(80)
  expect(ebayTitle(prod({title:'A very long design name that goes on and on and on for ever more'}),[]).length).toBeLessThanOrEqual(80)
 })
 it('keeps every link out of the listing',()=>{expect(ebayDescription(prod({description:'See https://x.com now'}))).not.toMatch(/https?:/)})
})
describe('sizes on one listing',()=>{
 it('reads size and colour in either order',()=>{
  expect(optionsOf('White / L')).toEqual({size:'L',colour:'White'})
  expect(optionsOf('2XL / Natural')).toEqual({size:'2XL',colour:'Natural'})
  expect(optionsOf('11oz')).toEqual({size:'11oz',colour:null})
 })
 it('lists a garment in one colour with its sizes; anything else as one variant',()=>{
  const v=(id:number,title:string,on=true)=>({id,title,is_enabled:on,cost:900})
  expect(listingVariants([v(1,'White / S'),v(2,'White / M'),v(3,'Natural / S'),v(4,'White / L',false)]).map(x=>x.size)).toEqual(['S','M'])
  expect(listingVariants([v(5,'11oz'),v(6,'15oz')]).length).toBe(2)
  expect(listingVariants([v(7,'Glossy')]).length).toBe(1)
  expect(listingVariants([v(8,'White / S',false)])).toEqual([])
 })
})
describe('item specifics',()=>{
 it('fills brand, size, colour and any required aspect in any language',()=>{
  const out=fillAspects([
   {name:'Marke',required:true,mode:'FREE_TEXT',values:[],multi:false},
   {name:'Größe',required:true,mode:'SELECTION_ONLY',values:['S','M','L'],multi:false},
   {name:'Farbe',required:true,mode:'FREE_TEXT',values:['Weiß','Schwarz'],multi:false},
   {name:'Abteilung',required:true,mode:'SELECTION_ONLY',values:['Herren','Unisex Erwachsene'],multi:false},
   {name:'Material',required:false,mode:'FREE_TEXT',values:[],multi:false}],{brand:'FAN LIFE',size:'M',colour:'Weiß',words:'tee'})
  expect(out).toEqual({Marke:['FAN LIFE'],Größe:['M'],Farbe:['Weiß'],Abteilung:['Unisex Erwachsene']})
 })
})
describe('SKUs and the law',()=>{
 it('says what each SKU is',()=>{
  expect(readSku(printSku('p-12','998877'.length?998877:0))).toEqual({kind:'print',productId:'p-12',variantId:998877})
  expect(readSku(ownSku('abc'))).toEqual({kind:'own',itemId:'abc'})
  expect(readSku('X')).toEqual({kind:'unknown'})
 })
 it('names the business as maker and EU responsible person',()=>{
  const r=regulatoryOf({name:'Dubel Team',street:'1 Street',city:'Athens',postalCode:'10000',country:'GR',email:'a@b.c'})
  expect(r.manufacturer.companyName).toBe('Dubel Team');expect(r.responsiblePersons[0]!.types).toEqual(['EU_RESPONSIBLE_PERSON'])
 })
 it('counts the month in Athens time',()=>{expect(monthKey(new Date('2026-11-30T23:30:00Z'))).toBe('2026-12')})
})
