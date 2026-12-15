import 'server-only'
import {readShop} from '../store'
import {client as printifyClient} from '../build'
import {usdToEur} from '../fx'
import {subjectName,SUBJECT_IDS} from '../subjects'
import {KIND_SPECS} from '../kinds'
import {sendMail,mailOpen} from '@/lib/pay/mail'
import {SITE_URL} from '@/lib/brand'
import type {ShopProduct} from '../types'
import type {Ebay} from './api'
import {readEbay,updateEbay,ebayClient,ebaySecret} from './store'
import {ebayDescription,ebayPrice,ebayTitle,fillAspects,listingVariants,monthKey,nameFree,pickForEbay,regulatoryOf,type AspectMeta} from './plan'
import {CURRENCY,ownSku,pfSku,printSku,readSku,type EbayDoc,type EbayListing,type EbayOrder,type OwnItem} from './types'
import {readPf,pfClient} from '../printful/store'
import {lasting,type PfProduct} from '../printful/types'

/**
 * THE eBay CHANNEL'S HOURLY RUN (owner, 7.12.2026: "full automation; my only part is paying for an order and sending it to print").
 * 1. set up once: the policies, the ship-from places, the shipping services;
 * 2. list what the public shop sells, a few a run, under the month's free allowance, at a price that keeps the margin;
 * 3. read eBay's new orders: printed lines become a Printify order (held for the owner's approval unless he chose
 *    automatic printing), his own items wait for him to post them; he gets one email per order;
 * 4. send each parcel's tracking back to eBay;
 * 5. keep the pay-per-sale promotion and the "buy 2, save" offer covering every listing.
 */
const OWNER=()=>process.env.SHOP_OWNER_EMAIL||'fanlife@dubelteam.com'
const SITE:Record<string,number>={EBAY_US:0,EBAY_GB:3,EBAY_FR:71,EBAY_DE:77,EBAY_IT:101,EBAY_ES:186,EBAY_IE:205}
const clubNames=()=>SUBJECT_IDS.filter(id=>id!=='fanlife').map(subjectName)
const aspectCache=new Map<string,AspectMeta[]>()

