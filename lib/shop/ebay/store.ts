import 'server-only'
import {createHash} from 'node:crypto'
import {writeFile} from 'node:fs/promises'
import {fileArea} from '@/lib/master/files'
import {ebay,type Keys} from './api'
import {EMPTY_EBAY,type EbayDoc} from './types'

const area=fileArea('shop'),FILE='ebay.json',secret=fileArea('shop-secret'),KEY='ebay.json'
const clean=(d:Partial<EbayDoc>|null):EbayDoc=>({...EMPTY_EBAY,...(d??{}),v:1,settings:{...EMPTY_EBAY.settings,...(d?.settings??{}),policies:{...EMPTY_EBAY.settings.policies,...(d?.settings?.policies??{})}},
 listings:Array.isArray(d?.listings)?d!.listings:[],items:Array.isArray(d?.items)?d!.items:[],orders:(Array.isArray(d?.orders)?d!.orders:[]).slice(-300),runs:(d?.runs??[]).slice(-30),month:d?.month??{key:'',made:0}})
/** a store that refuses is an empty, switched-off channel (rule 105) */
export async function readEbay():Promise<EbayDoc>{try{const r=await area.read(FILE,true);return clean(r?JSON.parse(r.text) as Partial<EbayDoc>:null)}catch{return EMPTY_EBAY}}
export async function updateEbay(fn:(d:EbayDoc)=>EbayDoc|void|Promise<EbayDoc|void>):Promise<EbayDoc>{
 const d=await area.update<EbayDoc>(FILE,EMPTY_EBAY,async cur=>{const d=clean(structuredClone(cur));return (await fn(d))||d})
 await remember(d);return d
}
/** the buyers of our own orders, remembered for ten minutes and after every save (the server is one instance): eBay asks 1,900 times a day */
const known=((globalThis as {__ebayBuyers?:{at:number;buyers:Set<string>}}).__ebayBuyers??={at:0,buyers:new Set()})
/** the front door reads the same list, hashed, and answers a stranger's notice without waking Next (deploy/space/proxy.mjs → EBAY_FILE) */
async function remember(d:EbayDoc){
 known.at=Date.now();known.buyers=new Set(d.orders.map(o=>o.buyer))
 if(process.env.APP_SHA)await writeFile('/tmp/fl-ebay-buyers.json',JSON.stringify([...known.buyers].map(b=>createHash('sha256').update(b).digest('hex')))).catch(()=>{})
}
export async function isOurBuyer(who:string[]):Promise<boolean>{
 if(Date.now()-known.at>600e3){const r=await area.read(FILE,true);await remember(clean(r?JSON.parse(r.text) as Partial<EbayDoc>:null))}
 return who.some(w=>known.buyers.has(w))
}
/** the application keys and the seller's refresh token: server-only, never sent to a browser */
type Secret={keys?:Keys;refresh?:string;refreshUntil?:string;user?:string;nonce?:string;at?:string}
export async function ebaySecret():Promise<Secret>{
 const env=process.env.EBAY_CLIENT_ID&&process.env.EBAY_CLIENT_SECRET&&process.env.EBAY_RU_NAME?{clientId:process.env.EBAY_CLIENT_ID,clientSecret:process.env.EBAY_CLIENT_SECRET,ruName:process.env.EBAY_RU_NAME}:undefined
 let file:Secret={};try{const r=await secret.read(KEY,true);file=r?JSON.parse(r.text) as Secret:{}}catch{/* none yet */}
 return {...file,...(env?{keys:env}:{}),...(process.env.EBAY_REFRESH_TOKEN?{refresh:process.env.EBAY_REFRESH_TOKEN}:{})}
}
export async function saveEbaySecret(patch:Partial<Secret>){await secret.update<Secret>(KEY,{},cur=>({...cur,...patch,at:new Date().toISOString()}))}
/** the signed-in client, or null while eBay is not connected */
export async function ebayClient(mp:EbayDoc['settings']['marketplace']){const s=await ebaySecret();return s.keys&&s.refresh?ebay(s.keys,s.refresh,mp):null}
