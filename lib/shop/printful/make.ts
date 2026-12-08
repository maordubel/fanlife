import 'server-only'
import {SITE_URL} from '@/lib/brand'
import {pictureById,titleOf} from '../library'
import {usdToEur} from '../fx'
import {NOTE} from '../plan'
import {FULL_SET,findCatalog,pfPrice,pfTitle,regionFor,sortSizes} from './plan'
import {pfClient,readPf,updatePf} from './store'
import type {Printful} from './api'
import type {PfArt,PfProduct} from './types'

/**
 * MAKE A FULL-PRINT SET from one library picture: for each chosen catalogue product, every size in stock in Europe, a print
 * file for every print area (drawn by /api/shop/pf-art from the picture), the price that keeps the shop's mark-up with free
 * shipping, the product in Printful's API store, and a mock-up job. The mock-ups arrive later (finishMockups, hourly).
 */
const art=(a:PfArt,p:string,w:number,h:number)=>`${SITE_URL}/api/shop/pf-art?${new URLSearchParams({...('library' in a?{pic:a.library.id}:{src:a.file.url}),p,w:String(w),h:String(h)})}`
const label=(s:string)=>s.replace(/\s+/g,'')
async function makeOne(api:Printful,rate:number,markup:number,src:PfArt,design:string,c:{key:string;label:string;id:number;title:string},subject:string):Promise<PfProduct>{
 const now=new Date().toISOString(),id=`pf-${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`
 const base:PfProduct={id,syncId:null,catalogId:c.id,catalogTitle:c.title,title:pfTitle(design,c.label),description:`${design}, printed edge to edge on a ${c.label.toLowerCase()} — the whole picture, not a patch. ${NOTE}`,
  art:src,subject,images:[],sizes:[],priceFrom:0,cost:0,status:'making',visible:true,createdAt:now,updatedAt:now}
 try{
  const [cat,pf]=await Promise.all([api.catalogProduct(c.id),api.printfiles(c.id)])
  const eu=(v:typeof cat.variants[number])=>!v.availability_status?.length||v.availability_status.some(a=>/EU|europe/i.test(a.region)&&a.status==='in_stock')
  const vs=sortSizes(cat.variants.filter(eu).map(v=>({...v,label:label(v.size||v.name)}))).slice(0,12)
  if(!vs.length)throw new Error('Nothing of it is in stock for Europe right now.')
  const dims=new Map(pf.printfiles.map(f=>[f.printfile_id,f]))
  const filesOf=(vid:number)=>{const vp=pf.variant_printfiles.find(x=>x.variant_id===vid);if(!vp)return []
   return Object.entries(vp.placements).flatMap(([pl,fid])=>{const d=dims.get(fid);return d&&regionFor(pl)?[{type:pl,url:art(src,pl,d.width,d.height)}]:[]})}
  const ship=await api.shipping({recipient:{country_code:'DE'},items:[{variant_id:vs[0]!.id,quantity:1}],currency:'EUR'}).catch(()=>[])
  const shipCents=Math.round(Number(ship[0]?.rate??6)*100),cost=Math.max(...vs.map(v=>Math.round(Number(v.price)*100*rate)))
  const price=pfPrice(cost,shipCents,markup),files0=filesOf(vs[0]!.id)
  if(!files0.length)throw new Error('Printful named no print area for it.')
  const made=await api.createProduct({sync_product:{name:base.title,thumbnail:files0[0]!.url},sync_variants:vs.map(v=>({variant_id:v.id,retail_price:(price/100).toFixed(2),files:filesOf(v.id)}))})
  const sp=await api.product(made.id),byCat=new Map(sp.sync_variants.map(s=>[s.variant_id,s.id]))
  // the mock-ups: a middle size, front and back, the picture filling each area
  const mid=vs[Math.floor(vs.length/2)]!,vp=pf.variant_printfiles.find(x=>x.variant_id===mid.id)
  const show=Object.entries(vp?.placements??{}).filter(([pl])=>/^(front|back|default)$/.test(pl)).map(([pl,fid])=>{const d=dims.get(fid)!;return {placement:pl,image_url:art(src,pl,d.width,d.height),position:{area_width:d.width,area_height:d.height,width:d.width,height:d.height,top:0,left:0}}})
  const task=show.length?await api.createMockups(c.id,{variant_ids:[mid.id],format:'jpg',files:show}).catch(()=>null):null
  return {...base,syncId:made.id,sizes:vs.map(v=>({id:byCat.get(v.id)!,catalogId:v.id,label:v.label,price})).filter(s=>s.id),priceFrom:price,cost:cost+shipCents,mockTask:task?.task_key??null,images:[files0[0]!.url],status:task?'making':'live'}
 }catch(e){return {...base,status:'error',visible:false,error:String((e as Error).message).slice(0,300)}}
}
export async function makeSet(picId:string,keys:string[],subject='fanlife'):Promise<PfProduct[]>{
 const pic=pictureById(picId);if(!pic)throw new Error('That picture is not in the library.')
 return makeFrom({library:{id:pic.id,name:pic.name}},titleOf(pic.name),keys,subject)
}
/** a set from any picture: a library picture, or a design file the owner made in Printful */
export async function makeFrom(src:PfArt,design:string,keys:string[],subject='fanlife'):Promise<PfProduct[]>{
 const api=await pfClient(),rate=await usdToEur();if(!rate)throw new Error('The euro rate could not be read — try again in a minute (no guessed prices).')
 const d=await readPf(),chosen=findCatalog(await api.catalog(),keys);if(!chosen.length)throw new Error('None of those products is in Printful’s catalogue now.')
 const out:PfProduct[]=[]
 // one at a time with a breath between: Printful counts product creations per minute (7.12.2026: a 429 wave)
 for(const [i,c] of chosen.entries()){if(i)await new Promise(r=>setTimeout(r,2500));out.push(await makeOne(api,rate,d.settings.markup,src,design,c,subject))}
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
/**
 * THE OWNER'S OWN DESIGNS (7.12.2026: "I designed new products in Printful — bring them in, and make more inspired by them").
 * Every product in the API store that the line does not know yet comes in as it is: his sizes, his mock-ups, our price (cost
 * and parcel at the shop's mark-up, free shipping). Runs hourly, so a product he publishes there reaches the shop by itself.
 */
export async function importFromStore():Promise<PfProduct[]>{
 const api=await pfClient(),d0=await readPf(),known=new Set(d0.products.map(p=>p.syncId)),rate=await usdToEur()
 if(!rate)return []
 const list:{id:number;name:string;thumbnail_url?:string}[]=[];for(let off=0;off<1000;off+=100){const page=await api.storeProducts(off);list.push(...page);if(page.length<100)break}
 const out:PfProduct[]=[]
 for(const sp of list.filter(x=>!known.has(x.id))){
  const now=new Date().toISOString()
  try{const full=await api.product(sp.id),vs=full.sync_variants,catId=vs[0]?.product?.product_id;if(!catId||!vs.length)continue
   const cat=await api.catalogProduct(catId),costOf=new Map(cat.variants.map(v=>[v.id,Math.round(Number(v.price)*100*rate)]))
   const ship=await api.shipping({recipient:{country_code:'DE'},items:[{variant_id:vs[0]!.variant_id,quantity:1}],currency:'EUR'}).catch(()=>[])
   const shipCents=Math.round(Number(ship[0]?.rate??6)*100),cost=Math.max(...vs.map(v=>costOf.get(v.variant_id)??0)),price=pfPrice(cost,shipCents,d0.settings.markup)
   const previews=[...new Set([sp.thumbnail_url,full.sync_product.thumbnail_url,...vs.flatMap(v=>(v.files??[]).filter(f=>f.type==='preview').map(f=>f.preview_url))].filter((x):x is string=>!!x))]
   const design=(vs.flatMap(v=>v.files??[]).find(f=>f.url&&/^(front|default|outside_front|embroidery_front)/.test(f.type))??vs.flatMap(v=>v.files??[]).find(f=>f.url&&f.type!=='preview'))
   const label=(v:typeof vs[number])=>(v.size||v.name.split('/').pop()||'One size').trim().replace(/\s+/g,'')
   out.push({id:`pf-${sp.id.toString(36)}`,syncId:sp.id,catalogId:catId,catalogTitle:cat.product.title,title:sp.name.slice(0,90),
    description:`${sp.name} — a FAN LIFE original, printed edge to edge to order in Europe. ${NOTE}`,art:design?.url?{file:{url:design.url,name:sp.name}}:{file:{url:previews[0]??'',name:sp.name}},
    subject:'fanlife',images:previews.slice(0,6),sizes:sortSizes(vs.map(v=>({id:v.id,catalogId:v.variant_id,label:label(v),price}))),priceFrom:price,cost:cost+shipCents,
    status:previews.length?'live':'error',...(previews.length?{}:{error:'Printful has no mock-up for it yet.'}),visible:true,imported:true,createdAt:now,updatedAt:now})
  }catch(e){out.push({id:`pf-${sp.id.toString(36)}`,syncId:sp.id,catalogId:0,catalogTitle:'',title:sp.name,description:'',art:{file:{url:'',name:sp.name}},subject:'fanlife',images:[],sizes:[],priceFrom:0,cost:0,status:'error',visible:false,imported:true,error:String((e as Error).message).slice(0,300),createdAt:now,updatedAt:now})}
 }
 if(out.length)await updatePf(d=>{const have=new Set(d.products.map(p=>p.syncId));d.products.push(...out.filter(p=>!have.has(p.syncId)))})
 return out
}
/** MORE FROM THE OWNER'S DESIGN: the same design file on the rest of the full-print set */
export async function inspireFrom(id:string,keys:string[]):Promise<PfProduct[]>{
 const d=await readPf(),p=d.products.find(x=>x.id===id);if(!p)throw new Error('No such product.')
 if(!('file' in p.art)||!p.art.file.url)return makeSet((p.art as {library:{id:string}}).library.id,keys,p.subject)
 const have=new Set(d.products.filter(x=>x.art&&'file' in x.art&&x.art.file.url===(p.art as {file:{url:string}}).file.url).map(x=>x.catalogId)),cat=await (await pfClient()).catalog()
 const fresh=keys.filter(k=>!findCatalog(cat,[k]).some(c=>have.has(c.id)))
 return fresh.length?makeFrom(p.art,p.title.split(' · ')[0]!,fresh,p.subject):[]
}

/** a failure worth trying again by itself: Printful busy or slow, not a product it cannot make */
export const retryable=(e?:string)=>/HTTP 429|too many requests|did not answer|timeout|HTTP 5\d\d|euro rate/i.test(e||'')
/**
 * TRY THE FAILED ONES AGAIN (8.12.2026): a product that failed because Printful was busy is made again in its place, a few
 * per run (hourly, and from the desk). Given ids, those are tried whatever the failure; a product Printful cannot make stays failed.
 */
export async function retryFailed(limit=4,ids?:string[]):Promise<{tried:number;made:number}>{
 const d0=await readPf(),want=d0.products.filter(p=>p.status==='error'&&!p.imported&&(ids?ids.includes(p.id):retryable(p.error))).slice(0,limit)
 if(!want.length)return {tried:0,made:0}
 const api=await pfClient(),rate=await usdToEur();if(!rate)return {tried:0,made:0}
 const cat=await api.catalog(),fresh=new Map<string,PfProduct>()
 for(const [i,p] of want.entries()){
  const row=FULL_SET.find(r=>r.find.test(p.catalogTitle.trim()))??FULL_SET.find(r=>p.title.endsWith(` · ${r.label}`)),c=row?findCatalog(cat,[row.key])[0]:null
  if(!c)continue
  if(i)await new Promise(r=>setTimeout(r,2500))
  const made=await makeOne(api,rate,d0.settings.markup,p.art,p.title.split(' · ')[0]!,c,p.subject);fresh.set(p.id,{...made,id:p.id,createdAt:p.createdAt})
 }
 await updatePf(d=>{d.products=d.products.map(p=>fresh.get(p.id)??p)})
 return {tried:fresh.size,made:[...fresh.values()].filter(p=>p.status!=='error').length}
}
