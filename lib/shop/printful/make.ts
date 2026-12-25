import 'server-only'
import {SITE_URL} from '@/lib/brand'
import {REGISTRY} from '@/lib/master/registry'
import {pictureById,titleOf} from '../library'
import {usdToEur} from '../fx'
import {NOTE} from '../plan'
import {ART_V,FULL_SET,findCatalog,mockupPictures,pfPrice,pfTitle,regionFor,sortSizes} from './plan'
import {pfClient,readPf,updatePf} from './store'
import type {Printful} from './api'
import {hasMockup,type PfArt,type PfProduct} from './types'

/**
 * MAKE A FULL-PRINT SET from one library picture: for each chosen catalogue product, every size in stock in Europe, a print
 * file for every print area (drawn by /api/shop/pf-art from the picture), the price that keeps the shop's mark-up with free
 * shipping, the product in Printful's API store, and a mock-up job. The mock-ups arrive later (finishMockups, hourly).
 */
/** how many times the hourly run starts dressing one product again before it leaves it to the desk */
export const ART_TRIES=3
/** a club's own colour (the registry's primary) dresses its sleeves and trims; FAN LIFE's own designs take the picture's */
const clubColour=(subject?:string)=>{const c=subject&&subject!=='fanlife'?REGISTRY.find(r=>r.id===subject)?.primary:null;return c&&/^#[0-9a-f]{6}$/i.test(c)?c.slice(1):null}
const art=(a:PfArt,p:string,w:number,h:number,subject?:string)=>{const c=clubColour(subject);return `${SITE_URL}/api/shop/pf-art?${new URLSearchParams({...('library' in a?{pic:a.library.id}:{src:a.file.url}),p,w:String(w),h:String(h),...(c?{c}:{}),v:String(ART_V)})}`}
const label=(s:string)=>s.replace(/\s+/g,'')
async function makeOne(api:Printful,rate:number,markup:number,src:PfArt,design:string,c:{key:string;label:string;id:number;title:string},subject:string):Promise<PfProduct>{
 const now=new Date().toISOString(),id=`pf-${Date.now().toString(36)}${Math.random().toString(36).slice(2,5)}`
 const base:PfProduct={id,syncId:null,catalogId:c.id,catalogTitle:c.title,title:pfTitle(design,c.label),description:`${design}, printed edge to edge on a ${c.label.toLowerCase()} — the whole picture, not a patch. ${NOTE}`,
  art:src,subject,images:[],sizes:[],priceFrom:0,cost:0,status:'making',visible:true,artV:ART_V,createdAt:now,updatedAt:now}
 try{
  const [cat,pf]=await Promise.all([api.catalogProduct(c.id),api.printfiles(c.id)])
  const eu=(v:typeof cat.variants[number])=>!v.availability_status?.length||v.availability_status.some(a=>/EU|europe/i.test(a.region)&&a.status==='in_stock')
  const vs=sortSizes(cat.variants.filter(eu).map(v=>({...v,label:label(v.size||v.name)}))).slice(0,12)
  if(!vs.length)throw new Error('Nothing of it is in stock for Europe right now.')
  const dims=new Map(pf.printfiles.map(f=>[f.printfile_id,f]))
  const filesOf=(vid:number)=>{const vp=pf.variant_printfiles.find(x=>x.variant_id===vid);if(!vp)return []
   return Object.entries(vp.placements).flatMap(([pl,fid])=>{const d=dims.get(fid);return d&&regionFor(pl)?[{type:pl,url:art(src,pl,d.width,d.height,subject)}]:[]})}
  const ship=await api.shipping({recipient:{country_code:'DE'},items:[{variant_id:vs[0]!.id,quantity:1}],currency:'EUR'}).catch(()=>[])
  const shipCents=Math.round(Number(ship[0]?.rate??6)*100),cost=Math.max(...vs.map(v=>Math.round(Number(v.price)*100*rate)))
  const price=pfPrice(cost,shipCents,markup),files0=filesOf(vs[0]!.id)
  if(!files0.length)throw new Error('Printful named no print area for it.')
  const made=await api.createProduct({sync_product:{name:base.title,thumbnail:files0[0]!.url},sync_variants:vs.map(v=>({variant_id:v.id,retail_price:(price/100).toFixed(2),files:filesOf(v.id)}))})
  const sp=await api.product(made.id),byCat=new Map(sp.sync_variants.map(s=>[s.variant_id,s.id]))
  const mid=vs[Math.floor(vs.length/2)]!,task=await askMockups(api,c.id,mid.id,src,pf,subject)
  // no picture until Printful's mock-ups arrive: a print file is not a product photo (8.12.2026)
  return {...base,syncId:made.id,sizes:vs.map(v=>({id:byCat.get(v.id)!,catalogId:v.id,label:v.label,price})).filter(s=>s.id),priceFrom:price,cost:cost+shipCents,mockTask:task,mockTries:1,images:[],status:'making'}
 }catch(e){return {...base,status:'error',visible:false,error:String((e as Error).message).slice(0,300)}}
}
/**
 * THE MOCK-UPS (owner, 8.12.2026: "show as many mock-ups as possible — it sells"): a middle size, every printed side, the
 * picture filling each area; Printful answers the main view of each side and its extra styles (lifestyle, folded, flat).
 */
async function askMockups(api:Printful,catalogId:number,variantId:number,src:PfArt,pf?:Awaited<ReturnType<Printful['printfiles']>>,subject?:string):Promise<string|null>{
 const files=pf??await api.printfiles(catalogId),dims=new Map(files.printfiles.map(f=>[f.printfile_id,f])),vp=files.variant_printfiles.find(x=>x.variant_id===variantId)??files.variant_printfiles[0]
 // every printed area goes into the mock-up — sleeves, collar and pocket too — so the photo shows the garment as it is printed (14.12.2026)
 const show=Object.entries(vp?.placements??{}).filter(([pl])=>!!regionFor(pl)&&!/inside/.test(pl)&&dims.has(vp!.placements[pl]!)).map(([pl,fid])=>{const d=dims.get(fid)!;return {placement:pl,image_url:art(src,pl,d.width,d.height,subject),position:{area_width:d.width,area_height:d.height,width:d.width,height:d.height,top:0,left:0}}})
 if(!show.length||!vp)return null
 return (await api.createMockups(catalogId,{variant_ids:[vp.variant_id],format:'jpg',files:show}).catch(()=>null))?.task_key??null
}
/**
 * A PRODUCT WITHOUT A MOCK-UP (8.12.2026): its task failed, came back empty, or was never asked — ask Printful again, a few
 * per run, three times at most; after that it says so and stays out of the shop.
 */
export async function remock(limit=6):Promise<number>{
 const d0=await readPf(),want=d0.products.filter(p=>p.syncId&&!p.imported&&p.status!=='error'&&!p.mockTask&&!hasMockup(p)).slice(0,limit)
 if(!want.length)return 0
 const api=await pfClient(),asked=new Map<string,string|null>()
 for(const p of want){const mid=p.sizes[Math.floor(p.sizes.length/2)];if(!mid)continue;asked.set(p.id,await askMockups(api,p.catalogId,mid.catalogId,p.art,undefined,p.subject).catch(()=>null))}
 await updatePf(d=>{for(const p of d.products){if(!asked.has(p.id))continue;const t=asked.get(p.id)!,n=(p.mockTries??0)+1;p.mockTries=n
  if(t){p.mockTask=t;p.status='making'}else if(n>=3){p.status='error';p.visible=false;p.error='Printful made no mock-up for it — remove it and make it again.'}
  p.updatedAt=new Date().toISOString()}})
 return asked.size
}
/**
 * DRESS THE PRODUCTS AGAIN (14.12.2026: sleeves left plain): every size of a product made here before the newest look gets
 * new print files for every area (sleeves and trims included), in place — its id, sizes, price and eBay listing stay — and a
 * fresh mock-up is asked; the old photos stay until the new ones arrive. A few per run (Printful counts calls per minute).
 */
export async function upgradeArt(limit=3,force=false):Promise<{done:number;failed:string[];stuck:string[]}>{
 // each product is written down before it starts and again when it is done (25.12.2026: the run went down on the third product and
 // forgot the first two, so eleven products were begun every hour and never finished); after three starts it waits for the desk
 const old=(await readPf()).products.filter(p=>p.syncId&&!p.imported&&p.status!=='error'&&(p.artV??1)<ART_V),spent=(p:PfProduct)=>(p.artTries??0)>=ART_TRIES
 const stuck=old.filter(spent).map(p=>p.title),want=[...old].filter(p=>force||!spent(p)).sort((a,b)=>(a.artTries??0)-(b.artTries??0)).slice(0,limit)
 if(!want.length)return {done:0,failed:[],stuck}
 const api=await pfClient(),failed:string[]=[];let done=0
 const note=(id:string,fn:(p:PfProduct)=>void)=>updatePf(d=>{const p=d.products.find(x=>x.id===id);if(p){fn(p);p.updatedAt=new Date().toISOString()}})
 for(const [i,p] of want.entries()){
  if(i)await new Promise(r=>setTimeout(r,2000))
  await note(p.id,x=>{x.artTries=(x.artTries??0)+1})
  try{const pf=await api.printfiles(p.catalogId),dims=new Map(pf.printfiles.map(f=>[f.printfile_id,f]))
   const sp=await api.product(p.syncId!)
   for(const v of sp.sync_variants){const vp=pf.variant_printfiles.find(x=>x.variant_id===v.variant_id);if(!vp)continue
    const files=Object.entries(vp.placements).flatMap(([pl,fid])=>{const d=dims.get(fid);return d&&regionFor(pl)?[{type:pl,url:art(p.art,pl,d.width,d.height,p.subject)}]:[]})
    if(files.length)await api.updateVariant(v.id,{files})}
   const mid=p.sizes[Math.floor(p.sizes.length/2)],t=mid?await askMockups(api,p.catalogId,mid.catalogId,p.art,pf,p.subject).catch(()=>null):null
   await note(p.id,x=>{x.artV=ART_V;delete x.artTries;if(t){x.mockTask=t;x.mockTries=0}});done++
  }catch(e){failed.push(`${p.title}: ${(e as Error).message}`.slice(0,200))}
 }
 return {done,failed,stuck}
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
 // Printful's mock-up addresses are temporary (printful-upload …/tmp/…, gone within days — 15.12.2026: most shop photos broke),
 // so each picture is copied to Printify's public image store first; a picture that cannot be kept is not shown at all
 const keepAll=await keeper()
 const tasks=new Map<string,Awaited<ReturnType<typeof api.mockups>>>()
 for(const p of d0.products.filter(x=>x.mockTask)){const t=await api.mockups(p.mockTask!).catch(()=>null);if(t&&t.status!=='pending')tasks.set(p.id,t)}
 const kept=new Map<string,{images:string[];back?:string}>()
 for(const [id,t] of tasks)if(t.status==='completed'&&t.mockups?.length){const m=mockupPictures(t.mockups),images=(await Promise.all(m.images.map(keepAll))).filter((x):x is string=>!!x),back=m.back?await keepAll(m.back):null
  kept.set(id,{images,...(back?{back}:{})})}
 await updatePf(async d=>{for(const p of d.products.filter(x=>x.mockTask&&tasks.has(x.id))){
  const m=kept.get(p.id);if(m?.images.length){p.images=m.images;if(m.back)p.back=m.back}
  // live only with a real picture; otherwise the next run asks again (remock)
  p.mockTask=null;p.status=hasMockup(p)?'live':'making';p.updatedAt=new Date().toISOString();n++}})
 return n
}
/** a temporary Printful address (mock-ups): it expires, so it is never stored as a shop photo */
export const isTemporary=(u:string)=>/printful-upload\.s3[^/]*\.amazonaws\.com\/tmp\//i.test(u)
/** copies a temporary picture to Printify's public image store and answers the permanent address (or null) */
async function keeper():Promise<(u:string)=>Promise<string|null>>{
 const pfy=await (await import('@/lib/shop/build')).client().catch(()=>null)
 return async u=>{if(!isTemporary(u))return u;if(!pfy)return null
  try{const name=(u.split('/').pop()||'mockup.jpg').replace(/[^A-Za-z0-9._-]+/g,'-').slice(-80);const up=await pfy.uploadUrl(name,u);return /^https:\/\//.test(up.preview_url)?up.preview_url:null}catch{return null}}
}
/**
 * THE BROKEN PHOTOS (15.12.2026): products whose photos are temporary addresses that have already expired are asked for new
 * mock-ups (kept permanently this time); until they arrive they leave the shelf, so a visitor never meets an empty frame.
 */
export async function healPhotos(limit=8):Promise<number>{
 const d0=await readPf(),sick=d0.products.filter(p=>p.syncId&&!p.imported&&!p.mockTask&&p.sizes.length&&[...p.images,...(p.back?[p.back]:[])].some(isTemporary)).slice(0,limit)
 if(!sick.length)return 0
 const api=await pfClient(),asked=new Map<string,string|null>()
 for(const p of sick){const mid=p.sizes[Math.floor(p.sizes.length/2)];asked.set(p.id,mid?await askMockups(api,p.catalogId,mid.catalogId,p.art,undefined,p.subject).catch(()=>null):null)}
 await updatePf(d=>{for(const p of d.products){if(!asked.has(p.id))continue;p.images=p.images.filter(u=>!isTemporary(u));if(p.back&&isTemporary(p.back))delete p.back
  const t=asked.get(p.id);if(t){p.mockTask=t;p.mockTries=0};if(!hasMockup(p))p.status='making';p.updatedAt=new Date().toISOString()}})
 return sick.length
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
