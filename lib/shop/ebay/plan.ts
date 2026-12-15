/**
 * Pure decisions of the eBay channel: which shop products go to eBay, their title, price, sizes, item specifics and the
 * product-safety block. No I/O — the server work is lib/shop/ebay/run.ts.
 */
import {KIND_SPECS} from '../kinds'
import {NOTE} from '../plan'
import {designKey,isPublic,qualityOf,type ShopProduct} from '../types'
import type {EbaySettings,Maker} from './types'

/**
 * THE PRICE (owner, 22.11.2026: no product under a 25% margin after every fee; 7.12.2026: "prices that tempt").
 * Shipping is free for the buyer, so the parcel is inside the price. The price is the lowest charm price (.99) at which
 * the shop still keeps `floor`% of it after eBay's share, the ad share, eBay's fixed fee, the printer and the parcel.
 */
export function ebayPrice(costCents:number,shipCents:number,s:Pick<EbaySettings,'floor'|'feeShare'|'feeFixed'|'adRate'>):number{
 const keep=1-s.feeShare-s.adRate-s.floor/100
 if(!(keep>.05))throw new Error('The fees and the margin leave nothing: lower the margin or the ad share.')
 const need=(costCents+shipCents+s.feeFixed)/keep
 return Math.max(999,Math.ceil((need+1)/100)*100-1)
}
/** what one sale at `price` leaves the shop (cents), after the same costs */
export const ebayKeep=(price:number,costCents:number,shipCents:number,s:Pick<EbaySettings,'feeShare'|'feeFixed'|'adRate'>)=>Math.round(price*(1-s.feeShare-s.adRate)-s.feeFixed-costCents-shipCents)

