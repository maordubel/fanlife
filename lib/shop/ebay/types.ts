/**
 * THE eBay CHANNEL (owner, 7.12.2026: "open the eBay store, fully automatic, our products plus items I hold myself").
 * The shop's own record of what it has put on eBay, the owner's own items, and the orders eBay sold.
 * Kept in the shop's file area as `ebay.json`; the keys and the seller token live in the server-only `shop-secret` area.
 */
export const MARKETPLACES=['EBAY_DE','EBAY_IE','EBAY_FR','EBAY_IT','EBAY_ES','EBAY_GB','EBAY_US'] as const
export type Marketplace=(typeof MARKETPLACES)[number]
export const CURRENCY:Record<Marketplace,string>={EBAY_DE:'EUR',EBAY_IE:'EUR',EBAY_FR:'EUR',EBAY_IT:'EUR',EBAY_ES:'EUR',EBAY_GB:'GBP',EBAY_US:'USD'}
export const CONDITIONS=['NEW','NEW_OTHER','USED_EXCELLENT','USED_VERY_GOOD','USED_GOOD','USED_ACCEPTABLE'] as const
export type Condition=(typeof CONDITIONS)[number]

/** who answers for the product in the EU (GPSR): the seller's own business, entered once in the desk, never in code */
export type Maker={name:string;street:string;city:string;postalCode:string;country:string;email:string}

export type EbaySettings={
 /** the switch: off = nothing is listed, nothing is ordered */
 on:boolean
 marketplace:Marketplace
 /** the least the shop keeps of a sale price after eBay's fees, the printer and the parcel (owner, 22.11.2026: 25%) */
 floor:number
 /** eBay's share of a sale (final value fee + promoted listing), and its fixed fee per order, in the listing currency's cents */
 feeShare:number;feeFixed:number
 /** the share paid for Promoted Listings (cost per sale only: nothing is paid unless it sells); 0 = no campaign */
 adRate:number
 /** most new listings a month (eBay's free listing allowance; beyond it a listing costs money) */
 monthlyCap:number
 /** "buy 2, save x%" on every listing (eBay's volume pricing: free); 0 = off */
 multiBuy:number
 /** print orders go to the printer at once (the card on file pays) — off: the owner approves each one in Printify */
 autoPrint:boolean
 maker:Maker|null
 /** what eBay gave back when the shop set itself up */
 locationKey:string|null
 policies:{fulfillment:string|null;payment:string|null;return:string|null;ownShipping:string|null}
 campaignId:string|null;promotionId:string|null
 /** the eBay category found for each kind of product (by the taxonomy's suggestion), kept */
 categories:Record<string,string>
 /** the shipping service codes eBay offers this marketplace (read once): standard at home, standard abroad */
 services:{home:string|null;abroad:string|null}
}
export type ListingStatus='listed'|'error'|'ended'
/** one shop product on eBay: a single listing, or a group of sizes */
export type EbayListing={productId:string;sku:string;group:boolean;skus:string[];offerIds:string[];listingId:string|null;price:number;currency:string;status:ListingStatus;error?:string;at:string;
 /** the photos it went up with: when the product's mock-ups change (sleeves printed, 14.12.2026), the listing is refreshed */images?:string[]}
/** something the owner holds himself and ships from home */
export type OwnItem={id:string;title:string;description:string;condition:Condition;price:number;quantity:number;photos:string[];category?:string|null;
 status:'draft'|'listed'|'sold'|'error'|'ended';sku:string;offerId:string|null;listingId:string|null;error?:string;createdAt:string;updatedAt:string}
export type OrderLine={lineItemId:string;sku:string;quantity:number;title:string;kind:'print'|'own'|'pf'|'unknown'}
export type EbayOrder={orderId:string;at:string;buyer:string;total:string;lines:OrderLine[];
 /** the print order made at Printify for the printed lines, its state and the parcel's tracking */
 printOrderId:string|null;printStatus:string|null;
 /** the Printful order made for its Printful lines */
 pfOrderId?:number|null;tracking:{carrier:string;number:string}|null;
 /** what still waits: the owner approving the print, the owner posting his own item, nothing */
 waiting:'approve'|'post'|null;shippedToEbay:boolean;toldOwner:boolean;error?:string}
export type EbayRun={at:string;listed:number;repriced:number;orders:number;notes:string[];ok:boolean}
export type EbayDoc={v:1;settings:EbaySettings;listings:EbayListing[];items:OwnItem[];orders:EbayOrder[];runs:EbayRun[];
 /** listings made this month, to keep under the free allowance */
 month:{key:string;made:number}}

export const EMPTY_EBAY:EbayDoc={v:1,settings:{on:false,marketplace:'EBAY_DE',floor:25,feeShare:.13,feeFixed:35,adRate:.03,monthlyCap:50,multiBuy:10,autoPrint:false,maker:null,locationKey:null,
 policies:{fulfillment:null,payment:null,return:null,ownShipping:null},campaignId:null,promotionId:null,categories:{},services:{home:null,abroad:null}},listings:[],items:[],orders:[],runs:[],month:{key:'',made:0}}
/** an SKU says what it is: a printed product (`P-<product>-<variant>`) or the owner's own item (`O-<item>`) */
export const printSku=(productId:string,variantId:number)=>`P-${productId}-${variantId}`.slice(0,50)
export const ownSku=(itemId:string)=>`O-${itemId}`.slice(0,50)
/** a Printful size (its sync variant id) */
export const pfSku=(syncVariantId:number)=>`F-${syncVariantId}`
export function readSku(sku:string):{kind:'print';productId:string;variantId:number}|{kind:'own';itemId:string}|{kind:'pf';sync:number}|{kind:'unknown'}{
 const f=/^F-(\d+)$/.exec(sku);if(f)return {kind:'pf',sync:Number(f[1])}
 const p=/^P-(.+)-(\d+)$/.exec(sku);if(p)return {kind:'print',productId:p[1]!,variantId:Number(p[2])}
 const o=/^O-(.+)$/.exec(sku);if(o)return {kind:'own',itemId:o[1]!}
 return {kind:'unknown'}
}
