import 'server-only'
import {fileArea} from '@/lib/master/files'
import {printful} from './api'
import {EMPTY_PF,type PfDoc} from './types'

const area=fileArea('shop'),FILE='printful.json',secret=fileArea('shop-secret'),KEY='printful.json'
const clean=(d:Partial<PfDoc>|null):PfDoc=>({...EMPTY_PF,...(d??{}),v:1,settings:{...EMPTY_PF.settings,...(d?.settings??{})},products:Array.isArray(d?.products)?d!.products:[],orders:(Array.isArray(d?.orders)?d!.orders:[]).slice(-500)})
/** a store that refuses reads as an empty line (rule 105) */
export async function readPf():Promise<PfDoc>{try{const r=await area.read(FILE,true);return clean(r?JSON.parse(r.text) as Partial<PfDoc>:null)}catch{return EMPTY_PF}}
export async function updatePf(fn:(d:PfDoc)=>PfDoc|void|Promise<PfDoc|void>):Promise<PfDoc>{return area.update<PfDoc>(FILE,EMPTY_PF,async cur=>{const d=clean(structuredClone(cur));return (await fn(d))||d})}
/** the token: the environment first, else the file the desk saved. Never sent to a browser. */
export async function pfToken():Promise<string|null>{
 if(process.env.PRINTFUL_API_TOKEN)return process.env.PRINTFUL_API_TOKEN
 try{const r=await secret.read(KEY,true);return r?(JSON.parse(r.text) as {token?:string}).token||null:null}catch{return null}
}
export async function savePfToken(token:string){await secret.update<{token:string;at:string}>(KEY,{token:'',at:''},()=>({token,at:new Date().toISOString()}))}
/** the signed-in client for the API store, found by name ("FAN LIFE Site") the first time */
export async function pfClient(){
 const t=await pfToken();if(!t)throw new Error('Printful is not connected yet. Save the token in Shop → Printful.')
 let d=await readPf()
 if(!d.settings.storeId){const all=await printful(t).stores(),api=(x:{type:string})=>/api|manual|native/i.test(x.type)
  // the API store: by its name first ("FAN LIFE Site"), else the one store that is not a marketplace's
  const s=all.find(x=>/site/i.test(x.name)&&!/ebay|etsy|shopify|amazon/i.test(x.type))??all.find(api)
  if(!s)throw new Error(`Printful has no “Manual order / API” store yet (stores: ${all.map(x=>`${x.name} · ${x.type}`).join(', ')}).`);d=await updatePf(x=>{x.settings.storeId=s.id})}
 return printful(t,d.settings.storeId)
}
