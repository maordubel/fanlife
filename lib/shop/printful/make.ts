import 'server-only'
import {SITE_URL} from '@/lib/brand'
import {pictureById,titleOf} from '../library'
import {usdToEur} from '../fx'
import {NOTE} from '../plan'
import {findCatalog,pfPrice,pfTitle,regionFor,sortSizes} from './plan'
import {pfClient,readPf,updatePf} from './store'
import type {Printful} from './api'
import type {PfProduct} from './types'

/**
 * MAKE A FULL-PRINT SET from one library picture: for each chosen catalogue product, every size in stock in Europe, a print
 * file for every print area (drawn by /api/shop/pf-art from the picture), the price that keeps the shop's mark-up with free
 * shipping, the product in Printful's API store, and a mock-up job. The mock-ups arrive later (finishMockups, hourly).
 */
const art=(pic:string,p:string,w:number,h:number)=>`${SITE_URL}/api/shop/pf-art?${new URLSearchParams({pic,p,w:String(w),h:String(h)})}`
const label=(s:string)=>s.replace(/\s+/g,'')
async function makeOne(api:Printful,rate:number,markup:number,picId:string,design:string,c:{key:string;label:string;id:number;title:string},subject:string):Promise<PfProduct>{
 const now=new Date().toISOString(),id=`pf-${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`
 const base:PfProduct={id,syncId:null,catalogId:c.id,catalogTitle:c.title,title:pfTitle(design,c.label),description:`${design}, printed edge to edge on a ${c.label.toLowerCase()} — the whole picture, not a patch. ${NOTE}`,
  art:{library:{id:picId,name:design}},subject,images:[],sizes:[],priceFrom:0,cost:0,status:'making',visible:true,createdAt:now,updatedAt:now}
 try{
  const [cat,pf]=await Promise.all([api.catalogProduct(c.id),api.printfiles(c.id)])
  const eu=(v:typeof cat.variants[number])=>!v.availability_status?.length||v.availability_status.some(a=>/EU|europe/i.test(a.region)&&a.status==='in_stock')
  const vs=sortSizes(cat.variants.filter(eu).map(v=>({...v,label:label(v.size||v.name)}))).slice(0,12)
  if(!vs.length)throw new Error('Nothing of it is in stock for Europe right now.')
  const dims=new Map(pf.printfiles.map(f=>[f.printfile_id,f]))
  const filesOf=(vid:number)=>{const vp=pf.variant_printfiles.find(x=>x.variant_id===vid);if(!vp)return []
   return Object.entries(vp.placements).flatMap(([pl,fid])=>{const d=dims.get(fid);return d&&regionFor(pl)?[{type:pl,url:art(picId,pl,d.width,d.height)}]:[]})}
  const ship=await api.shipping({recipient:{country_code:'DE'},items:[{variant_id:vs[0]!.id,quantity:1}],currency:'EUR'}).catch(()=>[])
  const shipCents=Math.round(Number(ship[0]?.rate??6)*100),cost=Math.max(...vs.map(v=>Math.round(Number(v.price)*100*rate)))
  const price=pfPrice(cost,shipCents,markup),files0=filesOf(vs[0]!.id)
  if(!files0.length)throw new Error('Printful named no print area for it.')
  const made=await api.createProduct({sync_product:{name:base.title,thumbnail:files0[0]!.url},sync_variants:vs.map(v=>({variant_id:v.id,retail_price:(price/100).toFixed(2),files:filesOf(v.id)}))})
  const sp=await api.product(made.id),byCat=new Map(sp.sync_variants.map(s=>[s.variant_id,s.id]))
  // the mock-ups: a middle size, front and back, the picture filling each area
  const mid=vs[Math.floor(vs.length/2)]!,vp=pf.variant_printfiles.find(x=>x.variant_id===mid.id)
  const show=Object.entries(vp?.placements??{}).filter(([pl])=>/^(front|back|default)$/.test(pl)).map(([pl,fid])=>{const d=dims.get(fid)!;return {placement:pl,image_url:art(picId,pl,d.width,d.height),position:{area_width:d.width,area_height:d.height,width:d.width,height:d.height,top:0,left:0}}})
  const task=show.length?await api.createMockups(c.id,{variant_ids:[mid.id],format:'jpg',files:show}).catch(()=>null):null
  return {...base,syncId:made.id,sizes:vs.map(v=>({id:byCat.get(v.id)!,catalogId:v.id,label:v.label,price})).filter(s=>s.id),priceFrom:price,cost:cost+shipCents,mockTask:task?.task_key??null,images:[files0[0]!.url],status:task?'making':'live'}
 }catch(e){return {...base,status:'error',visible:false,error:String((e as Error).message).slice(0,300)}}
}
export async function makeSet(picId:string,keys:string[],subject='fanlife'):Promise<PfProduct[]>{
 const pic=pictureById(picId);if(!pic)throw new Error('That picture is not in the library.')
 const api=await pfClient(),rate=await usdToEur();if(!rate)throw new Error('The euro rate could not be read — try again in a minute (no guessed prices).')
 const d=await readPf(),chosen=findCatalog(await api.catalog(),keys);if(!chosen.length)throw new Error('None of those products is in Printful’s catalogue now.')
 const design=titleOf(pic.name),out:PfProduct[]=[]
 for(const c of chosen)out.push(await makeOne(api,rate,d.settings.markup,picId,design,c,subject))
 await updatePf(x=>{x.products.push(...out)})
 return out
}
/** the mock-ups that finished: the product shows them and goes live (hourly, and from the desk) */
export async function finishMockups():Promise<number>{
 const d0=await readPf();if(!d0.products.some(p=>p.mockTask))return 0
 const api=await pfClient();let n=0
 await updatePf(async d=>{for(const p of d.products.filter(x=>x.mockTask)){
  const t=await api.mockups(p.mockTask!).catch(()=>null);if(!t||t.status==='pending')continue
  if(t.status==='completed'&&t.mockups?.length){const front=t.mockups.find(m=>m.placement!=='back')??t.mockups[0]!,back=t.mockups.find(m=>m.placement==='back')
   p.images=[front.mockup_url,...(front.extra??[]).map(x=>x.url)].slice(0,6);if(back)p.back=back.mockup_url}
  p.mockTask=null;p.status='live';p.updatedAt=new Date().toISOString();n++}})
 return n
}
