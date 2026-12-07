/**
 * THE PRINTFUL LINE (owner, 7.12.2026: "Printful makes an excellent impression; I love FULL PRINT products — connect it to
 * us, on the site and on eBay"). Printful's all-over printed range, made from the owner's library pictures, sold on our own
 * site through our Stripe checkout and printed by Printful's API store "FAN LIFE Site". Kept in the shop's file area as
 * `printful.json`; the token lives in the server-only `shop-secret` area.
 */
export type PfSize={id:number;catalogId:number;label:string;price:number}
export type PfProduct={id:string;syncId:number|null;catalogId:number;catalogTitle:string;title:string;description:string;
 art:{library:{id:string;name:string}};subject:string;images:string[];back?:string;sizes:PfSize[];priceFrom:number;/** the printer's cost and the parcel to Europe (euro cents): no sale goes below it */cost:number;
 status:'making'|'live'|'error';visible:boolean;error?:string;mockTask?:string|null;sold?:number;createdAt:string;updatedAt:string}
export type PfOrder={id:string;at:string;email:string;name:string;country:string;lines:{productId:string;size:string;sync:number;qty:number}[];
 paid:number;stripe:string;pfOrderId:number|null;status:'draft'|'confirmed'|'error';error?:string;toldOwner:boolean}
export type PfDoc={v:1;settings:{on:boolean;storeId:number|null;markup:number;autoConfirm:boolean};products:PfProduct[];orders:PfOrder[]}
export const EMPTY_PF:PfDoc={v:1,settings:{on:true,storeId:null,markup:45,autoConfirm:false},products:[],orders:[]}
/** the public id of a Printful product (kept apart from Printify's ids) */
export const isPfId=(id:string)=>id.startsWith('pf-')
