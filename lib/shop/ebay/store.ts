import 'server-only'
import {fileArea} from '@/lib/master/files'
import {ebay,type Keys} from './api'
import {EMPTY_EBAY,type EbayDoc} from './types'

const area=fileArea('shop'),FILE='ebay.json',secret=fileArea('shop-secret'),KEY='ebay.json'
const clean=(d:Partial<EbayDoc>|null):EbayDoc=>({...EMPTY_EBAY,...(d??{}),v:1,settings:{...EMPTY_EBAY.settings,...(d?.settings??{}),policies:{...EMPTY_EBAY.settings.policies,...(d?.settings?.policies??{})}},
 listings:Array.isArray(d?.listings)?d!.listings:[],items:Array.isArray(d?.items)?d!.items:[],orders:(Array.isArray(d?.orders)?d!.orders:[]).slice(-300),runs:(d?.runs??[]).slice(-30),month:d?.month??{key:'',made:0}})
/** a store that refuses is an empty, switched-off channel (rule 105) */
export async function readEbay():Promise<EbayDoc>{try{const r=await area.read(FILE,true);return clean(r?JSON.parse(r.text) as Partial<EbayDoc>:null)}catch{return EMPTY_EBAY}}
export async function updateEbay(fn:(d:EbayDoc)=>EbayDoc|void|Promise<EbayDoc|void>):Promise<EbayDoc>{
 return area.update<EbayDoc>(FILE,EMPTY_EBAY,async cur=>{const d=clean(structuredClone(cur));return (await fn(d))||d})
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
