import {NextResponse} from 'next/server'
import {ebayRun} from '@/lib/shop/ebay/run'
import {finishMockups,healPhotos,importFromStore,remock,retryFailed,upgradeArt} from '@/lib/shop/printful/make'
import {forgetPublicShop} from '@/lib/shop/store'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const maxDuration=300
/**
 * POST /api/shop/tick — the shop's own heartbeat (pg_cron marketing:shop-tick, hourly). GitHub's schedule dropped most of the
 * hourly check-ups (five runs in three days, 11–14.12.2026), so the eBay channel and the full-print line also beat from the
 * database. It does only owed work — dress older products again, finish mock-ups, list on eBay inside the free allowance, read
 * orders, send tracking — each idempotent by state, so it needs no secret; it runs at most once in 45 minutes per server.
 */
let last=0,running=false
const no=(d:unknown)=>NextResponse.json(d,{headers:{'Cache-Control':'no-store'}})
async function run(){
 if(running||Date.now()-last<45*6e4)return no({skipped:true})
 running=true;last=Date.now()
 try{
  // finished mock-ups first: the slow steps after them can run into the request's time limit (15.12.2026)
  const first=await finishMockups().catch(()=>0),healed=await healPhotos(8).catch(()=>0)
  const up=await upgradeArt(3).catch(e=>({done:0,failed:[String((e as Error).message)]}))
  const got=await importFromStore().catch(()=>[]),again=await retryFailed(3).catch(()=>({tried:0,made:0})),asked=await remock(6).catch(()=>0),done=await finishMockups().catch(()=>0)
  if(first||done||got.length||again.made||up.done||healed)forgetPublicShop()
  const ebay=await ebayRun(4).catch(e=>({ok:false,notes:[String((e as Error).message)]}))
  return no({healed,upgraded:up,imported:got.length,retried:again,asked,finished:done,ebay})
 }finally{running=false}
}
export const POST=run
export const GET=run
