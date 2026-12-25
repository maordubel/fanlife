/**
 * THE PRINTFUL LINE (owner, 7.12.2026: "Printful makes an excellent impression; I love FULL PRINT products — connect it to
 * us, on the site and on eBay"). Printful's all-over printed range, made from the owner's library pictures, sold on our own
 * site through our Stripe checkout and printed by Printful's API store "FAN LIFE Site". Kept in the shop's file area as
 * `printful.json`; the token lives in the server-only `shop-secret` area.
 */
/** the picture of a product: one from the owner's library, or a design file he made in Printful (7.12.2026) */
export type PfArt={library:{id:string;name:string}}|{file:{url:string;name:string}}
export const artKey=(a:PfArt)=>'library' in a?`l-${a.library.id.slice(-10)}`:`f-${a.file.url.replace(/[^a-z0-9]/gi,'').slice(-10)}`
/** Printful's own file hosts: the only addresses /api/shop/pf-art reads besides the library */
export const PF_FILE=/^https:\/\/(files\.cdn\.printful\.com|printful-upload\.s3[\w.-]*\.amazonaws\.com|[\w-]+\.cdn\.printful\.com|pfy-prod-image-storage\.s3[\w.-]*\.amazonaws\.com)\//
/** a real mock-up (8.12.2026: products showed an empty card — their only picture was our own print file): the shop shows nothing less */
/** a real, lasting photo: not our own print file, and not one of Printful's temporary mock-up addresses (they expire) */
export const lasting=(i:string)=>!!i&&!i.includes('/api/shop/pf-art')&&!/printful-upload\.s3[^/]*\.amazonaws\.com\/tmp\//i.test(i)
export const hasMockup=(p:{images:string[]})=>p.images.some(lasting)
export type PfSize={id:number;catalogId:number;label:string;price:number}
export type PfProduct={id:string;syncId:number|null;catalogId:number;catalogTitle:string;title:string;description:string;
 art:PfArt;subject:string;images:string[];back?:string;sizes:PfSize[];priceFrom:number;/** the printer's cost and the parcel to Europe (euro cents): no sale goes below it */cost:number;
 status:'making'|'live'|'error';visible:boolean;/** mock-up tasks asked for so far (Printful sometimes returns none: asked again, three times at most) */mockTries?:number;/** made by the owner in Printful's designer and brought in, not made here */imported?:boolean;/** the print files' look it was made with (plan → ART_V); older ones are dressed again */artV?:number;/** times it was begun being dressed again without finishing */artTries?:number;error?:string;mockTask?:string|null;sold?:number;createdAt:string;updatedAt:string}
export type PfOrder={id:string;at:string;email:string;name:string;country:string;lines:{productId:string;size:string;sync:number;qty:number}[];
 paid:number;stripe:string;pfOrderId:number|null;status:'draft'|'confirmed'|'error';error?:string;toldOwner:boolean}
export type PfDoc={v:1;settings:{on:boolean;storeId:number|null;markup:number;autoConfirm:boolean};products:PfProduct[];orders:PfOrder[]}
export const EMPTY_PF:PfDoc={v:1,settings:{on:true,storeId:null,markup:45,autoConfirm:false},products:[],orders:[]}
/** the public id of a Printful product (kept apart from Printify's ids) */
export const isPfId=(id:string)=>id.startsWith('pf-')
