import sharp from 'sharp'
import {original,pictureById} from '@/lib/shop/library'
import {pickColours,regionFor,styleFor,type ArtStyle} from '@/lib/shop/printful/plan'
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
 * memory — one drawing runs at a time (25.12.2026: two of them peak at 1.0–1.3 GB
 * beside the site in a 2 GB server, and the hourly run went down with it), and each picture is fetched once. Memory stays bounded (a few recent files).
 */
const FILES=new Map<string,Promise<Buffer>>(),SOURCES=new Map<string,Promise<Buffer>>()
const keep=<T,>(m:Map<string,T>,k:string,v:T,max:number)=>{m.delete(k);m.set(k,v);while(m.size>max)m.delete(m.keys().next().value!);return v}
let running=0;const waiting:(()=>void)[]=[]
async function slot<T>(fn:()=>Promise<T>):Promise<T>{
 if(running>=1)await new Promise<void>(r=>waiting.push(r))
 running++;try{return await fn()}finally{running--;waiting.shift()?.()}
}
const source=(from:string)=>SOURCES.get(from)??keep(SOURCES,from,fetch(from,{signal:AbortSignal.timeout(45e3)}).then(async r=>{if(!r.ok)throw new Error('source');return Buffer.from(await r.arrayBuffer())}).catch(e=>{SOURCES.delete(from);throw e}),3)
const hex=(c:[number,number,number])=>`rgb(${c.map(v=>Math.round(v)).join(',')})`
/** the picture's two dressing colours, from a 12×12 thumbnail */
async function coloursOf(buf:Buffer){const raw=await sharp(buf,{limitInputPixels:3e8}).rotate().resize(12,12,{fit:'fill'}).removeAlpha().raw().toBuffer()
 const px:[number,number,number][]=[];for(let i=0;i<raw.length;i+=3)px.push([raw[i]!,raw[i+1]!,raw[i+2]!]);return pickColours(px)}
/** jersey cuff stripes along the hem (the bottom of a Printful sleeve piece): a colour band, a cream pin, a second colour band */
const cuff=(w:number,h:number,a:string,b:string)=>{const u=h/100,dot=Math.max(10,Math.round(w/85))
 return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><pattern id="d" width="${dot}" height="${dot}" patternUnits="userSpaceOnUse"><circle cx="${dot/2}" cy="${dot/2}" r="${dot*.19}" fill="rgb(21,19,15)" opacity=".22"/></pattern></defs><rect width="${w}" height="${h-15*u}" fill="url(#d)"/><rect y="${h-15*u}" width="${w}" height="${15*u}" fill="${a}"/><rect y="${h-11*u}" width="${w}" height="${2.2*u}" fill="rgb(244,236,216)"/><rect y="${h-7.4*u}" width="${w}" height="${3.4*u}" fill="${b}"/><rect y="${h-3.2*u}" width="${w}" height="${1.4*u}" fill="rgb(244,236,216)"/></svg>`)}
const trim=(w:number,h:number,a:string)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${a}"/><rect y="${h*.44}" width="${w}" height="${Math.max(2,h*.12)}" fill="rgb(244,236,216)"/></svg>`)
async function draw(from:string,reg:{x:number;y:number;w:number;h:number},w:number,h:number,style:ArtStyle,club:[number,number,number]|null):Promise<Buffer>{
 const buf=await source(from)
 return slot(async()=>{
  const out=(img:sharp.Sharp)=>img.flatten({background:{r:244,g:236,b:216}}).jpeg({quality:90,chromaSubsampling:'4:4:4',mozjpeg:false}).toBuffer()
  if(style==='trim'){const a=club??(await coloursOf(buf)).a;return out(sharp(trim(w,h,hex(a))))}
  const m=await sharp(buf,{limitInputPixels:3e8}).rotate().metadata()
  const W=m.width??1,H=m.height??1,left=Math.round(reg.x*W),top=Math.round(reg.y*H),width=Math.max(1,Math.round(reg.w*W)),height=Math.max(1,Math.round(reg.h*H))
  const piece=sharp(buf,{limitInputPixels:3e8}).rotate().extract({left,top,width:Math.min(width,W-left),height:Math.min(height,H-top)}).resize(w,h,{fit:'cover',position:'attention',kernel:'lanczos3'})
  if(style!=='sleeve')return out(piece)
  // the sleeve: the whole scene as a duotone (ink → the strongest colour), its left or right side, under the dots and the cuff
  const picked=await coloursOf(buf),a:[number,number,number]=club??picked.a,far=(x:[number,number,number])=>Math.hypot(x[0]-a[0],x[1]-a[1],x[2]-a[2]),b=club?[picked.a,picked.b].find(x=>far(x)>90)??([244,236,216] as [number,number,number]):picked.b,ink=[21,19,15],g=await sharp(buf,{limitInputPixels:3e8}).rotate().resize(w,h,{fit:'cover',position:reg.x<.5?'left':'right'}).greyscale().linear(1.15,-10).raw().toBuffer()
  const lut=[0,1,2].map(c=>Uint8Array.from({length:256},(_,v)=>Math.round(ink[c]!+(a[c]!-ink[c]!)*Math.min(1,v/200)))),o=Buffer.alloc(w*h*3)
  for(let i=0,j=0;i<g.length;i++,j+=3){o[j]=lut[0]![g[i]!]!;o[j+1]=lut[1]![g[i]!]!;o[j+2]=lut[2]![g[i]!]!}
  return out(sharp(o,{raw:{width:w,height:h,channels:3}}).composite([{input:cuff(w,h,hex(a),hex(b)),top:0,left:0}]))})
}
export async function GET(r:Request){
 const u=new URL(r.url),pic=pictureById(u.searchParams.get('pic')??''),file=u.searchParams.get('src'),p=u.searchParams.get('p')??'front'
 const from=pic?original(pic.id):file&&PF_FILE.test(file)?file:null
 const w=Math.round(Number(u.searchParams.get('w'))),h=Math.round(Number(u.searchParams.get('h'))),reg=regionFor(p)
 if(!from||!reg||!(w>=50&&w<=12000&&h>=50&&h<=12000))return new Response('Not found',{status:404})
 const style=styleFor(p),cs=/^[0-9a-f]{6}$/i.exec(u.searchParams.get('c')??'')?.[0],club:[number,number,number]|null=cs?[0,2,4].map(i=>parseInt(cs.slice(i,i+2),16)) as [number,number,number]:null,key=`${from}|${JSON.stringify(reg)}|${w}x${h}|${style}|${cs??''}`
 try{const out=await (FILES.get(key)??keep(FILES,key,draw(from,reg,w,h,style,club).catch(e=>{FILES.delete(key);throw e}),8))
  return new Response(new Uint8Array(out),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=31536000, immutable'}})}
 catch{return new Response('Library unavailable',{status:502})}
}
