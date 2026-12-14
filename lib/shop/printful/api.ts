import 'server-only'
/**
 * Printful's API v1 (developers.printful.com/docs), spoken to directly: the catalogue, print files, the mock-up generator,
 * products and orders of the API store, and shipping rates. An account-level token, the store named in X-PF-Store-Id.
 * Every call names itself in its error, so the desk can say what failed.
 */
const API='https://api.printful.com'
export class PfError extends Error{constructor(public status:number,message:string){super(message)}}
export type CatalogVariant={id:number;product_id:number;name:string;size:string;color:string;price:string;in_stock?:boolean;availability_status?:{region:string;status:string}[]}
export type Printfiles={product_id:number;available_placements:Record<string,string>;printfiles:{printfile_id:number;width:number;height:number;dpi:number;fill_mode:string}[];variant_printfiles:{variant_id:number;placements:Record<string,number>}[]}
export type SyncProduct={sync_product:{id:number;name:string;thumbnail_url?:string};sync_variants:{id:number;variant_id:number;retail_price:string;name:string;size?:string;color?:string;product?:{product_id:number;name?:string};files?:{type:string;url?:string|null;preview_url?:string|null;thumbnail_url?:string|null;filename?:string|null;visible?:boolean}[]}[]}

export function printful(token:string,storeId?:number|null){
 const call=async<T>(what:string,path:string,init?:{method?:string;body?:unknown},tries=2):Promise<T>=>{
  try{return await once<T>(what,path,init)}
  catch(e){// Printful's rate limit names its own wait ("try again after 58 seconds"): wait that long once or twice, then give up
   const m=e instanceof PfError&&e.status===429?/after (\d+) second/.exec(e.message):null
   if(!m||tries<=0)throw e
   await new Promise(r=>setTimeout(r,Math.min(65,Number(m[1])+1)*1000));return call<T>(what,path,init,tries-1)}
 }
 const once=async<T>(what:string,path:string,init?:{method?:string;body?:unknown}):Promise<T>=>{
  let r:Response
  try{r=await fetch(API+path,{method:init?.method??'GET',cache:'no-store',signal:AbortSignal.timeout(60000),headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',...(storeId?{'X-PF-Store-Id':String(storeId)}:{})},body:init?.body===undefined?undefined:JSON.stringify(init.body)})}
  catch(e){throw new PfError(0,`${what}: Printful did not answer (${(e as Error).name}).`)}
  const j=await r.json().catch(()=>({})) as {code?:number;result?:T;error?:{message?:string};message?:string}
  if(!r.ok||(j.code&&j.code>=400))throw new PfError(r.status,r.status===401?`${what}: Printful refused the token — save a new one in Shop → Printful.`:`${what}: ${j.error?.message||j.message||'Printful refused'} (HTTP ${r.status})`)
  return j.result as T
 }
 return {
  stores:()=>call<{id:number;name:string;type:string}[]>('Reading the Printful stores','/stores'),
  catalog:()=>call<{id:number;title:string;type:string;is_discontinued?:boolean;image?:string}[]>('Reading Printful’s catalogue','/products'),
  catalogProduct:(id:number)=>call<{product:{id:number;title:string;image:string};variants:CatalogVariant[]}>('Reading the product','/products/'+id),
  printfiles:(id:number)=>call<Printfiles>('Reading the print areas',`/mockup-generator/printfiles/${id}`),
  createMockups:(id:number,body:unknown)=>call<{task_key:string;status:string}>('Making the mock-ups',`/mockup-generator/create-task/${id}`,{method:'POST',body}),
  mockups:(key:string)=>call<{status:string;error?:string;mockups?:{placement:string;mockup_url:string;extra?:{title?:string;url:string}[]}[]}>('Reading the mock-ups',`/mockup-generator/task?task_key=${encodeURIComponent(key)}`),
  createProduct:(body:unknown)=>call<{id:number}>('Creating the product','/store/products',{method:'POST',body}),
  storeProducts:(offset=0)=>call<{id:number;name:string;thumbnail_url?:string}[]>('Reading the store’s products',`/store/products?limit=100&offset=${offset}`),
  product:(id:number)=>call<SyncProduct>('Reading the product','/store/products/'+id),
  /** a size's print files and price, changed in place (its id and its orders stay) */
  updateVariant:(id:number,body:unknown)=>call<object>('Updating the print files','/store/variants/'+id,{method:'PUT',body}),
  removeProduct:(id:number)=>call<object>('Removing the product','/store/products/'+id,{method:'DELETE'}),
  shipping:(body:unknown)=>call<{id:string;rate:string;currency:string;minDeliveryDays?:number;maxDeliveryDays?:number}[]>('Reading shipping rates','/shipping/rates',{method:'POST',body}),
  /** keep a picture in Printful's file library (it fetches the address once): its own permanent address comes back */
  addFile:(url:string,filename:string)=>call<{id:number;url?:string|null;preview_url?:string|null;status:string}>('Saving the design file',`/files`,{method:'POST',body:{url,filename}}),
  file:(id:number)=>call<{id:number;url?:string|null;preview_url?:string|null;status:string}>('Reading the design file','/files/'+id),
  createOrder:(body:unknown,confirm:boolean)=>call<{id:number;status:string;dashboard_url?:string}>('Creating the print order',`/orders${confirm?'?confirm=true':''}`,{method:'POST',body}),
  order:(id:string|number)=>call<{id:number;status:string;shipments?:{carrier:string;tracking_number:string;tracking_url:string}[]}>('Reading the print order','/orders/'+id),
 }
}
export type Printful=ReturnType<typeof printful>
