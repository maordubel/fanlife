import 'server-only'
import type {Marketplace} from './types'
/**
 * eBay's REST APIs (Sell: Inventory, Account, Fulfillment, Marketing; Commerce: Taxonomy), as documented at
 * developer.ebay.com. The seller's refresh token signs every Sell call; an application token reads the taxonomy.
 * One small client; every call names itself in its error so the desk can say what failed. Never called from a browser.
 */
const API='https://api.ebay.com',AUTH='https://auth.ebay.com/oauth2/authorize'
export const SCOPES=['https://api.ebay.com/oauth/api_scope','https://api.ebay.com/oauth/api_scope/sell.inventory','https://api.ebay.com/oauth/api_scope/sell.account','https://api.ebay.com/oauth/api_scope/sell.fulfillment','https://api.ebay.com/oauth/api_scope/sell.marketing']
export const LANG:Record<Marketplace,string>={EBAY_DE:'de-DE',EBAY_IE:'en-GB',EBAY_FR:'fr-FR',EBAY_IT:'it-IT',EBAY_ES:'es-ES',EBAY_GB:'en-GB',EBAY_US:'en-US'}
export type Keys={clientId:string;clientSecret:string;ruName:string}
export class EbayError extends Error{constructor(public status:number,message:string){super(message)}}
const basic=(k:Keys)=>'Basic '+Buffer.from(`${k.clientId}:${k.clientSecret}`).toString('base64')

/** the page the owner signs in on to let the shop sell for him */
export const consentUrl=(k:Keys,state:string)=>`${AUTH}?${new URLSearchParams({client_id:k.clientId,redirect_uri:k.ruName,response_type:'code',scope:SCOPES.join(' '),state})}`
async function token(k:Keys,body:Record<string,string>,what:string){
 let r:Response
 try{r=await fetch(`${API}/identity/v1/oauth2/token`,{method:'POST',cache:'no-store',signal:AbortSignal.timeout(20000),headers:{Authorization:basic(k),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)})}
 catch(e){throw new EbayError(0,`${what}: eBay did not answer (${(e as Error).name}).`)}
 const j=await r.json().catch(()=>({})) as {access_token?:string;refresh_token?:string;expires_in?:number;refresh_token_expires_in?:number;error_description?:string}
 if(!r.ok||!j.access_token)throw new EbayError(r.status,`${what}: ${j.error_description||'eBay refused'} (HTTP ${r.status})`)
 return j
}
/** the code eBay sends back after the owner agreed → the seller's tokens */
export const exchangeCode=(k:Keys,code:string)=>token(k,{grant_type:'authorization_code',code,redirect_uri:k.ruName},'Connecting the eBay account')
let app:{v:string;until:number}|null=null
const sellerCache=new Map<string,{v:string;until:number}>()

