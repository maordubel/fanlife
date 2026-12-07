import {NextResponse} from 'next/server'
import {adminFromRequest} from '@/lib/master/admin'
import {exchangeCode} from '@/lib/shop/ebay/api'
import {ebaySecret,saveEbaySecret} from '@/lib/shop/ebay/store'
export const dynamic='force-dynamic'
/** eBay sends the owner back here after he agreed to let the shop sell for him: the code becomes the seller's token */
export async function GET(r:Request){
 const u=new URL(r.url),back=(q:string)=>NextResponse.redirect(new URL(`/master/admin?section=shop&tab=ebay&${q}`,u.origin))
 if(!adminFromRequest(r))return NextResponse.redirect(new URL('/master/login',u.origin))
 const code=u.searchParams.get('code'),st=u.searchParams.get('state'),s=await ebaySecret()
 if(!code||!s.keys||!s.nonce||st!==s.nonce)return back('ebay=refused')
 try{const t=await exchangeCode(s.keys,code)
  await saveEbaySecret({refresh:t.refresh_token,refreshUntil:new Date(Date.now()+(t.refresh_token_expires_in??0)*1e3).toISOString(),nonce:undefined})
  return back('ebay=connected')}
 catch{return back('ebay=failed')}
}
