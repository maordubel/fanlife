import sharp from 'sharp'
import {original,pictureById} from '@/lib/shop/library'
import {regionFor} from '@/lib/shop/printful/plan'
import {PF_FILE} from '@/lib/shop/printful/types'
export const runtime='nodejs'
export const maxDuration=60
/**
 * A PRINT FILE FOR PRINTFUL, drawn on request: the picture's piece for one print area (lib/shop/printful/plan → regionFor),
 * filled to the area's exact pixels. Only library pictures and the shop's own stored designs, only sane sizes.
 * GET /api/shop/pf-art?pic=<library id>|src=<a stored design address>&p=<placement>&w=<px>&h=<px>
 *
 * UNDER LOAD (8.12.2026: a set of eight products sent Printful to fetch ~200 files at once and the one small server answered
 * 503 to everyone): every file is drawn once — the same address asked again waits for the same drawing and is answered from
 * memory — at most two drawings run at a time, and each picture is fetched once. Memory stays bounded (a few recent files).
 */
const FILES=new Map<string,Promise<Buffer>>(),SOURCES=new Map<string,Promise<Buffer>>()
const keep=<T,>(m:Map<string,T>,k:string,v:T,max:number)=>{m.delete(k);m.set(k,v);while(m.size>max)m.delete(m.keys().next().value!);return v}
let running=0;const waiting:(()=>void)[]=[]
async function slot<T>(fn:()=>Promise<T>):Promise<T>{
 if(running>=2)await new Promise<void>(r=>waiting.push(r))
 running++;try{return await fn()}finally{running--;waiting.shift()?.()}
}
const source=(from:string)=>SOURCES.get(from)??keep(SOURCES,from,fetch(from,{signal:AbortSignal.timeout(45e3)}).then(async r=>{if(!r.ok)throw new Error('source');return Buffer.from(await r.arrayBuffer())}).catch(e=>{SOURCES.delete(from);throw e}),3)
async function draw(from:string,reg:{x:number;y:number;w:number;h:number},w:number,h:number):Promise<Buffer>{
 const buf=await source(from)
 return slot(async()=>{const m=await sharp(buf,{limitInputPixels:3e8}).rotate().metadata()
  const W=m.width??1,H=m.height??1,left=Math.round(reg.x*W),top=Math.round(reg.y*H),width=Math.max(1,Math.round(reg.w*W)),height=Math.max(1,Math.round(reg.h*H))
  return sharp(buf,{limitInputPixels:3e8}).rotate().extract({left,top,width:Math.min(width,W-left),height:Math.min(height,H-top)}).resize(w,h,{fit:'cover',position:'attention',kernel:'lanczos3'}).flatten({background:{r:244,g:236,b:216}}).jpeg({quality:90,chromaSubsampling:'4:4:4',mozjpeg:false}).toBuffer()})
}
export async function GET(r:Request){
 const u=new URL(r.url),pic=pictureById(u.searchParams.get('pic')??''),file=u.searchParams.get('src'),p=u.searchParams.get('p')??'front'
 const from=pic?original(pic.id):file&&PF_FILE.test(file)?file:null
 const w=Math.round(Number(u.searchParams.get('w'))),h=Math.round(Number(u.searchParams.get('h'))),reg=regionFor(p)
 if(!from||!reg||!(w>=50&&w<=12000&&h>=50&&h<=12000))return new Response('Not found',{status:404})
 const key=`${from}|${JSON.stringify(reg)}|${w}x${h}`
 try{const out=await (FILES.get(key)??keep(FILES,key,draw(from,reg,w,h).catch(e=>{FILES.delete(key);throw e}),8))
  return new Response(new Uint8Array(out),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=31536000, immutable'}})}
 catch{return new Response('Library unavailable',{status:502})}
}
