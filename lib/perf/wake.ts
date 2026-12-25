import 'server-only'
import {durable} from '@/lib/master/durable'

/**
 * WHAT A SLEEPING SERVER READS WHEN IT WAKES (25.12.2026). Cloud Run stops the instance after a quiet spell, and its memory goes with it.
 * A small answer that costs seconds to work out is kept in the control room's store too, so the next instance reads it instead.
 * A copy is only ever a shortcut: no store, a refusal or a broken file answers null and the caller works it out as before.
 */
export const wakeName=(name:string)=>`wake/${name}.json`
export async function readWake<T>(name:string):Promise<T|null>{
 try{const r=await durable()?.read(wakeName(name),{fresh:true});return r?JSON.parse(r.text) as T:null}catch{return null}
}
/** Never throws and never retries: whoever wrote first wrote the same kind of answer. */
export async function writeWake(name:string,value:unknown):Promise<void>{
 try{const d=durable();if(!d)return;const cur=await d.read(wakeName(name),{fresh:true});await d.write(wakeName(name),JSON.stringify(value),cur?.etag??null)}
 catch(e){console.warn('[wake] not kept:',name,String((e as Error)?.message||e).slice(0,160))}
}
