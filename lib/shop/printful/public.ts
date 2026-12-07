import {saleFor,salePrice,type Sale} from '../sales'
import type {PublicProduct} from '../types'
import type {PfProduct} from './types'

/** a Printful product as the sales see it: a catalogue product of FAN LIFE's own range, its library design */
const asShop=(p:PfProduct)=>({subject:p.subject,kind:'more' as const,blueprint:{id:p.catalogId,title:p.catalogTitle},art:p.art,shelves:undefined,clubs:undefined})
/** the running sale's percentage for this product, or 0 */
export const saleOf=(sales:Sale[]|undefined,p:PfProduct)=>saleFor(asShop(p) as never,sales)?.percent??0
/** what the public shop shows of a Printful product: the same card and page as every product, priced in euros, sizes on our page */
export function toPublicPf(p:PfProduct,sales:Sale[]|undefined):PublicProduct{
 const s=saleFor(asShop(p) as never,sales),cut=(c:number)=>s?salePrice(c,p.cost,s.percent):c
 return {id:p.id,subject:p.subject,kind:'more',title:p.title,description:p.description,image:p.images[0]!,images:p.images.slice(0,4),...(p.back?{back:p.back}:{}),
  shelf:/kid/i.test(p.catalogTitle)?'kids':/bag|backpack|bandana|tote/i.test(p.catalogTitle)?'gear':/pillow/i.test(p.catalogTitle)?'home':'wear',
  design:`l-${p.art.library.id.slice(-10)}`,since:p.createdAt,sold:p.sold??0,...(s?{sale:s.id,was:p.priceFrom}:{}),priceFrom:cut(p.priceFrom),currency:'EUR',
  url:`/shop/p/${encodeURIComponent(p.id)}#buy`,eur:null,europe:true,madeIn:null,pf:{sizes:p.sizes.map(z=>({id:z.id,label:z.label,price:cut(z.price)}))}}
}
