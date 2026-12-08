import {NextResponse} from 'next/server'
import {randomBytes} from 'node:crypto'
import {adminOrCron} from '@/lib/master/admin'
import {sameOrigin} from '@/lib/master/request'
import {client as printifyClient} from '@/lib/shop/build'
import {consentUrl} from '@/lib/shop/ebay/api'
import {readEbay,updateEbay,ebaySecret,saveEbaySecret,ebayClient} from '@/lib/shop/ebay/store'
import {ebayRun,listOwnItem,newOwnItem,postedOwn} from '@/lib/shop/ebay/run'
import {CONDITIONS,MARKETPLACES,type Condition,type Maker,type Marketplace} from '@/lib/shop/ebay/types'
export const dynamic='force-dynamic'
export const maxDuration=120
const json=(d:unknown,s=200)=>NextResponse.json(d,{status:s,headers:{'Cache-Control':'no-store'}})
const str=(v:unknown,max=200)=>typeof v==='string'?v.trim().slice(0,max):''
const num=(v:unknown,lo:number,hi:number)=>{const n=Number(v);return Number.isFinite(n)&&n>=lo&&n<=hi?n:null}
async function state(){const [doc,s]=await Promise.all([readEbay(),ebaySecret()]);return {doc,keys:!!s.keys,connected:!!(s.keys&&s.refresh),user:s.user??null}}

export async function GET(r:Request){
 const who=adminOrCron(r);if(!who||who.role==='cron')return json({error:'Sign in to the control room first.',login:'/master/login'},401)
 return json(await state())
}
/** The eBay desk's actions, and the hourly run (Bearer CRON_SECRET). */
export async function POST(r:Request){
 const who=adminOrCron(r);if(!who)return json({error:'Sign in to the control room first.',login:'/master/login'},401)
 const cron=who.role==='cron';if(!cron){try{sameOrigin(r)}catch{return json({error:'Cross-site request refused.'},403)}}
 const b=await r.json().catch(()=>({})) as Record<string,unknown>,action=cron?'run':str(b.action,30)
 try{
  switch(action){
   case 'run':return json({run:await ebayRun(cron?4:2),...(cron?{}:await state())})
   case 'keys':{const clientId=str(b.clientId,120),clientSecret=str(b.clientSecret,120),ruName=str(b.ruName,120)
    if(!clientId||!clientSecret||!ruName)return json({error:'Paste all three: App ID, Cert ID and the RuName.'},400)
    await saveEbaySecret({keys:{clientId,clientSecret,ruName}});return json(await state())}
   case 'connect':{const s=await ebaySecret();if(!s.keys)return json({error:'Save the eBay keys first.'},400)
    const nonce=randomBytes(12).toString('hex');await saveEbaySecret({nonce});return json({url:consentUrl(s.keys,nonce)})}
   case 'settings':{await updateEbay(d=>{const s=d.settings
     if(typeof b.on==='boolean')s.on=b.on
     if(MARKETPLACES.includes(b.marketplace as Marketplace)&&b.marketplace!==s.marketplace){s.marketplace=b.marketplace as Marketplace;s.policies={fulfillment:null,payment:null,return:null,ownShipping:null};s.services={home:null,abroad:null};s.categories={};s.campaignId=null;s.promotionId=null}
     const f=num(b.floor,10,60);if(f!==null)s.floor=Math.round(f)
     const a=num(b.adRate,0,.15);if(a!==null)s.adRate=a
     const c=num(b.monthlyCap,0,1000);if(c!==null)s.monthlyCap=Math.round(c)
     const m=num(b.multiBuy,0,30);if(m!==null)s.multiBuy=Math.round(m)
     if(typeof b.autoPrint==='boolean')s.autoPrint=b.autoPrint
     if(b.maker&&typeof b.maker==='object'){const o=b.maker as Record<string,unknown>,mk:Maker={name:str(o.name,80),street:str(o.street,120),city:str(o.city,60),postalCode:str(o.postalCode,12),country:str(o.country,2).toUpperCase(),email:str(o.email,120)}
      if(mk.name&&mk.street&&mk.city&&mk.postalCode&&/^[A-Z]{2}$/.test(mk.country)&&/@/.test(mk.email))s.maker=mk}
    });return json(await state())}
   case 'item':{// a new item of the owner's: photos to Printify's free image store (public addresses eBay can read), then listed
    const title=str(b.title,80),description=str(b.description,3000),price=num(b.price,1,100000),quantity=Math.round(num(b.quantity,1,99)??1)
    const condition=(CONDITIONS.includes(b.condition as Condition)?b.condition:'USED_GOOD') as Condition
    const photos=(Array.isArray(b.photos)?b.photos:[]).filter((x):x is string=>typeof x==='string'&&x.length<12e6).slice(0,8)
    if(!title||!description||price===null||!photos.length)return json({error:'A title, a few words, a price and at least one photo.'},400)
    const pa=await printifyClient(),urls:string[]=[]
    for(const [i,data] of photos.entries()){const up=await pa.upload(`own-${Date.now()}-${i}.jpg`,data.replace(/^data:[^,]+,/,''));urls.push(up.preview_url)}
    const it=newOwnItem({title,description,condition,price:Math.round(price*100),quantity,photos:urls})
    await updateEbay(d=>{d.items.push(it)})
    return json({item:await listOwnItem(it.id),...await state()})}
   case 'relist':return json({item:await listOwnItem(str(b.id,40)),...await state()})
   case 'end':{const id=str(b.id,60),d0=await readEbay(),api=await ebayClient(d0.settings.marketplace);if(!api)return json({error:'eBay is not connected yet.'},400)
    await updateEbay(async d=>{const it=d.items.find(x=>x.id===id),l=d.listings.find(x=>x.productId===id)
     for(const o of it?.offerId?[it.offerId]:l?.offerIds??[])await api.withdraw(o).catch(()=>null)
     if(it)it.status='ended';if(l)l.status='ended'});return json(await state())}
   case 'posted':{const carrier=str(b.carrier,40),number=str(b.number,60);if(!carrier||!number)return json({error:'The carrier and the tracking number.'},400)
    await postedOwn(str(b.orderId,60),carrier,number);return json(await state())}
   default:return json({error:'Unknown action.'},400)
  }
 }catch(e){return json({error:String((e as Error)?.message||e).slice(0,400)},500)}
}
