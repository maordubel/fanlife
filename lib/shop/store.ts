import 'server-only'
import {fileArea} from '@/lib/master/files'
import {nextSale,isActive,type Sale} from './sales'
import {EMPTY_SHOP,isPublic,toPublic,type PublicProduct,type ShopDoc} from './types'

const area=fileArea('shop'),FILE='shop.json',secret=fileArea('shop-secret'),KEY='printify.json'
const clean=(d:Partial<ShopDoc>|null):ShopDoc=>({v:1,settings:{...EMPTY_SHOP.settings,...(d?.settings??{})},products:Array.isArray(d?.products)?d!.products:[],audit:(d?.audit??[]).slice(-80),...(d?.health?{health:d.health}:{}),...(d?.doctor?{doctor:d.doctor}:{})})
/** A store that refuses is an empty, closed shop — the shop never closes another screen (rule 105). */
/** Always a fresh read: the desk must see its own save at once (the store's read cache answered a stale copy, 12.11.2026); the public page has its own one-minute memory below. */
export async function readShop():Promise<ShopDoc>{try{return await readShopStrict()}catch{return EMPTY_SHOP}}
/** the shop as stored, or a thrown error when the store cannot be read (the public page then keeps its last good copy) */
export async function readShopStrict():Promise<ShopDoc>{const r=await area.read(FILE,true);return clean(r?JSON.parse(r.text) as Partial<ShopDoc>:null)}
export async function updateShop(by:string,what:string,fn:(d:ShopDoc)=>ShopDoc|void|Promise<ShopDoc|void>):Promise<ShopDoc>{
 forgetPublicShop()
 try{return await area.update<ShopDoc>(FILE,EMPTY_SHOP,async cur=>{const d=clean(structuredClone(cur)),next=(await fn(d))||d
  return {...next,audit:what?[...next.audit,{at:new Date().toISOString(),by,what:what.slice(0,160)}].slice(-80):next.audit}})
 }finally{forgetPublicShop()} // a visitor who read while it was being written does not leave the old shelf behind
}
/** what /shop shows: nothing unless the owner opened the shop */
export type PublicSale={id:string;label:string;percent:number;until:string|null;scope:Sale['scope']}
type Public={open:boolean;popupUrl:string;promo:ShopDoc['settings']['promo'];products:PublicProduct[];sales:PublicSale[];/** the sale announced before it starts (lib/shop/sales.ts → nextSale) */next:(PublicSale&{starts:string})|null;promoters:{ribbon:string|null;freeShipOver:number|null;featured:string[]}}
/** One memory for the whole server (globalThis: Next gives every route its own copy of this module, so the desk's save must reach the pages') */
const mem=((globalThis as {__publicShop?:{kept:{at:number;value:Public}|null;asking:Promise<Public>|null;round:number}}).__publicShop??={kept:null,asking:null,round:0})
/**
 * Read at most once in five minutes per server: every page's menu asks, and the answer changes only when the owner saves (which
 * forgets it) or a sale starts or ends. Screens rendered together share one read (24.12.2026: five to eight at a time each took their own
 * 400 KB, 3,800 times a day, more than Supabase's free month of traffic).
 */
export async function publicShop():Promise<Public>{
 if(mem.kept&&Date.now()-mem.kept.at<300e3)return mem.kept.value
 if(!mem.asking){const p=readPublicShop(mem.round).finally(()=>{if(mem.asking===p)mem.asking=null});mem.asking=p}
 return mem.asking
}
async function readPublicShop(round:number):Promise<Public>{
 // a failed read never shows the shop as closed (15.12.2026: visitors met "opening soon" while it was open): the last good copy
 // answers and the next visitor tries again; only a server that never read it falls back to the empty shop
 let d:ShopDoc;try{d=await readShopStrict()}catch{if(mem.kept)return mem.kept.value;d=await readShop()}
 const {usdToEur,eurGuide}=await import('./fx'),rate=d.settings.open?await usdToEur():null
 // a store-wide sale the owner runs in Printify: shown only while it is on, at the same percentage (the checkout applies it)
 const pr=d.settings.promo,on=!!pr&&pr.percent>0&&(!pr.until||Date.parse(pr.until)>Date.now()),promo=on?pr!:null
 const sales:PublicSale[]=(d.settings.sales??[]).filter(x=>isActive(x)).map(x=>({id:x.id,label:x.label,percent:x.percent,until:x.until,scope:x.scope})),pm=d.settings.promoters,soon=nextSale(d.settings.sales)
 // the store's own address (14.11.2026: shop.fanlife.dubelteam.com): every checkout link goes through it, so the buyer stays on our domain to the end
 const own=/^https:\/\/(?![^/]*printify\.me)[^/]+/i.exec(d.settings.popupUrl||'')?.[0]??null,onOwn=(u:string)=>own?u.replace(/^https:\/\/[^/]+\.printify\.me/i,own):u
 // the Printify line and the Printful line (7.12.2026) on the same shelves: Printful's full-print products are bought on our own checkout
 const {readPf}=await import('./printful/store'),{toPublicPf}=await import('./printful/public'),{hasMockup}=await import('./printful/types'),pf=await readPf().catch(()=>null)
 const pfPublic=d.settings.open&&pf?.settings.on?pf.products.filter(p=>p.status==='live'&&p.visible&&hasMockup(p)&&p.sizes.length).map(p=>toPublicPf(p,d.settings.sales)):[]
 const value={open:d.settings.open,popupUrl:d.settings.popupUrl,promo,products:d.settings.open?[...pfPublic,...d.products.filter(isPublic).map(toPublic).map(p=>{
  const now=promo?Math.round(p.priceFrom*(1-promo.percent/100)):p.priceFrom
  return {...p,url:onOwn(p.url),...(promo?{was:p.was??p.priceFrom,priceFrom:now}:{}),...(p.sale&&!sales.some(x=>x.id===p.sale)?{sale:null}:{}),eur:p.currency==='USD'?eurGuide(now,rate):null}})]:[],
  sales,next:d.settings.open&&soon?{id:soon.id,label:soon.label,percent:soon.percent,until:soon.until,scope:soon.scope,starts:soon.starts!}:null,promoters:{ribbon:pm?.ribbon||null,freeShipOver:pm?.freeShipOver??null,featured:pm?.featured??[]}}
 if(round===mem.round)mem.kept={at:Date.now(),value} // a read begun before the owner's save is not kept
 return value
}
/** while the tab bar streams in, it shows the Shop as this instance last saw it — open by default, so the tab never
 * blinks out on a slow first read (owner, 18.11.2026: "the shop button disappeared from the phone menu") */
export const shopLastKnown=()=>mem.kept?mem.kept.value.open&&mem.kept.value.products.length>0:true
/** after the desk changes what the public sees: the next visitor reads fresh */
export function forgetPublicShop(){mem.kept=null;mem.asking=null;mem.round++}
/** The Printify token: the environment first, else the server-only file the owner saved from the desk. Never sent to a browser. */
export async function printifyToken():Promise<string|null>{
 if(process.env.PRINTIFY_API_TOKEN)return process.env.PRINTIFY_API_TOKEN
 try{const r=await secret.read(KEY,true);return r?(JSON.parse(r.text) as {token?:string}).token||null:null}catch{return null}
}
export async function saveToken(token:string){await secret.update<{token:string;at:string}>(KEY,{token:'',at:''},()=>({token,at:new Date().toISOString()}))}