export function ebay(k:Keys,refresh:string,mp:Marketplace){
 const access=async()=>{const c=sellerCache.get(refresh);if(c&&c.until>Date.now())return c.v
  const j=await token(k,{grant_type:'refresh_token',refresh_token:refresh,scope:SCOPES.join(' ')},'Signing in to eBay');sellerCache.set(refresh,{v:j.access_token!,until:Date.now()+((j.expires_in??7200)-120)*1e3});return j.access_token!}
 const appToken=async()=>{if(app&&app.until>Date.now())return app.v
  const j=await token(k,{grant_type:'client_credentials',scope:SCOPES[0]!},'Reading eBay’s categories');app={v:j.access_token!,until:Date.now()+((j.expires_in??7200)-120)*1e3};return app.v}
 const call=async<T>(what:string,method:string,path:string,body?:unknown,asApp=false):Promise<T>=>{
  // the token first, outside the network guard: a refused sign-in says so instead of reading as "eBay did not answer" (15.12.2026)
  const bearer=asApp?await appToken():await access()
  let r:Response
  try{r=await fetch(API+path,{method,cache:'no-store',signal:AbortSignal.timeout(45000),headers:{Authorization:`Bearer ${bearer}`,'Content-Type':'application/json','Content-Language':LANG[mp],'Accept-Language':LANG[mp],'X-EBAY-C-MARKETPLACE-ID':mp},body:body===undefined?undefined:JSON.stringify(body)})}
  catch(e){throw new EbayError(0,`${what}: eBay did not answer (${(e as Error).name}: ${String((e as Error).message).slice(0,160)}).`)}
  const text=await r.text()
  if(!r.ok){let why=text.slice(0,300);try{const j=JSON.parse(text) as {errors?:{errorId?:number;message?:string;longMessage?:string;parameters?:{name:string;value:string}[]}[]};why=(j.errors??[]).map(e=>`${e.longMessage||e.message}${e.errorId?` [${e.errorId}]`:''}${e.parameters?.length?` (${e.parameters.map(x=>`${x.name}: ${x.value}`).join(', ')})`:''}`).filter(Boolean).join(' · ').replace(/&uuml;/g,'ü').replace(/&ouml;/g,'ö').replace(/&auml;/g,'ä').replace(/&szlig;/g,'ß').replace(/&[a-z]+;/g,' ').slice(0,900)||why}catch{/* plain text */}
   throw new EbayError(r.status,r.status===401?`${what}: eBay refused the sign-in. Connect eBay again in Shop → eBay.`:r.status===429?`${what}: eBay asked us to slow down.`:`${what}: ${why} (HTTP ${r.status})`)}
  return (text?JSON.parse(text):{}) as T
 }
 const enc=encodeURIComponent
 return {
  /** the seller's access token, for the one Trading API read (shipping services) */
  accessToken:access,
  // Account: the selling policies and the place the parcels leave from
  policies:<T>(type:'fulfillment'|'payment'|'return')=>call<T>('Reading selling policies','GET',`/sell/account/v1/${type}_policy?marketplace_id=${mp}`),
  createPolicy:(type:'fulfillment'|'payment'|'return',body:unknown)=>call<{fulfillmentPolicyId?:string;paymentPolicyId?:string;returnPolicyId?:string}>('Creating a selling policy','POST',`/sell/account/v1/${type}_policy`,body),
  location:(key:string)=>call<{merchantLocationKey?:string}>('Reading the ship-from place','GET',`/sell/inventory/v1/location/${enc(key)}`),
  createLocation:(key:string,body:unknown)=>call<object>('Creating the ship-from place','POST',`/sell/inventory/v1/location/${enc(key)}`,body),
  // Taxonomy: the category and its item specifics
  categoryTree:()=>call<{categoryTreeId:string}>('Reading eBay’s category tree','GET',`/commerce/taxonomy/v1/get_default_category_tree_id?marketplace_id=${mp}`,undefined,true),
  suggest:(tree:string,q:string)=>call<{categorySuggestions?:{category:{categoryId:string;categoryName:string}}[]}>('Finding the category','GET',`/commerce/taxonomy/v1/category_tree/${tree}/get_category_suggestions?q=${enc(q)}`,undefined,true),
  aspects:(tree:string,cat:string)=>call<{aspects?:{localizedAspectName:string;aspectConstraint:{aspectRequired?:boolean;aspectMode?:string;itemToAspectCardinality?:string;aspectUsage?:string};aspectValues?:{localizedValue:string}[]}[]}>('Reading the item specifics','GET',`/commerce/taxonomy/v1/category_tree/${tree}/get_item_aspects_for_category?category_id=${cat}`,undefined,true),
  // Inventory: items, size groups, offers
  putItem:(sku:string,body:unknown)=>call<object>('Saving the item','PUT',`/sell/inventory/v1/inventory_item/${enc(sku)}`,body),
  deleteItem:(sku:string)=>call<object>('Ending the item','DELETE',`/sell/inventory/v1/inventory_item/${enc(sku)}`),
  putGroup:(key:string,body:unknown)=>call<object>('Saving the size group','PUT',`/sell/inventory/v1/inventory_item_group/${enc(key)}`,body),
  offers:(sku:string)=>call<{offers?:{offerId:string;status?:string;listing?:{listingId?:string}}[]}>('Reading the offer','GET',`/sell/inventory/v1/offer?sku=${enc(sku)}&marketplace_id=${mp}`),
  createOffer:(body:unknown)=>call<{offerId:string}>('Creating the offer','POST','/sell/inventory/v1/offer',body),
  updateOffer:(id:string,body:unknown)=>call<object>('Updating the offer','PUT',`/sell/inventory/v1/offer/${enc(id)}`,body),
  publish:(id:string)=>call<{listingId:string}>('Publishing the listing','POST',`/sell/inventory/v1/offer/${enc(id)}/publish`,{}),
  publishGroup:(key:string)=>call<{listingId:string}>('Publishing the listing','POST','/sell/inventory/v1/offer/publish_by_inventory_item_group',{inventoryItemGroupKey:key,marketplaceId:mp}),
  withdraw:(id:string)=>call<object>('Ending the listing','POST',`/sell/inventory/v1/offer/${enc(id)}/withdraw`,{}),
  // Fulfillment: what sold and the parcel's tracking
  orders:()=>call<{orders?:{orderId:string;creationDate:string;buyer?:{username?:string};pricingSummary?:{total?:{value:string;currency:string}};orderFulfillmentStatus?:string;cancelStatus?:{cancelState?:string};
   lineItems:{lineItemId:string;sku?:string;title:string;quantity:number}[];fulfillmentStartInstructions?:{shippingStep?:{shipTo?:{fullName?:string;email?:string;contactAddress?:{addressLine1?:string;addressLine2?:string;city?:string;stateOrProvince?:string;postalCode?:string;countryCode?:string};primaryPhone?:{phoneNumber?:string}}}}[]}[]}>(
   'Reading eBay orders','GET',`/sell/fulfillment/v1/order?filter=${enc('orderfulfillmentstatus:{NOT_STARTED|IN_PROGRESS}')}&limit=50`),
  ship:(orderId:string,body:unknown)=>call<object>('Sending the tracking to eBay','POST',`/sell/fulfillment/v1/order/${enc(orderId)}/shipping_fulfillment`,body),
  // Marketing: pay-per-sale promotion and "buy 2, save" — nothing is paid unless an item sells
  createCampaign:(body:unknown)=>call<object>('Starting the promoted listings','POST','/sell/marketing/v1/ad_campaign',body),
  campaigns:()=>call<{campaigns?:{campaignId:string;campaignName:string;campaignStatus:string}[]}>('Reading campaigns','GET',`/sell/marketing/v1/ad_campaign?campaign_name=${enc('FAN LIFE')}`),
  addAds:(id:string,listingIds:string[],bid:string)=>call<object>('Promoting listings','POST',`/sell/marketing/v1/ad_campaign/${enc(id)}/bulk_create_ads_by_listing_id`,{requests:listingIds.map(listingId=>({listingId,bidPercentage:bid}))}),
  createPromotion:(body:unknown)=>call<object>('Starting the multi-buy offer','POST','/sell/marketing/v1/item_promotion',body),
  updatePromotion:(id:string,body:unknown)=>call<object>('Updating the multi-buy offer','PUT',`/sell/marketing/v1/item_promotion/${enc(id)}`,body),
  promotions:()=>call<{promotions?:{promotionId:string;name:string;promotionStatus:string}[]}>('Reading promotions','GET',`/sell/marketing/v1/promotion?marketplace_id=${mp}&q=${enc('FAN LIFE')}`),
 }
}
export type Ebay=ReturnType<typeof ebay>
