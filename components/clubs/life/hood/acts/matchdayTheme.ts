import {MATCH_LOOK} from '@/lib/life/hood/acts/scenes/matchLook'
/** All activities use the primary supplied by LIFE. The city labels the venue, never the shirt. */
export function matchdayTheme(colour:string,city?:string,club?:string){
 const hex=colour.trim().replace(/^#/,'')
 const primary=/^[a-f0-9]{6}$/i.test(hex)?'#'+hex:/^[a-f0-9]{3}$/i.test(hex)?'#'+hex.split('').map(x=>x+x).join(''):MATCH_LOOK.ink
 const rgb=[1,3,5].map(i=>parseInt(primary.slice(i,i+2),16))
 const light=rgb.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]!*(c<=10?c/3294.6:((c/255+.055)/1.055)**2.4),0)
 const ink=light>.179?MATCH_LOOK.onLight:MATCH_LOOK.onDark
 const label=city==='athens'?'ATHENS':city==='atlas'?'TEL AVIV':club?.toUpperCase()||'MATCHDAY'
 return {primary,ink,label,rgb,vars:{'--team':primary,'--on-team':ink}}
}
export type MatchdayTheme=ReturnType<typeof matchdayTheme>

/** Transfer dye only once on load. Preserve luminance, pitch, skin and neutral highlights. */
export function tintStand(p:Uint8ClampedArray,rgb:number[],width=0){
 const max=Math.max(1,...rgb)
 for(let i=0;i<p.length;i+=4){
   const r=p[i]!,g=p[i+1]!,b=p[i+2]!
   if(r<=g+9||r<=b+6||g-b>Math.max(9,(r-g)*.48))continue
   // Coordinates in the uncropped terrace plate. Protect faces and arms under flare light.
   const x=(i/4%width)*844/width,y=Math.floor(i/4/width)*844/width-42
   const skin=width?Math.max(0,Math.min(1,Math.max(
     Math.min(59-x,211-y),Math.min(x-745,253-y),
     Math.min(y-55,213-y,36-Math.abs(x-(119-y*.12))),
     Math.min(y-67,152-y,x-779),
     Math.min(y-329,x-152,265-x),Math.min(x-600,692-x,y-247,359-y),
     Math.min(y-215,315-y,x-127,234-x)
   )/12)):0
   const mix=Math.max(0,Math.min(1,(r-g-9)/22,(r-b-6)/18,(r-29)/34,
      (b-g+(r-g)*.48+4)/13,1-skin+skin*Math.max(0,((b-g)/(r-g)+.06)*4)))
   const base=Math.min(g,b),shade=r-base
   for(let j=0;j<3;j++)p[i+j]=p[i+j]!*(1-mix)+mix*(base+shade*rgb[j]!/max)
 }
}
export function paintStand(canvas:HTMLCanvasElement,theme:MatchdayTheme){
 const image=new Image()
 image.onload=()=>{
   canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
   const ctx=canvas.getContext('2d')
   if(!ctx)return
   ctx.drawImage(image,0,0)
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
   tintStand(pixels.data,theme.rgb,canvas.width)
   ctx.putImageData(pixels,0,0)
 }
 image.src='/life/terrace/stand.webp'
 return ()=>{image.onload=null}
}