async function aspectsFor(api:Ebay,tree:string,cat:string):Promise<AspectMeta[]>{
 const k=`${tree}:${cat}`,c=aspectCache.get(k);if(c)return c
 const r=await api.aspects(tree,cat)
 const out=(r.aspects??[]).filter(a=>a.aspectConstraint.aspectRequired||a.aspectConstraint.aspectUsage==='RECOMMENDED').slice(0,25).map(a=>({name:a.localizedAspectName,required:!!a.aspectConstraint.aspectRequired,mode:(a.aspectConstraint.aspectMode==='SELECTION_ONLY'?'SELECTION_ONLY':'FREE_TEXT') as AspectMeta['mode'],values:(a.aspectValues??[]).map(v=>v.localizedValue).slice(0,400),multi:a.aspectConstraint.itemToAspectCardinality==='MULTI'}))
 aspectCache.set(k,out);return out
}
/** the shipping services this marketplace offers (Trading API, read once): its first standard service at home and abroad */
async function shippingServices(token:string,mp:string):Promise<{home:string|null;abroad:string|null}>{
 const body=`<?xml version="1.0" encoding="utf-8"?><GeteBayDetailsRequest xmlns="urn:ebay:apis:eBLBaseComponents"><DetailName>ShippingServiceDetails</DetailName></GeteBayDetailsRequest>`
 const r=await fetch('https://api.ebay.com/ws/api.dll',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(30000),headers:{'X-EBAY-API-CALL-NAME':'GeteBayDetails','X-EBAY-API-SITEID':String(SITE[mp]??77),'X-EBAY-API-COMPATIBILITY-LEVEL':'1193','X-EBAY-API-IAF-TOKEN':token,'Content-Type':'text/xml'},body})
 const xml=await r.text(),list=[...xml.matchAll(/<ShippingServiceDetails>([\s\S]*?)<\/ShippingServiceDetails>/g)].map(m=>m[1]!)
 const tag=(x:string,t:string)=>new RegExp(`<${t}>([^<]*)</${t}>`).exec(x)?.[1]??null
 const valid=list.filter(x=>tag(x,'ValidForSellingFlow')==='true'&&tag(x,'ShippingServiceCode'))
 const std=(x:string)=>/STANDARD/.test(x)&&!/Express|Expres|Overnight|Sperrgut|Freight|Pickup|Abholung|Collect/i.test(tag(x,'ShippingServiceCode')!)
 const home=valid.find(x=>tag(x,'InternationalService')!=='true'&&std(x))??valid.find(x=>tag(x,'InternationalService')!=='true')
 const abroad=valid.find(x=>tag(x,'InternationalService')==='true'&&std(x))??valid.find(x=>tag(x,'InternationalService')==='true')
 if(home)return {home:tag(home,'ShippingServiceCode'),abroad:abroad?tag(abroad,'ShippingServiceCode'):null}
 // eBay answered with no list (15.12.2026, the first run on the new keyset): the marketplace's standard parcel service, as eBay
 // documents it, so the channel never waits on this read; the reason it gave is kept in the run's notes
 const known=KNOWN_SERVICES[mp];if(known)return known
 throw new Error([...xml.matchAll(/<LongMessage>([^<]*)<\/LongMessage>/g)].map(m=>m[1]).join(' · ').slice(0,300)||`no services in eBay's answer (HTTP ${r.status})`)
}
/** each marketplace's standard tracked parcel at home and to the rest of Europe (eBay's ShippingServiceCode values) */
/** made to order, so no barcode: eBay's documented "Does not apply" (EBAY_DE asked for the EAN field, 15.12.2026) */
const NO_EAN=['Does not apply']
/** each marketplace's standard tracked parcel */
const KNOWN_SERVICES:Record<string,{home:string;abroad:string}>={EBAY_DE:{home:'DE_DHLPaket',abroad:'DE_PaketInternational'}}
const ALL={categoryTypes:[{name:'ALL_EXCLUDING_MOTORS_VEHICLES'}]}
/** SET UP ONCE: the policies by name (found, or made), the shipping services */
export async function setup(api:Ebay,d:EbayDoc):Promise<string[]>{
 const s=d.settings,mp=s.marketplace,notes:string[]=[]
 if(!s.services.home){try{s.services=await shippingServices(await api.accessToken(),mp)}catch(e){notes.push(`Shipping services: ${(e as Error).message}`)}}
 type P={name:string;fulfillmentPolicyId?:string;paymentPolicyId?:string;returnPolicyId?:string}
 const find=async(type:'fulfillment'|'payment'|'return',name:string)=>{const r=await api.policies<Record<string,P[]|undefined>>(type);const list=r[`${type}Policies`]??[];return list.find(p=>p.name===name)}
 if(!s.policies.return){const f=await find('return','FAN LIFE 30-day returns')
  s.policies.return=f?.returnPolicyId??(await api.createPolicy('return',{name:'FAN LIFE 30-day returns',marketplaceId:mp,...ALL,returnsAccepted:true,returnPeriod:{value:30,unit:'DAY'},returnShippingCostPayer:'BUYER',refundMethod:'MONEY_BACK',
   internationalOverride:{returnsAccepted:true,returnPeriod:{value:30,unit:'DAY'},returnShippingCostPayer:'BUYER'}})).returnPolicyId??null}
 if(!s.policies.payment){const f=await find('payment','FAN LIFE payment')
  s.policies.payment=f?.paymentPolicyId??(await api.createPolicy('payment',{name:'FAN LIFE payment',marketplaceId:mp,...ALL,immediatePay:true})).paymentPolicyId??null}
 const ship=(name:string,days:number)=>({name,marketplaceId:mp,...ALL,handlingTime:{value:days,unit:'DAY'},shipToLocations:{regionIncluded:[{regionName:'EUROPE'}]},
  shippingOptions:[{optionType:'DOMESTIC',costType:'FLAT_RATE',shippingServices:[{shippingServiceCode:s.services.home,freeShipping:true,sortOrder:1}]},
   ...(s.services.abroad?[{optionType:'INTERNATIONAL',costType:'FLAT_RATE',shippingServices:[{shippingServiceCode:s.services.abroad,freeShipping:true,sortOrder:1,shipToLocations:{regionIncluded:[{regionName:'EUROPE'}]}}]}]:[])]})
 // a service code eBay refuses (15.12.2026: "LSAS-Validierung fehlgeschlagen : DE_DHLPaketInternational") is swapped for the
 // marketplace's documented one, or dropped, so the next policy attempt goes through instead of failing every hour
 const fix=(e:unknown)=>{const m=String((e as Error)?.message??'');for(const k of ['abroad','home'] as const){const code=s.services[k];if(code&&new RegExp(`\\b${code}\\b`).test(m)){const alt=KNOWN_SERVICES[mp]?.[k];s.services[k]=alt&&alt!==code?alt:null;notes.push(`eBay refused ${code}; using ${s.services[k]??'none'}.`)}};throw e}
 if(s.services.home){
  if(!s.policies.fulfillment){const f=await find('fulfillment','FAN LIFE printed to order');s.policies.fulfillment=f?.fulfillmentPolicyId??(await api.createPolicy('fulfillment',ship('FAN LIFE printed to order',5)).catch(fix)).fulfillmentPolicyId??null}
  if(!s.policies.ownShipping){const f=await find('fulfillment','FAN LIFE from the owner');s.policies.ownShipping=f?.fulfillmentPolicyId??(await api.createPolicy('fulfillment',ship('FAN LIFE from the owner',3)).catch(fix)).fulfillmentPolicyId??null}
 }else notes.push('eBay named no shipping service for this marketplace yet.')
 if(!s.maker)notes.push('Add the business address in Shop → eBay → Settings: every EU listing must name who answers for the product (GPSR).')
 return notes
}
/** the ship-from place of a printer (its city and country, from Printify), made once */
async function placeOf(api:Ebay,d:EbayDoc,providerId:number,book:Map<number,{city:string;country:string}>):Promise<string|null>{
 const key=`pp-${providerId}`,where=book.get(providerId);if(!where?.country)return null
 try{await api.location(key)}catch{await api.createLocation(key,{location:{address:{city:where.city||where.country,country:where.country}},name:`Print partner ${where.country}`,merchantLocationStatus:'ENABLED',locationTypes:['WAREHOUSE']})}
 return key
}
async function ownPlace(api:Ebay,d:EbayDoc):Promise<string|null>{
 const m=d.settings.maker;if(!m)return null
 const key='owner-home';try{await api.location(key)}catch{await api.createLocation(key,{location:{address:{city:m.city,postalCode:m.postalCode,country:m.country}},name:'FAN LIFE',merchantLocationStatus:'ENABLED',locationTypes:['WAREHOUSE']})}
 return key
}
async function categoryOf(api:Ebay,d:EbayDoc,tree:string,k:string,q:string):Promise<string>{
 const kept=d.settings.categories[k];if(kept)return kept
 const r=await api.suggest(tree,q),id=r.categorySuggestions?.[0]?.category.categoryId
 if(!id)throw new Error(`eBay suggested no category for “${q}”.`)
 d.settings.categories[k]=id;return id
}
const offerBody=(d:EbayDoc,sku:string,cat:string,place:string,price:number,qty:number,desc:string,fulfillment:string)=>({sku,marketplaceId:d.settings.marketplace,format:'FIXED_PRICE',availableQuantity:qty,categoryId:cat,listingDescription:desc,merchantLocationKey:place,
 listingPolicies:{fulfillmentPolicyId:fulfillment,paymentPolicyId:d.settings.policies.payment,returnPolicyId:d.settings.policies.return},
 pricingSummary:{price:{value:(price/100).toFixed(2),currency:CURRENCY[d.settings.marketplace]}},...(d.settings.maker?{regulatory:regulatoryOf(d.settings.maker)}:{})})
