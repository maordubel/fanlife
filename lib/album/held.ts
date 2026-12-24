/**
 * What this supporter's album holds, asked once a page and shared by every place that shows a sticker. His own row, read by
 * his own session; a visitor with no session costs no request and no download. A failure reads as an empty album.
 */
let asked:Promise<ReadonlySet<string>|null>|null=null
const signedInHere=()=>typeof document!=='undefined'&&/(^|;\s*)sb-[^=]*auth-token/.test(document.cookie)
/** the sticker ids he holds, or null when nobody is signed in */
export function heldIds():Promise<ReadonlySet<string>|null>{
 return asked??=(async()=>{
  if(!signedInHere())return null
  try{
   const {createClient}=await import('@/lib/supabase/client')
   const c=createClient() as unknown as {rpc:(n:string,a:Record<string,unknown>)=>PromiseLike<{data:unknown;error:unknown}>}
   const {data,error}=await c.rpc('worker_album_me',{})
   const copies=(data as {copies?:unknown}|null)?.copies
   return new Set(!error&&Array.isArray(copies)?copies.flatMap(r=>Array.isArray(r)&&typeof r[0]==='string'&&(Number(r[1])>0||r[2])?[r[0] as string]:[]):[])
  }catch{return new Set<string>()}
 })()
}
