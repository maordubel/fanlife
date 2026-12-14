/**
 * Pure decisions of the Printful line: which catalogue products make the full-print set, the price, the size labels, and
 * where on the picture each print area takes its piece. No I/O.
 */
/**
 * THE FULL-PRINT SET (owner, 7.12.2026: "I love FULL PRINT"). Printful's cut-and-sew range, the football jersey first; each
 * row finds its catalogue product by title, so a renamed or retired product is skipped, never guessed.
 */
export const FULL_SET:{key:string;label:string;find:RegExp;avoid?:RegExp}[]=[
 {key:'jersey',label:'Football jersey',find:/^All-Over Print Boxy Football Jersey$/i},
 {key:'tee',label:'T-shirt',find:/^All-Over Print Men'?s (Crew Neck )?T-?Shirt$/i},
 {key:'hoodie',label:'Hoodie',find:/^All-Over Print (Recycled )?Unisex Hoodie$/i},
 {key:'sweatshirt',label:'Sweatshirt',find:/^All-Over Print (Recycled )?Unisex Sweatshirt$/i},
 {key:'shorts',label:'Athletic shorts',find:/^All-Over Print (Men'?s )?(Recycled )?Athletic Shorts$/i},
 {key:'tote',label:'Tote bag',find:/^All-Over Print (Large )?Tote Bag/i},
 {key:'backpack',label:'Backpack',find:/^All-Over Print Backpack$/i},
 {key:'gymbag',label:'Gym bag',find:/^All-Over Print Gym Bag$/i},
 {key:'pillow',label:'Pillow',find:/^All-Over Print Basic Pillow$/i},
 {key:'bandana',label:'Bandana',find:/^All-Over Print Bandana$/i},
 {key:'kids-tee',label:'Kids T-shirt',find:/^All-Over Print Kids Crew Neck T-Shirt$/i},
 {key:'bomber',label:'Bomber jacket',find:/^All-Over Print (Unisex )?Bomber Jacket$/i},
 {key:'bucket',label:'Bucket hat',find:/^All-Over Print (Reversible )?Bucket Hat$/i},
]
export const findCatalog=(list:{id:number;title:string;is_discontinued?:boolean}[],keys:string[])=>keys.flatMap(k=>{
 const row=FULL_SET.find(r=>r.key===k);if(!row)return []
 const hit=list.find(p=>!p.is_discontinued&&row.find.test(p.title.trim())&&!(row.avoid?.test(p.title)));return hit?[{key:k,label:row.label,id:hit.id,title:hit.title}]:[]})
/**
 * THE PRICE, in euro cents: the printer's cost and the parcel to Germany at today's rate, times the shop's mark-up
 * (45%, the same as the Printify line), plus Stripe's card fee, at the next .99 — and shipping is free for the buyer.
 */
export function pfPrice(costCents:number,shipCents:number,markup:number):number{
 const base=(costCents+shipCents)*(1+markup/100),card=base*.015+25
 return Math.max(999,Math.ceil((base+card+1)/100)*100-1)
}
const ORDER=['XXS','XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL']
/** sizes in wearing order; unknown labels after, as Printful gives them */
export function sortSizes<T extends {label:string}>(a:T[]):T[]{const i=(s:string)=>{const k=ORDER.indexOf(s.toUpperCase());return k<0?99:k};return [...a].sort((x,y)=>i(x.label)-i(y.label))}
/**
 * WHERE EACH PRINT AREA TAKES ITS PIECE OF THE PICTURE (fractions of the picture: x, y, w, h). Front and back show the whole
 * scene; a sleeve takes the matching third of the scene; small areas (pocket, hood, collar, straps) take the middle.
 * Printing labels are never filled with the picture.
 */
export function regionFor(placement:string):{x:number;y:number;w:number;h:number}|null{
 const p=placement.toLowerCase()
 if(/label|embroidery/.test(p))return null
 if(/^(front|back|default)$/.test(p)||/front|back/.test(p)&&!/sleeve|pocket|hood/.test(p))return {x:0,y:0,w:1,h:1}
 if(/sleeve_?left|left_?sleeve/.test(p))return {x:0,y:.15,w:.4,h:.7}
 if(/sleeve_?right|right_?sleeve/.test(p))return {x:.6,y:.15,w:.4,h:.7}
 return {x:.25,y:.25,w:.5,h:.5}
}
/**
 * HOW EACH AREA IS DRESSED (owner, 14.12.2026: "the sleeves must be printed too — it was not nice work").
 * scene: the picture's piece, as is. sleeve: the whole scene again as a duotone print — ink to the picture's strongest colour —
 * under a halftone screen, with retro jersey cuff stripes in the picture's own two colours at the hem. trim: a collar, cuff or waistband in the first colour with one cream pin-stripe.
 */
export type ArtStyle='scene'|'sleeve'|'trim'
export function styleFor(placement:string):ArtStyle{
 const p=placement.toLowerCase()
 if(/sleeve/.test(p))return 'sleeve'
 if(/collar|neck|cuff|waist|rib|trim|binding/.test(p)&&!/label/.test(p))return 'trim'
 return 'scene'
}
/** the print files' look: raised when the drawing changes, so Printful fetches new files instead of its cached ones */
export const ART_V=3
/** two colours to dress sleeves and trims with: the most saturated of the picture's tones, and the one furthest from it */
export function pickColours(px:[number,number,number][]):{a:[number,number,number];b:[number,number,number]}{
 const sat=(c:[number,number,number])=>{const mx=Math.max(...c),mn=Math.min(...c);return mx?((mx-mn)/mx)*(0.25+mx/255):0}
 const dist=(x:[number,number,number],y:[number,number,number])=>Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])
 const list=px.filter(c=>Math.max(...c)>60)
 const a=[...(list.length?list:px)].sort((x,y)=>sat(y)-sat(x))[0]??[21,19,15]
 const b=[...px].sort((x,y)=>dist(y,a)-dist(x,a))[0]??[21,19,15]
 return {a,b:dist(a,b)<60?[21,19,15]:b}
}
/** "Matchday Walk · Football jersey" */
export const pfTitle=(design:string,label:string)=>`${design} · ${label}`.slice(0,90)

/** every picture of a finished mock-up task, the front view first, then its extras, then the back and its extras */
export function mockupPictures(m:{placement:string;mockup_url:string;extra?:{title?:string;url:string}[]}[]):{images:string[];back?:string}{
 const front=m.find(x=>x.placement!=='back')??m[0],back=m.find(x=>x.placement==='back'&&x!==front)
 const all=[front,...m.filter(x=>x!==front&&x!==back),back].filter((x):x is NonNullable<typeof x>=>!!x).flatMap(x=>[x.mockup_url,...(x.extra??[]).map(e=>e.url)])
 return {images:[...new Set(all)].slice(0,12),...(back?{back:back.mockup_url}:{})}
}