/** an offer for a SKU: the existing one updated, or a new one */
async function upsertOffer(api:Ebay,body:{sku:string}):Promise<string>{
 const have=(await api.offers(body.sku).catch(()=>({offers:[]}))).offers?.[0]?.offerId
 if(have){await api.updateOffer(have,body);return have}
 return (await api.createOffer(body)).offerId
}
/** PUT ONE SHOP PRODUCT ON eBay: its sizes (or its one variant), priced, with the item specifics its category asks for */
export async function listProduct(api:Ebay,d:EbayDoc,p:ShopProduct,ctx:{tree:string;rate:number;book:Map<number,{city:string;country:string}>;names:string[]}):Promise<EbayListing>{
 const pf=p.printify!,shop=await readShop(),pa=await printifyClient(),live=await pa.product(shop.settings.shopId!,pf.productId)
 const vs=listingVariants(live.variants);if(!vs.length)throw new Error('No size or colour of this product is switched on at Printify.')
 const ship=Math.round((pf.ship?.first??0)*ctx.rate),title=ebayTitle(p,ctx.names),desc=ebayDescription(p)
 const kind=p.kind==='more'?(p.blueprint?.title??'Fan art'):KIND_SPECS[p.kind].label
 const cat=await categoryOf(api,d,ctx.tree,p.kind==='more'?`bp-${p.blueprint?.id}`:p.kind,`${kind} football`)
 const meta=await aspectsFor(api,ctx.tree,cat),place=await placeOf(api,d,pf.providerId,ctx.book)
 if(!place)throw new Error('Printify did not say where this printer is, so eBay cannot be told where the item ships from.')
 const words=`${title} ${kind} ${p.description}`,price=Math.max(...vs.map(v=>ebayPrice(Math.round(v.cost*ctx.rate),ship,d.settings)))
 const images=pf.images.slice(0,12),skus=vs.map(v=>printSku(p.id,v.id)),offerIds:string[]=[]
 const sizeName=meta.find(m=>/size|größe|grösse|taille|taglia|talla/i.test(m.name)&&!/type|typ/i.test(m.name))?.name??'Size'
 for(const v of vs){
  const aspects=fillAspects(meta,{brand:'FAN LIFE',size:v.size,colour:v.colour,words})
  if(vs.length>1)aspects[sizeName]=[v.size!]
  await api.putItem(printSku(p.id,v.id),{condition:'NEW',availability:{shipToLocationAvailability:{quantity:10}},product:{title,description:desc.replace(/<[^>]+>/g,' ').slice(0,3900),imageUrls:images,aspects,ean:NO_EAN}})
 }
 const group=vs.length>1,key=`G-${p.id}`.slice(0,50)
 if(group){const common=fillAspects(meta.filter(m=>m.name!==sizeName),{brand:'FAN LIFE',colour:vs[0]!.colour,words})
  await api.putGroup(key,{title,description:desc,imageUrls:images,aspects:common,variantSKUs:skus,variesBy:{aspectsImageVariesBy:[],specifications:[{name:sizeName,values:vs.map(v=>v.size!)}]}})}
 for(const sku of skus)offerIds.push(await upsertOffer(api,offerBody(d,sku,cat,place,price,10,desc,d.settings.policies.fulfillment!)))
 const listingId=group?(await api.publishGroup(key)).listingId:(await api.publish(offerIds[0]!)).listingId
 return {productId:p.id,sku:group?key:skus[0]!,group,skus,offerIds,listingId,price,currency:CURRENCY[d.settings.marketplace],status:'listed',at:new Date().toISOString()}
}
/** Printful's European print centre (Riga): where the full-print line ships from */
async function pfPlace(api:Ebay):Promise<string>{const key='printful-eu';try{await api.location(key)}catch{await api.createLocation(key,{location:{address:{city:'Riga',country:'LV'}},name:'Print partner LV',merchantLocationStatus:'ENABLED',locationTypes:['WAREHOUSE']})};return key}
/** PUT A PRINTFUL FULL-PRINT PRODUCT ON eBay (7.12.2026): its sizes as one listing; printed by Printful when it sells */
export async function listPf(api:Ebay,d:EbayDoc,p:PfProduct,ctx:{tree:string;names:string[]}):Promise<EbayListing>{
 const title=ebayTitle({title:p.title.split(' · ')[0]!,kind:'more',blueprint:{id:p.catalogId,title:p.catalogTitle}},ctx.names),desc=ebayDescription(p)
 const cat=await categoryOf(api,d,ctx.tree,`pf-${p.catalogId}`,`${p.catalogTitle.replace(/All-Over Print/i,'').trim()} football`)
 const meta=await aspectsFor(api,ctx.tree,cat),place=await pfPlace(api),price=ebayPrice(p.cost,0,d.settings)
 const sizeName=meta.find(m=>/size|größe|grösse|taille|taglia|talla/i.test(m.name)&&!/type|typ/i.test(m.name))?.name??'Size'
 const images=[...p.images,...(p.back?[p.back]:[])].filter(lasting).slice(0,12),group=p.sizes.length>1,key=`GF-${p.id}`.slice(0,50),skus=p.sizes.map(z=>pfSku(z.id)),words=`${title} ${p.catalogTitle} ${p.description}`
 for(const z of p.sizes){const aspects=fillAspects(meta,{brand:'FAN LIFE',size:z.label,colour:'Multicolour',words});if(group)aspects[sizeName]=[z.label]
  await api.putItem(pfSku(z.id),{condition:'NEW',availability:{shipToLocationAvailability:{quantity:10}},product:{title,description:desc.replace(/<[^>]+>/g,' ').slice(0,3900),imageUrls:images,aspects,ean:NO_EAN}})}
 if(group){const common=fillAspects(meta.filter(m=>m.name!==sizeName),{brand:'FAN LIFE',colour:'Multicolour',words})
  await api.putGroup(key,{title,description:desc,imageUrls:images,aspects:common,variantSKUs:skus,variesBy:{aspectsImageVariesBy:[],specifications:[{name:sizeName,values:p.sizes.map(z=>z.label)}]}})}
 const offerIds:string[]=[];for(const sku of skus)offerIds.push(await upsertOffer(api,offerBody(d,sku,cat,place,price,10,desc,d.settings.policies.fulfillment!)))
 const listingId=group?(await api.publishGroup(key)).listingId:(await api.publish(offerIds[0]!)).listingId
 return {productId:p.id,sku:group?key:skus[0]!,group,skus,offerIds,listingId,price,currency:CURRENCY[d.settings.marketplace],status:'listed',at:new Date().toISOString(),images}
}
/** a full-print listing is behind its product when the product's photos are no longer the ones it went up with */
export const staleListing=(l:Pick<EbayListing,'images'>,p:Pick<PfProduct,'images'|'back'>)=>{const now=[...p.images,...(p.back?[p.back]:[])].filter(lasting).slice(0,12);return !!now.length&&JSON.stringify(now)!==JSON.stringify(l.images??[])}
/** PUT THE OWNER'S OWN ITEM ON eBay (from the desk): his photos, his words, his price; he posts it himself */
export async function listOwnItem(id:string):Promise<OwnItem>{
 const d0=await readEbay(),api=await ebayClient(d0.settings.marketplace);if(!api)throw new Error('eBay is not connected yet.')
 const it=d0.items.find(x=>x.id===id);if(!it)throw new Error('No such item.')
 let out:OwnItem=it
 await updateEbay(async d=>{
  const item=d.items.find(x=>x.id===id)!
  try{
   await setup(api,d).catch(()=>[])
   if(!d.settings.policies.ownShipping)throw new Error('The shipping policy for your own items is not ready yet (Shop → eBay → Run now).')
   const tree=(await api.categoryTree()).categoryTreeId,cat=item.category||(await api.suggest(tree,item.title)).categorySuggestions?.[0]?.category.categoryId
   if(!cat)throw new Error('eBay suggested no category for this title — add a few more words.')
   const meta=await aspectsFor(api,tree,cat),place=await ownPlace(api,d);if(!place)throw new Error('Add the business address in eBay → Settings first.')
   const aspects=fillAspects(meta,{brand:'Unbranded',words:`${item.title} ${item.description}`})
   await api.putItem(item.sku,{condition:item.condition,availability:{shipToLocationAvailability:{quantity:item.quantity}},product:{title:item.title.slice(0,80),description:item.description.slice(0,3900),imageUrls:item.photos.slice(0,12),aspects}})
   const offer=await upsertOffer(api,offerBody(d,item.sku,cat,place,item.price,item.quantity,`<p>${item.description.replace(/[<>&]/g,'')}</p>`,d.settings.policies.ownShipping))
   item.offerId=offer;item.listingId=item.listingId??(await api.publish(offer)).listingId;item.status='listed';delete item.error
  }catch(e){item.status='error';item.error=String((e as Error).message).slice(0,300)}
  item.updatedAt=new Date().toISOString();out=item
 })
 return out
}
const line=(o:EbayOrder)=>o.lines.map(l=>`${l.quantity} × ${l.title}`).join('\n')
/** one email to the owner per order: what sold, and the one thing he does (approve the print, or post his item) */
async function tellOwner(o:EbayOrder,printUrl:string|null,shipTo:string){
 if(!mailOpen())return false
 const todo=o.waiting==='approve'?`Approve and pay the print order in Printify: ${printUrl}`:o.waiting==='post'?`Post your item to:\n${shipTo}\nthen add the tracking in the control room: ${SITE_URL}/master/admin?section=shop`:'Nothing — it prints and ships by itself.'
 const text=`New eBay sale · ${o.total}\n\n${line(o)}\n\nYour part: ${todo}`
 await sendMail(OWNER(),{subject:`eBay sale · ${o.total} · ${o.lines[0]?.title.slice(0,40)}`,text,html:`<pre style="font:15px/1.5 system-ui">${text.replace(/[<>&]/g,'')}</pre>`},`ebay-sale-${o.orderId}`)
 return true
}
/** NEW ORDERS → PRINT ORDERS; FINISHED PARCELS → TRACKING ON eBay */
async function syncOrders(api:Ebay,d:EbayDoc,notes:string[]):Promise<number>{
 const shop=await readShop(),shopId=shop.settings.shopId,pa=shopId?await printifyClient().catch(()=>null):null
 const got=await api.orders();let n=0
 for(const o of got.orders??[]){
  if(o.cancelStatus?.cancelState==='CANCELED'||d.orders.some(x=>x.orderId===o.orderId))continue
  const lines=o.lineItems.map(l=>{const k=readSku(l.sku??'');return {lineItemId:l.lineItemId,sku:l.sku??'',quantity:l.quantity,title:l.title,kind:k.kind==='print'?'print' as const:k.kind==='own'?'own' as const:k.kind==='pf'?'pf' as const:'unknown' as const}})
  const to=o.fulfillmentStartInstructions?.[0]?.shippingStep?.shipTo,a=to?.contactAddress??{},[first,...rest]=(to?.fullName??'').split(' ')
  const rec:EbayOrder={orderId:o.orderId,at:o.creationDate,buyer:o.buyer?.username??'',total:`${o.pricingSummary?.total?.value??''} ${o.pricingSummary?.total?.currency??''}`.trim(),lines,printOrderId:null,printStatus:null,tracking:null,
   waiting:lines.some(l=>l.kind==='own')?'post':null,shippedToEbay:false,toldOwner:false}
  const prints=lines.filter(l=>l.kind==='print')
  if(prints.length){
   try{
    if(!pa||!shopId)throw new Error('Printify is not connected.')
    const items=prints.map(l=>{const k=readSku(l.sku) as {productId:string;variantId:number},p=shop.products.find(x=>x.id===k.productId);if(!p?.printify)throw new Error(`Product ${k.productId} is no longer in the shop.`)
     return {product_id:p.printify.productId,variant_id:k.variantId,quantity:l.quantity,external_id:l.lineItemId}})
    const made=await pa.createOrder(shopId,{external_id:`ebay-${o.orderId}`,label:`eBay ${o.orderId}`.slice(0,30),line_items:items,shipping_method:1,send_shipping_notification:false,
     address_to:{first_name:first||'eBay',last_name:rest.join(' ')||'buyer',email:to?.email??'',phone:to?.primaryPhone?.phoneNumber??'',country:a.countryCode??'',region:a.stateOrProvince??'',address1:a.addressLine1??'',address2:a.addressLine2??'',city:a.city??'',zip:a.postalCode??''}})
    rec.printOrderId=made.id
    if(d.settings.autoPrint){await pa.toProduction(shopId,made.id);rec.printStatus='sent'}else{rec.printStatus='on-hold';rec.waiting=rec.waiting??'approve'}
   }catch(e){rec.error=String((e as Error).message).slice(0,300);rec.waiting=rec.waiting??'approve'}
  }
  const pfs=lines.filter(l=>l.kind==='pf')
  if(pfs.length){try{const pf=await readPf(),pc=await pfClient()
    const made=await pc.createOrder({external_id:`eb-${o.orderId}`.replace(/[^A-Za-z0-9_-]/g,'').slice(0,32),recipient:{name:to?.fullName||'eBay buyer',address1:a.addressLine1??'',address2:a.addressLine2??'',city:a.city??'',state_code:a.stateOrProvince||undefined,country_code:a.countryCode??'',zip:a.postalCode??'',email:to?.email??'',phone:to?.primaryPhone?.phoneNumber||undefined},
     items:pfs.map(l=>({sync_variant_id:(readSku(l.sku) as {sync:number}).sync,quantity:l.quantity}))},pf.settings.autoConfirm)
    rec.pfOrderId=made.id;if(!pf.settings.autoConfirm)rec.waiting=rec.waiting??'approve'}
   catch(e){rec.error=`${rec.error?rec.error+' · ':''}Printful: ${(e as Error).message}`.slice(0,300);rec.waiting=rec.waiting??'approve'}}
  const shipTo=[to?.fullName,a.addressLine1,a.addressLine2,`${a.postalCode??''} ${a.city??''}`,a.countryCode].filter(Boolean).join('\n')
  rec.toldOwner=await tellOwner(rec,rec.printOrderId?`https://printify.com/app/order/${rec.printOrderId}`:rec.pfOrderId?'https://www.printful.com/dashboard/default/orders':null,shipTo).catch(()=>false)
  d.orders.push(rec);n++
  for(const l of lines.filter(l=>l.kind==='own')){const it=d.items.find(x=>x.sku===l.sku);if(it&&it.quantity<=l.quantity){it.status='sold';it.updatedAt=new Date().toISOString()}}
 }
 // tracking back to eBay
 for(const o of d.orders.filter(x=>x.printOrderId&&!x.shippedToEbay).slice(-40)){
  try{const po=await pa!.order(shopId!,o.printOrderId!);o.printStatus=po.status;if(o.waiting==='approve'&&po.status!=='on-hold'&&po.status!=='pending')o.waiting=o.lines.some(l=>l.kind==='own')?'post':null
   const sh=po.shipments?.[0];if(sh?.number){o.tracking={carrier:sh.carrier,number:sh.number}
    await api.ship(o.orderId,{lineItems:o.lines.filter(l=>l.kind==='print').map(l=>({lineItemId:l.lineItemId,quantity:l.quantity})),shippedDate:new Date().toISOString(),shippingCarrierCode:carrierCode(sh.carrier),trackingNumber:sh.number});o.shippedToEbay=true}}
  catch(e){notes.push(`Order ${o.orderId}: ${(e as Error).message}`)}
 }
 for(const o of d.orders.filter(x=>x.pfOrderId&&!x.shippedToEbay).slice(-40)){
  try{const po=await (await pfClient()).order(o.pfOrderId!);o.printStatus=po.status;if(o.waiting==='approve'&&po.status!=='draft')o.waiting=o.lines.some(l=>l.kind==='own')?'post':null
   const sh=po.shipments?.[0];if(sh?.tracking_number){o.tracking={carrier:sh.carrier,number:sh.tracking_number}
    await api.ship(o.orderId,{lineItems:o.lines.filter(l=>l.kind==='pf').map(l=>({lineItemId:l.lineItemId,quantity:l.quantity})),shippedDate:new Date().toISOString(),shippingCarrierCode:carrierCode(sh.carrier),trackingNumber:sh.tracking_number});o.shippedToEbay=true}}
  catch(e){notes.push(`Order ${o.orderId}: ${(e as Error).message}`)}
 }
 return n
}
/** eBay knows carriers by its own codes; the common ones, else the carrier's name as written */
export const carrierCode=(c:string)=>{const t=c.toLowerCase();return /dhl/.test(t)?'DHL':/dpd/.test(t)?'DPD':/gls/.test(t)?'GLS':/hermes/.test(t)?'Hermes':/ups/.test(t)?'UPS':/fedex/.test(t)?'FedEx':/usps/.test(t)?'USPS':/royal/.test(t)?'RoyalMail':/post|elta/.test(t)?'Other':c.replace(/[^A-Za-z]/g,'')||'Other'}
/** the owner posted his own item: the tracking goes to eBay */
export async function postedOwn(orderId:string,carrier:string,number:string){
 const d0=await readEbay(),api=await ebayClient(d0.settings.marketplace);if(!api)throw new Error('eBay is not connected yet.')
 return updateEbay(async d=>{const o=d.orders.find(x=>x.orderId===orderId);if(!o)throw new Error('No such order.')
  await api.ship(orderId,{lineItems:o.lines.filter(l=>l.kind==='own').map(l=>({lineItemId:l.lineItemId,quantity:l.quantity})),shippedDate:new Date().toISOString(),shippingCarrierCode:carrierCode(carrier),trackingNumber:number.trim()})
  o.waiting=o.printOrderId&&!o.shippedToEbay&&o.printStatus==='on-hold'?'approve':null})
}
/** KEEP THE PROMOTIONS COVERING EVERY LISTING: pay-per-sale ads at the set share, and "buy 2, save x%" */
async function promote(api:Ebay,d:EbayDoc,notes:string[]){
 const ids=[...d.listings.filter(l=>l.status==='listed'&&l.listingId).map(l=>l.listingId!),...d.items.filter(i=>i.status==='listed'&&i.listingId).map(i=>i.listingId!)]
 if(!ids.length)return
 const s=d.settings
 if(s.adRate>0){try{
  if(!s.campaignId){const found=(await api.campaigns().catch(()=>({campaigns:[]}))).campaigns?.find(c=>c.campaignName==='FAN LIFE')
   if(!found)await api.createCampaign({campaignName:'FAN LIFE',marketplaceId:s.marketplace,startDate:new Date().toISOString(),fundingStrategy:{fundingModel:'COST_PER_SALE',bidPercentage:(s.adRate*100).toFixed(1)}})
   s.campaignId=found?.campaignId??(await api.campaigns()).campaigns?.find(c=>c.campaignName==='FAN LIFE')?.campaignId??null}
  if(s.campaignId)await api.addAds(s.campaignId,ids,(s.adRate*100).toFixed(1)).catch(()=>null)
 }catch(e){notes.push(`Promoted listings: ${(e as Error).message}`)}}
 if(s.multiBuy>0){try{
  const body={name:`FAN LIFE · buy 2, save ${s.multiBuy}%`,marketplaceId:s.marketplace,promotionType:'VOLUME_DISCOUNT',promotionStatus:'SCHEDULED',startDate:new Date(Date.now()+6e4).toISOString(),endDate:new Date(Date.now()+364*864e5).toISOString(),applyDiscountToSingleItemOnly:false,
   inventoryCriterion:{inventoryCriterionType:'INVENTORY_BY_VALUE',listingIds:ids.slice(0,500)},
   discountRules:[{discountSpecification:{minQuantity:1},discountBenefit:{percentageOffItem:'0'},ruleOrder:1},{discountSpecification:{minQuantity:2},discountBenefit:{percentageOffItem:String(s.multiBuy)},ruleOrder:2}]}
  if(s.promotionId)await api.updatePromotion(s.promotionId,{...body,promotionStatus:undefined,startDate:undefined})
  else{await api.createPromotion(body);s.promotionId=(await api.promotions()).promotions?.find(p=>p.name===body.name)?.promotionId??null}
 }catch(e){notes.push(`Multi-buy: ${(e as Error).message}`)}}
}
/** THE RUN: set up, list a few, read the orders, track, promote. Never longer than one request. */
export async function ebayRun(max=4):Promise<EbayDoc['runs'][number]>{
 const d0=await readEbay(),api=await ebayClient(d0.settings.marketplace),sec=await ebaySecret()
 const run={at:new Date().toISOString(),listed:0,repriced:0,orders:0,notes:[] as string[],ok:true}
 if(!api||!sec.keys){run.notes.push('eBay is not connected yet.');run.ok=false;return run}
 if(!d0.settings.on){run.notes.push('The eBay channel is switched off.');return run}
 await updateEbay(async d=>{
  try{run.notes.push(...await setup(api,d))}catch(e){run.notes.push(`Setup: ${(e as Error).message}`);run.ok=false}
  if(d.month.key!==monthKey())d.month={key:monthKey(),made:0}
  try{run.orders=await syncOrders(api,d,run.notes)}catch(e){run.notes.push(`Orders: ${(e as Error).message}`);run.ok=false}
  const ready=!!(d.settings.policies.fulfillment&&d.settings.policies.payment&&d.settings.policies.return&&d.settings.maker)
  if(ready){
   // THE FULL-PRINT LINE FIRST (owner, 14.12.2026: the emphasis is the full-print products): new ones listed, and listings whose
   // photos changed (the products dressed again, sleeves printed) refreshed in place — a refresh is not a new listing
   try{const pf=await readPf(),names=clubNames(),tree=(await api.categoryTree()).categoryTreeId,done=new Set(d.listings.filter(l=>l.status!=='error').map(l=>l.productId))
    const live=pf.products.filter(x=>x.status==='live'&&x.visible&&x.sizes.length&&nameFree(`${x.title} ${x.description}`,names))
    for(const p of live.filter(x=>!done.has(x.id)).slice(0,Math.max(0,Math.min(max,d.settings.monthlyCap-d.month.made)))){
     try{const l=await listPf(api,d,p,{tree,names});d.listings=[...d.listings.filter(x=>x.productId!==p.id),l];d.month.made++;run.listed++}
     catch(e){d.listings=[...d.listings.filter(x=>x.productId!==p.id),{productId:p.id,sku:'',group:false,skus:[],offerIds:[],listingId:null,price:0,currency:CURRENCY[d.settings.marketplace],status:'error',error:String((e as Error).message).slice(0,900),at:new Date().toISOString()}]}}
    const stale=live.filter(p=>{const l=d.listings.find(x=>x.productId===p.id&&x.status==='listed');return !!l&&staleListing(l,p)}).slice(0,3)
    for(const p of stale){try{const l=await listPf(api,d,p,{tree,names});d.listings=[...d.listings.filter(x=>x.productId!==p.id),l];run.repriced++}catch(e){run.notes.push(`Refreshing ${p.title}: ${(e as Error).message}`.slice(0,300))}}
   }catch(e){run.notes.push(`Full-print line: ${(e as Error).message}`)}
   const shop=await readShop(),rate=await usdToEur(),names=clubNames()
   if(!rate||CURRENCY[d.settings.marketplace]!=='EUR')run.notes.push(rate?'Prices are set in euros only: choose a euro marketplace.':'The euro rate could not be read: nothing new is listed this hour (no guessed prices).')
   else{
    const tree=(await api.categoryTree()).categoryTreeId,pa=await printifyClient(),book=new Map((await pa.providerBook()).map(p=>[p.id,{city:p.location?.city??'',country:(p.location?.country??'').length===2?p.location!.country!:''}]))
    const room=Math.max(0,Math.min(max-run.listed,d.settings.monthlyCap-d.month.made)),done=new Set(d.listings.filter(l=>l.status!=='error').map(l=>l.productId))
    for(const p of pickForEbay(shop.products,names,done,room,shop.settings.promoters?.featured)){
     try{const l=await listProduct(api,d,p,{tree,rate,book,names});d.listings=[...d.listings.filter(x=>x.productId!==p.id),l];d.month.made++;run.listed++}
     catch(e){d.listings=[...d.listings.filter(x=>x.productId!==p.id),{productId:p.id,sku:'',group:false,skus:[],offerIds:[],listingId:null,price:0,currency:CURRENCY[d.settings.marketplace],status:'error',error:String((e as Error).message).slice(0,900),at:new Date().toISOString()}]}
    }
   }

  }else run.notes.push('Listing waits for the policies and the business address.')
  await promote(api,d,run.notes)
  d.runs=[...d.runs,run].slice(-30)
 })
 return run
}
/** a new item of the owner's, from the desk's form (photos already uploaded) */
export function newOwnItem(o:{title:string;description:string;condition:OwnItem['condition'];price:number;quantity:number;photos:string[]}):OwnItem{
 const id=Date.now().toString(36),now=new Date().toISOString()
 return {id,...o,title:o.title.slice(0,80),status:'draft',sku:ownSku(id),offerId:null,listingId:null,createdAt:now,updatedAt:now}
}
