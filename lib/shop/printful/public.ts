import {saleFor,salePrice,type Sale} from '../sales'
import type {PublicProduct} from '../types'
import {artKey,type PfProduct} from './types'

/** a Printful product as the sales see it: a catalogue product of FAN LIFE's own range, its library design */
const asShop=(p:PfProduct)=>({subject:p.subject,kind:'more' as const,blueprint:{id:p.catalogId,title:p.catalogTitle},art:('library' in p.art?p.art:{upload:{id:artKey(p.art),name:p.art.file.name,preview:p.art.file.url,width:1,height:1}}),shelves:undefined,clubs:undefined})
/** the running sale's percentage for this product, or 0 */
export const saleOf=(sales:Sale[]|undefined,p:PfProduct)=>saleFor(asShop(p) as never,sales)?.percent??0
/** what the public shop shows of a Printful product: the same card and page as every product, priced in euros, sizes on our page */
export function toPublicPf(p:PfProduct,sales:Sale[]|undefined):PublicProduct{
 const s=saleFor(asShop(p) as never,sales),cut=(c:number)=>s?salePrice(c,p.cost,s.percent):c
 return {id:p.id,subject:p.subject,kind:'more',title:p.title,description:p.description,image:p.images.find(i=>!i.includes('/api/shop/pf-art'))!,images:p.images.filter(i=>!i.includes('/api/shop/pf-art')).slice(0,10),...(p.back?{back:p.back}:{}),
  shelf:/kid/i.test(p.catalogTitle)?'kids':/bag|backpack|bandana|tote|hat|cap|beanie/i.test(p.catalogTitle)?'gear':/pillow|towel|blanket/i.test(p.catalogTitle)?'home':'wear',
  design:artKey(p.art),since:p.createdAt,sold:p.sold??0,...(s?{sale:s.id,was:p.priceFrom}:{}),priceFrom:cut(p.priceFrom),currency:'EUR',
  url:`/shop/p/${encodeURIComponent(p.id)}#buy`,eur:null,europe:true,madeIn:null,pf:{sizes:p.sizes.map(z=>({id:z.id,label:z.label,price:cut(z.price)}))}}
}
