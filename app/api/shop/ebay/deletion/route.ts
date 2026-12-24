import {NextResponse} from 'next/server'
import {isOurBuyer,updateEbay} from '@/lib/shop/ebay/store'
import {challengeAnswer} from '@/lib/shop/ebay/deletion'

export const runtime='nodejs'
export const dynamic='force-dynamic'
/**
 * eBay MARKETPLACE ACCOUNT DELETION (required before eBay enables a Production keyset, 15.12.2026).
 * GET ?challenge_code=… answers sha256(challenge + token + endpoint) as eBay asks; POST is a notice that an eBay member closed
 * their account — every order of that buyer keeps its numbers but loses the buyer's name. The token only proves this endpoint to
 * eBay (it is not a credential to anything), so it lives here; the endpoint must be the exact address registered at eBay.
 */
export async function GET(req:Request){
 const code=new URL(req.url).searchParams.get('challenge_code')
 if(!code)return NextResponse.json({error:'challenge_code missing'},{status:400})
 return NextResponse.json({challengeResponse:challengeAnswer(code)},{headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 const body=await req.json().catch(()=>null) as {notification?:{data?:{username?:string;userId?:string}}}|null
 const d=body?.notification?.data,who=[d?.username,d?.userId].filter((x):x is string=>!!x)
 // eBay sends every closed account in the world (some 1,900 a day): the file is written only when one of them bought from us
 if(who.length&&await isOurBuyer(who).catch(()=>true)) /* a store that cannot be read: try the write, never skip a real notice */await updateEbay(doc=>{for(const o of doc.orders)if(who.includes(o.buyer))o.buyer='(account closed)'}).catch(()=>null)
 return new NextResponse(null,{status:204})
}
