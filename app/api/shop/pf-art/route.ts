import sharp from 'sharp'
import {original,pictureById} from '@/lib/shop/library'
import {regionFor} from '@/lib/shop/printful/plan'
import {PF_FILE} from '@/lib/shop/printful/types'
export const runtime='nodejs'
export const maxDuration=60
/**
 * A PRINT FILE FOR PRINTFUL, drawn on request: the library picture's piece for one print area (lib/shop/printful/plan →
 * regionFor), filled to the area's exact pixels. Only library pictures, only sane sizes; Printful fetches it once and keeps it.
 * GET /api/shop/pf-art?pic=<library id>|src=<a Printful file address>&p=<placement>&w=<px>&h=<px>
 */
export async function GET(r:Request){
 const u=new URL(r.url),pic=pictureById(u.searchParams.get('pic')??''),file=u.searchParams.get('src'),p=u.searchParams.get('p')??'front'
 const from=pic?original(pic.id):file&&PF_FILE.test(file)?file:null
 const w=Math.round(Number(u.searchParams.get('w'))),h=Math.round(Number(u.searchParams.get('h'))),reg=regionFor(p)
 if(!from||!reg||!(w>=50&&w<=12000&&h>=50&&h<=12000))return new Response('Not found',{status:404})
 const src=await fetch(from,{signal:AbortSignal.timeout(45e3)});if(!src.ok)return new Response('Library unavailable',{status:502})
 const buf=Buffer.from(await src.arrayBuffer()),img=sharp(buf,{limitInputPixels:3e8}).rotate(),m=await img.metadata()
 const W=m.width??1,H=m.height??1,left=Math.round(reg.x*W),top=Math.round(reg.y*H),width=Math.max(1,Math.round(reg.w*W)),height=Math.max(1,Math.round(reg.h*H))
 const out=await sharp(buf,{limitInputPixels:3e8}).rotate().extract({left,top,width:Math.min(width,W-left),height:Math.min(height,H-top)}).resize(w,h,{fit:'cover',position:'attention',kernel:'lanczos3'}).flatten({background:{r:244,g:236,b:216}}).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()
 return new Response(new Uint8Array(out),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=31536000, immutable'}})
}
