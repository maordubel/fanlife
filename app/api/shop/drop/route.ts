import {NextResponse} from 'next/server'
import {timingSafeEqual} from 'node:crypto'
import {fileArea} from '@/lib/master/files'
import {client as printifyClient} from '@/lib/shop/build'
export const runtime='nodejs'
export const maxDuration=120
/**
 * THE DESIGN DROP (7.12.2026): a picture made in the owner's Google Flow is handed to the shop straight from the Flow page,
 * which cannot reach our signed-in desk (another site). A one-time key the desk issued for two hours lets one page send
 * pictures here; each is kept at Printify's image store (public, free) and its address is answered. Only Flow's own site
 * may call, only with the key, only pictures.
 */
const ORIGIN='https://flow.google.com',secret=fileArea('shop-secret')
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'}
export async function OPTIONS(){return new Response(null,{status:204,headers:cors})}
export async function POST(r:Request){
 const json=(d:unknown,s=200)=>NextResponse.json(d,{status:s,headers:{...cors,'Cache-Control':'no-store'}})
 if(r.headers.get('origin')!==ORIGIN)return json({error:'Refused.'},403)
 const k=new URL(r.url).searchParams.get('key')??'',kept=await secret.readJson<{key?:string;until?:string}>('drop.json',{})
 const ok=!!kept.key&&!!kept.until&&Date.parse(kept.until)>Date.now()&&k.length===kept.key.length&&timingSafeEqual(Buffer.from(k),Buffer.from(kept.key))
 if(!ok)return json({error:'The key is missing or out of date.'},401)
 const b=await r.json().catch(()=>({})) as {name?:string;data?:string}
 const data=String(b.data??'').replace(/^data:image\/(png|jpe?g|webp);base64,/,'')
 if(!/^[A-Za-z0-9+/=]{1000,}$/.test(data.slice(0,4000))||data.length>30e6)return json({error:'Not a picture.'},400)
 const name=`${String(b.name??'design').replace(/[^A-Za-z0-9-]+/g,'-').slice(0,60)}.jpg`
 const up=await (await printifyClient()).upload(name,data)
 return json({url:up.preview_url,width:up.width,height:up.height})
}