/** words that must never reach a marketplace title: club names (VeRO — clubs protect their names; the marketplace catalogue is name-free, 22.11.2026) */
export function nameFree(text:string,names:string[]):boolean{
 const t=text.toLowerCase()
 return !names.some(n=>{const w=n.toLowerCase().trim();return w.length>=3&&new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}([^\\p{L}]|$)`,'u').test(t)})
}
/**
 * WHAT GOES TO eBay: what the public shop sells, sharp enough, with no club name in its words; one product per design
 * and kind; the owner's favourites first, then best sellers, then the newest. `room` = listings still free this month.
 */
export function pickForEbay(products:ShopProduct[],names:string[],already:Set<string>,room:number,featured:string[]=[]):ShopProduct[]{
 const seen=new Set<string>(),fav=new Set(featured)
 const ok=products.filter(p=>isPublic(p)&&qualityOf(p)>=.35&&!already.has(p.id)&&nameFree(`${p.title} ${p.description}`,names))
 ok.sort((a,b)=>Number(fav.has(designKey(b)))-Number(fav.has(designKey(a)))||(b.sold??0)-(a.sold??0)||Date.parse(b.createdAt)-Date.parse(a.createdAt))
 const out:ShopProduct[]=[]
 for(const p of ok){const k=`${designKey(p)}|${p.kind}|${p.blueprint?.id??''}`;if(seen.has(k))continue;seen.add(k);out.push(p);if(out.length>=room)break}
 return out
}
/** eBay's title: at most 80 characters, the product first, the brand and the search words after */
export function ebayTitle(p:Pick<ShopProduct,'title'|'kind'|'blueprint'>,names:string[]):string{
 const kind=p.kind==='more'?(p.blueprint?.title??'').replace(/\s*\(.*?\)\s*/g,' ').trim():KIND_SPECS[p.kind].label
 const design=nameFree(p.title,names)?p.title.replace(/\s*[—–|·-]\s*FAN LIFE.*$/i,'').trim():''
 const parts=[design,kind,'FAN LIFE','Football Fan Art','Retro Terrace'].filter(Boolean)
 let t='';for(const x of parts){const n=t?`${t} ${x}`:x;if(n.length>80)break;t=n}
 return t||kind.slice(0,80)
}
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!))
/** the listing's words: the product's own text and the house note. No link leaves eBay (eBay's off-platform rule). */
export function ebayDescription(p:Pick<ShopProduct,'description'>):string{
 const own=p.description.replace(/https?:\/\/\S+/g,'').trim()
 return [`<p>${esc(own)}</p>`,`<p>${esc(NOTE)}</p>`,'<p>Printed in the EU to order and sent with tracking. Free shipping. 30-day returns.</p>'].join('')
}
/** a Printify variant's title is "Colour / Size" (or "Size / Colour"): the size and the colour, when there are */
const SIZE=/^(XXS|XS|S|M|L|XL|2XL|XXL|3XL|4XL|5XL|\d{1,2}(\.\d)?(″|"|in| ?cm)?(\s?[x×]\s?\d{1,2}(\.\d)?(″|"|in| ?cm)?)?|\d{1,2}\s?oz|\d+T|\d+-\d+\s?(Y|years))$/i
export function optionsOf(title:string):{size:string|null;colour:string|null}{
 const bits=title.split('/').map(x=>x.trim()).filter(Boolean),size=bits.find(b=>SIZE.test(b))??null
 return {size,colour:bits.find(b=>b!==size)??null}
}
/**
 * THE SIZES ON ONE LISTING. A garment lists its sizes in one colour (the first enabled), as one listing with a size
 * choice; anything else lists its first enabled variant alone. At most 12 sizes (eBay's group is kept small and clean).
 */
export function listingVariants(vs:{id:number;title?:string;is_enabled:boolean;cost:number}[]):{id:number;size:string|null;colour:string|null;cost:number}[]{
 const on=vs.filter(v=>v.is_enabled).map(v=>({id:v.id,cost:v.cost,...optionsOf(v.title??'')}))
 if(!on.length)return []
 const sized=on.filter(v=>v.size)
 if(sized.length<2)return [on[0]!]
 const colour=sized[0]!.colour,same=sized.filter(v=>v.colour===colour),seen=new Set<string>()
 return same.filter(v=>!seen.has(v.size!)&&!!seen.add(v.size!)).slice(0,12)
}
export type AspectMeta={name:string;required:boolean;mode:'FREE_TEXT'|'SELECTION_ONLY';values:string[];multi:boolean}
/**
 * ITEM SPECIFICS for any category and any language: each required aspect is filled from what the shop knows (brand,
 * size, colour, theme, material words), else the allowed value closest to the product's words, else the first one.
 */
export function fillAspects(meta:AspectMeta[],ctx:{brand:string;size?:string|null;colour?:string|null;words:string}):Record<string,string[]>{
 const out:Record<string,string[]>={},words=ctx.words.toLowerCase()
 const pick=(m:AspectMeta,want:string|null|undefined)=>{if(!want)return null;if(m.mode==='FREE_TEXT'||!m.values.length)return want
  const w=want.toLowerCase();return m.values.find(v=>v.toLowerCase()===w)??m.values.find(v=>v.toLowerCase().includes(w)||w.includes(v.toLowerCase()))??null}
 for(const m of meta){
  const n=m.name.toLowerCase();let v:string|null=null
  if(/^(brand|marke|marque|marca)$/.test(n))v=pick(m,ctx.brand)??pick(m,'Unbranded')??pick(m,'Markenlos')
  else if(/size|größe|grösse|taille|taglia|talla/.test(n)&&!/type|typ/.test(n))v=pick(m,ctx.size)
  else if(/^(colou?r|farbe|couleur|colore)$/.test(n))v=pick(m,ctx.colour)??pick(m,'White')??pick(m,'Weiß')
  else if(/theme|thema|thème|tema/.test(n))v=pick(m,'Sports')??pick(m,'Sport')??pick(m,'Football')??pick(m,'Fußball')
  else if(/sport/.test(n))v=pick(m,'Football')??pick(m,'Fußball')??pick(m,'Soccer')
  if(!v&&m.required){
   if(m.mode==='FREE_TEXT'&&!m.values.length)v=/department|abteilung/.test(n)?'Unisex':ctx.brand
   else v=m.values.find(x=>words.includes(x.toLowerCase()))??m.values.find(x=>/unisex/i.test(x))??m.values[0]??null
  }
  if(v)out[m.name]=[v.slice(0,65)]
 }
 return out
}
/** the product-safety block every EU listing carries: the seller's own business is the maker of a print-on-demand product */
export function regulatoryOf(m:Maker){
 const company={companyName:m.name,addressLine1:m.street,city:m.city,postalCode:m.postalCode,country:m.country,email:m.email}
 return {manufacturer:company,responsiblePersons:[{...company,types:['EU_RESPONSIBLE_PERSON']}]}
}
/** "2026-12": the month the free-listing allowance counts in (Athens) */
export const monthKey=(d=new Date())=>new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',timeZone:'Europe/Athens'}).format(d).slice(0,7)
