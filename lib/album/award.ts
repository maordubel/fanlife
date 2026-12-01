import 'server-only'
import {createClient} from '@/lib/supabase/server'
import {serviceRpc} from './admin'
import type {AwardReason} from './view'

/**
 * THE ALBUM pays for what a fan does on FAN LIFE (01.12.2026). Called ONLY from server code that has just decided the
 * deed itself (a title won in Legends Manager, a perfect trivia run graded here, a Rumble result played here); the browser
 * never asks for an award. The database keys every prize by (fan, reason, ref) and caps it per day/week/month
 * (worker_album_award), so a retry or a replay never pays twice. A fan with no album, a guest or a database that does not
 * answer gets nothing and the game goes on (rule 105): this never throws.
 */
async function signedInUser():Promise<string|null>{
 try{
  const {data}=await (createClient() as unknown as {auth:{getUser:()=>Promise<{data:{user:{id:string;is_anonymous?:boolean}|null}}>}}).auth.getUser()
  return data.user&&!data.user.is_anonymous?data.user.id:null
 }catch{return null}
}

export async function albumAward(reason:AwardReason,ref:string,club?:string|null):Promise<void>{
 const user=await signedInUser();if(!user||!ref)return
 try{await serviceRpc('worker_album_award',{p_user:user,p_reason:reason,p_ref:ref.slice(0,120),p_club:club??null})}catch{/* nothing waits on the album */}
}

/**
 * one Royal Rumble result for the signed-in fan, decided on this server. `key` names the match — `s:<seed>` a solo deal,
 * `l:<seed>` a lived deal, `r:<room>` a live room — and the database counts each match once (a replay changes nothing), keeps
 * his played/won/run/best and pays a club envelope on every fifth win in a row
 */
export type RumbleKey=`s:${string}`|`l:${string}`|`r:${string}`
export async function rumbleResult(key:RumbleKey,won:boolean):Promise<void>{
 const user=await signedInUser();if(!user)return
 try{await serviceRpc('worker_rumble_result',{p_user:user,p_key:key,p_won:won})}catch{/* the match is already played; the record is a bonus */}
}
