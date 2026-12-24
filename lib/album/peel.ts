/**
 * THE ALBUM — a sheet folded by its corner (24.12.2026). The corner follows the thumb: the fold is the line half-way
 * between where the corner was and where the thumb is, what lies past it is turned over, and its underside is the same
 * shape mirrored across the fold. Pure geometry in pixels: StickScene draws `keep` (the face still lying down) and `flap`
 * (the gummed underside in the air), shaded from the fold (`mid`) to the lifted corner (`tip`).
 */
export type Pt=readonly [number,number]
export type Fold={keep:Pt[];flap:Pt[];mid:Pt;tip:Pt;/** how much of the way to letting go, 0..1 */k:number}
/** past this share the gum lets go by itself */
export const LET_GO=.72
const mirror=([x,y]:Pt,[mx,my]:Pt,nx:number,ny:number):Pt=>{const d=(x-mx)*nx+(y-my)*ny;return [x-2*d*nx,y-2*d*ny]}
/** the part of a polygon on one side of the line through `m` with normal `n` (one edge of Sutherland–Hodgman) */
function side(poly:readonly Pt[],m:Pt,nx:number,ny:number,sign:1|-1):Pt[]{
 const f=(p:Pt)=>sign*((p[0]-m[0])*nx+(p[1]-m[1])*ny),out:Pt[]=[]
 poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length]!,fa=f(a),fb=f(b)
  if(fa>=0)out.push(a)
  if((fa>0&&fb<0)||(fa<0&&fb>0)){const t=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}})
 return out
}
/** the bottom-right corner of a w×h sheet taken to `to`. A thumb pushed outward folds nothing. */
export function foldCorner(w:number,h:number,to:Pt):Fold|null{
 const dx=w-to[0],dy=h-to[1],len=Math.hypot(dx,dy)
 if(!(w>0&&h>0)||len<2||(dx<=0&&dy<=0))return null
 const nx=dx/len,ny=dy/len,mid:Pt=[(w+to[0])/2,(h+to[1])/2],sheet:Pt[]=[[0,0],[w,0],[w,h],[0,h]]
 return {keep:side(sheet,mid,nx,ny,-1),flap:side(sheet,mid,nx,ny,1).map(p=>mirror(p,mid,nx,ny)),mid,tip:to,k:Math.min(1,len/(Math.hypot(w,h)*1.1))}
}
export const clip=(p:readonly Pt[])=>p.length<3?'polygon(0 0)':`polygon(${p.map(([x,y])=>`${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`
export const points=(p:readonly Pt[])=>p.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
/** the thumb's path when the album peels it for you: a slight arc from the corner up across the sheet, k 0..1 */
export const autoThumb=(w:number,h:number,k:number):Pt=>[w-w*.95*k,h-h*(.86*k+.14*Math.sin(Math.PI*k))]
