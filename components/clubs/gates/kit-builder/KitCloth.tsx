'use client'
import {useId,type PointerEvent} from 'react'
import {DOUBLE_HOME_RED,DOUBLE_HOME_VIEWBOX,HapoelDoubleShirt} from '@/components/kit/HapoelDoubleShirt'
import {sponsorLines,SPONSOR_FONT} from '@/lib/clubs/sponsor-type'
import {fitMark,sponsorMark,type Mark,type SponsorContext} from '@/lib/clubs/marks'
import {SLOTS,colourHex,darken,lightCloth,placeSponsor,wordmark,type ClothSpec,type CollarId,type PatternId,type ShirtOutline,type SlotKey,type SponsorBox} from '@/lib/clubs/kit-model'
import {kitMark} from '@/lib/clubs/kit-parts'

/**
 * The FAN LIFE garment — the Worker's `KitPlate` anatomy (curved silhouette, drawn folds, dashed seams, a knit under
 * everything; patterns are full-bleed shapes the garment clips) on the generic `ClothSpec` any club can fill.
 * Uses sourced marks when the archive has matching artwork and lettering for other documented names. Used by gates 4 and 5.
 */
const SLEEVE_L='M104 54C84 62 62 92 46 132C54 144 66 152 82 156C88 140 90 126 92 112C94 92 100 74 104 54Z'
const SLEEVE_R='M216 54C236 62 258 92 274 132C266 144 254 152 238 156C232 140 230 126 228 112C226 92 220 74 216 54Z'
const BODY='M136 48C126 49 114 51 104 54C100 74 94 92 92 112C88 150 84 190 86 292C120 300 200 300 234 292C236 190 232 150 228 112C226 92 220 74 216 54C206 51 194 49 184 48C178 68 142 68 136 48Z'
const BODY_BACK='M136 48C126 49 114 51 104 54C100 74 94 92 92 112C88 150 84 190 86 292C120 300 200 300 234 292C236 190 232 150 228 112C226 92 220 74 216 54C206 51 194 49 184 48C178 58 142 58 136 48Z'
const NECK='M136 48C142 70 178 70 184 48'
const NECK_BACK='M136 48C142 58 178 58 184 48'
const CUFFS='M52 125C60 137 70 147 85 152M268 125C260 137 250 147 235 152'
const GARMENT={x:46,y:48,w:228,h:250}

function shirtFrame(outline:ShirtOutline|undefined){
 if(!outline)return GARMENT
 const w=Math.min(GARMENT.w,GARMENT.h*outline.aspect),h=w/outline.aspect
 return {x:160-w/2,y:GARMENT.y+(GARMENT.h-h)/2,w,h}
}

export function moveKitLight(event:PointerEvent<HTMLElement>){
 if(event.pointerType!=='mouse'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const stage=event.currentTarget
 const bounds=stage.getBoundingClientRect()
 stage.style.setProperty('--kit-light-x',`${100*(event.clientX-bounds.left)/bounds.width}%`)
 stage.style.setProperty('--kit-light-y',`${100*(event.clientY-bounds.top)/bounds.height}%`)
}
export function resetKitLight(event:PointerEvent<HTMLElement>){
 event.currentTarget.style.removeProperty('--kit-light-x')
 event.currentTarget.style.removeProperty('--kit-light-y')
}

export type ClothProps={spec:ClothSpec;view?:'front'|'back';/** slots still to be filled, drawn as a dashed frame */missing?:SlotKey[];texture?:boolean;title?:string;className?:string;/** letters printed in the crest slot when `spec.crest` is on */monogram?:string;/** the club's own crest, printed in the crest slot instead of the monogram */crestSrc?:string|null;viewBox?:string;sponsorContext?:SponsorContext;sponsorBox?:SponsorBox;shirtOutline?:ShirtOutline}

export function KitCloth({spec,view='front',missing=[],texture=true,title,className,monogram='',crestSrc=null,viewBox='20 30 300 285',sponsorContext,sponsorBox,shirtOutline}:ClothProps){
 const uid=useId().replace(/:/g,''),id=(n:string)=>`${n}-${uid}`
 const baseHex=spec.base?colourHex(spec.base):null,trimHex=spec.trim?colourHex(spec.trim):null
 const baseFill=baseHex??'var(--mag-card)'
 // a pattern in the second colour; with none, woven tonal into the cloth itself
 const patternInk=trimHex??(baseHex?darken(baseHex):'var(--mag-muted)')
 const inkOf=(w:'base'|'trim')=>w==='trim'?(trimHex??(baseHex?darken(baseHex,0.3):'var(--mag-muted)')):baseFill
 const sleeve=inkOf(spec.sleeveInk),collar=inkOf(spec.collarInk)
 const light=lightCloth(spec.base),text=light?'var(--mag-ink)':'var(--mag-white)'
 const gone=new Set(missing),back=view==='back'
 const printContext=sponsorContext?{...sponsorContext,base:spec.base}:undefined
 const outline=back?undefined:shirtOutline,frame=shirtFrame(outline)
 const outlineTransform=`translate(${frame.x} ${frame.y}) scale(${frame.w/100} ${frame.h/100})`
 const sponsorSlot=sponsorBox?placeSponsor(sponsorBox,frame):undefined
 if(!back&&spec.base&&spec.pattern==='twin-stripe'&&sponsorContext?.club==='hapoel-tel-aviv'&&sponsorContext.season==='1999/00'&&sponsorContext.variant==='home'){
  const makerSrc=!gone.has('maker')&&spec.maker?.toLowerCase()==='nike'?'/club-kits/marks/nike-swoosh-white.svg':undefined
  const sponsorSrc=!gone.has('sponsor')&&spec.sponsor?sponsorMark(spec.sponsor,sponsorContext)?.src:undefined
  return <svg viewBox={DOUBLE_HOME_VIEWBOX} preserveAspectRatio="xMidYMid meet" className={className} role={title?'img':'presentation'} aria-label={title} aria-hidden={title?undefined:true} data-cloth-view={view} data-cloth-base={spec.base} data-cloth-pattern={spec.pattern}>
   <HapoelDoubleShirt base={spec.base==='red'?DOUBLE_HOME_RED:baseFill} stripes={patternInk} texture={texture} crest={spec.crest&&!gone.has('crest')} makerSrc={makerSrc} sponsorSrc={sponsorSrc}>
    {!makerSrc&&<g transform="translate(112 73) scale(1.6)">{gone.has('maker')?<Gap slot="maker"/>:<Word slot="maker" text={spec.maker} ink={text} halo={baseFill} size={12} markId={id('maker')}/>}</g>}
    {!sponsorSrc&&<g transform="translate(191 136) scale(1.2)">{gone.has('sponsor')?<Gap slot="sponsor"/>:<Word slot="sponsor" text={spec.sponsor} ink={text} halo={baseFill} size={26} markId={id('sponsor')} sponsorContext={sponsorContext}/>}</g>}
   </HapoelDoubleShirt>
  </svg>
 }
 return <svg viewBox={viewBox} preserveAspectRatio="xMidYMid meet" className={className} role={title?'img':'presentation'} aria-label={title} aria-hidden={title?undefined:true} data-cloth-view={view} data-cloth-base={spec.base??'blank'} data-cloth-pattern={spec.pattern}>
  <defs>
   <clipPath id={id('cut')}>{outline?<path d={outline.path} transform={outlineTransform}/>:<><path d={back?BODY_BACK:BODY}/><path d={SLEEVE_L}/><path d={SLEEVE_R}/></>}</clipPath>
   {!outline&&spec.sleeveInk==='trim'&&<clipPath id={id('body')}><path d={back?BODY_BACK:BODY}/></clipPath>}
   {texture&&spec.base&&<>
    <linearGradient id={id('folds')} x1="0" x2="1" y1="0" y2="0">
     <stop offset="0" stopColor="var(--mag-ink)" stopOpacity=".24"/>
     <stop offset=".18" stopColor="var(--mag-ink)" stopOpacity=".11"/>
     <stop offset=".39" stopColor="var(--mag-white)" stopOpacity=".08"/>
     <stop offset=".56" stopColor="var(--mag-white)" stopOpacity=".16"/>
     <stop offset=".78" stopColor="var(--mag-ink)" stopOpacity=".04"/>
     <stop offset="1" stopColor="var(--mag-ink)" stopOpacity=".24"/>
    </linearGradient>
    <linearGradient id={id('drape')} x1="0" x2="0" y1="0" y2="1">
     <stop offset="0" stopColor="var(--mag-white)" stopOpacity=".19"/>
     <stop offset=".37" stopColor="var(--mag-white)" stopOpacity="0"/>
     <stop offset=".8" stopColor="var(--mag-ink)" stopOpacity="0"/>
     <stop offset="1" stopColor="var(--mag-ink)" stopOpacity=".2"/>
    </linearGradient>
    <pattern id={id('knit')} width="4" height="4" patternUnits="userSpaceOnUse">
     <path d="M1 0v2m2 0v2" fill="none" stroke="var(--mag-white)" strokeOpacity=".17" strokeWidth=".45"/>
     <path d="M2 0v2m2 0v2M0 2v2" fill="none" stroke="var(--mag-ink)" strokeOpacity=".13" strokeWidth=".45"/>
    </pattern>
   </>}
  </defs>
  {outline?<path d={outline.path} transform={outlineTransform} fill={baseFill} stroke="var(--mag-ink)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" data-kit-outline/>:<>
   <path d={SLEEVE_L} fill={sleeve} stroke="var(--mag-ink)" strokeWidth="2" strokeLinejoin="round"/>
   <path d={SLEEVE_R} fill={sleeve} stroke="var(--mag-ink)" strokeWidth="2" strokeLinejoin="round"/>
   <path d={back?BODY_BACK:BODY} fill={baseFill} stroke="var(--mag-ink)" strokeWidth="2" strokeLinejoin="round" strokeDasharray={spec.base?undefined:'6 4'}/>
  </>}
  <g clipPath={`url(#${id('cut')})`}>
   <g data-kit-layer="pattern" clipPath={!outline&&spec.sleeveInk==='trim'?`url(#${id('body')})`:undefined}>
    <Pattern id={spec.pattern} ink={patternInk}/>
   </g>
   {texture&&spec.base&&<g data-kit-layer="fabric" aria-hidden="true">
    <rect x="46" y="48" width="228" height="250" fill={`url(#${id('folds')})`}/>
    <rect x="46" y="48" width="228" height="250" fill={`url(#${id('drape')})`}/>
    <rect x="46" y="48" width="228" height="250" fill={`url(#${id('knit')})`}/>
    {!outline&&<g fill="none" stroke="var(--mag-white)" strokeOpacity=".22" strokeWidth=".85" strokeLinecap="round">
     <path d="M107 59C96 80 91 101 90 126M213 59C224 80 229 101 230 126"/>
     <path d="M92 283C126 292 194 292 228 283"/>
    </g>}
   </g>}
   {!outline&&<g data-kit-layer="stitching" fill="none" stroke="var(--mag-ink)" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="3 2.5">
    <path d="M96 112C98 90 102 72 106 56"/><path d="M224 112C222 90 218 72 214 56"/><path d="M88 285C122 294 198 294 232 285"/><path d="M56 128C64 140 74 149 88 154"/><path d="M264 128C256 140 246 149 232 154"/>
   </g>}
  </g>
  {!outline&&<><Collar id={spec.collar} colour={collar} back={back}/>
   <path d={CUFFS} fill="none" stroke={sleeve} strokeWidth="7"/>
   <path d={CUFFS} fill="none" stroke="var(--mag-ink)" strokeWidth="1.2" opacity="0.7"/>
  </>}
  {back?<Back name={spec.name} number={spec.number} ink={text} halo={baseFill}/>:<g data-kit-layer="prints" clipPath={`url(#${id('cut')})`}>
   {gone.has('maker')?<Gap slot="maker"/>:<Word slot="maker" text={spec.maker} ink={text} halo={baseFill} size={12} markId={id('maker')}/>}
   {gone.has('crest')?<Gap slot="crest"/>:spec.crest?<Crest letters={monogram} src={spec.crestArt??crestSrc} ink={lightCloth(spec.trim??spec.base)?'var(--mag-ink)':'var(--mag-white)'} fill={trimHex??baseFill} halo={baseFill}/>:null}
   {gone.has('sponsor')?<Gap slot="sponsor" box={sponsorSlot}/>:<Word slot="sponsor" text={spec.sponsor} ink={text} halo={baseFill} size={26} markId={id('sponsor')} sponsorContext={printContext} box={sponsorSlot}/>}
  </g>}
 </svg>
}

function Gap({slot,box}:{slot:SlotKey;box?:SponsorBox}){const b=box??SLOTS[slot];return <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="var(--mag-navy)" fillOpacity="0.1" stroke="var(--mag-navy)" strokeWidth="2" strokeDasharray="5 4" data-gap={slot}/>}

/** a real mark in the cloth's contrast ink (vectors and mono rasters) or as it is (colour rasters); `halo` cuts it out of a pattern */
function MarkArt({mark,cx,cy,w,h,ink,halo,id,logo,slot}:{mark:Mark;cx:number;cy:number;w:number;h:number;ink:string;halo:string;id:string;logo:string;slot:string}){
 const f=fitMark(mark,cx,cy,w,h),[x0,y0,vw,vh]=mark.viewBox.split(' ').map(Number) as [number,number,number,number]
 if(mark.kind==='raster'||mark.kind==='svg'){
  const img=<image href={mark.src} x={x0} y={y0} width={vw} height={vh} preserveAspectRatio="xMidYMid meet"/>
  return <g data-mark={slot} data-logo={logo} transform={f.transform}>{mark.print==='mono'?<><mask id={id} style={mark.kind==='svg'?{maskType:'alpha'}:undefined} maskUnits="userSpaceOnUse" x={x0} y={y0} width={vw} height={vh}>{img}</mask><rect x={x0} y={y0} width={vw} height={vh} fill={ink} mask={`url(#${id})`}/></>:img}</g>
 }
 const d=mark.d??''
 return <g data-mark={slot} data-logo={logo} transform={f.transform}>{mark.kind==='stroke'?<><path d={d} fill="none" stroke={halo} strokeOpacity="0.5" strokeWidth={(mark.strokeWidth??8)+5} strokeLinejoin="round"/><path d={d} fill="none" stroke={ink} strokeWidth={mark.strokeWidth} strokeLinejoin="round"/></>:<><path d={d} fill={halo} fillOpacity="0.5" stroke={halo} strokeOpacity="0.5" strokeWidth={1.6/f.k} strokeLinejoin="round"/><path d={d} fill={ink}/></>}</g>
}

/** a documented name, lettered on the cloth and condensed (never overflowing) into its slot; a halo cuts it out of any pattern */
function Word({slot,text,ink,halo,size,markId,sponsorContext,box}:{slot:SlotKey;text:string|null;ink:string;halo:string;size:number;markId:string;sponsorContext?:SponsorContext;box?:SponsorBox}){
 if(!text)return null
 const b=box??SLOTS[slot]
 // the sponsor slot takes the documented lettering (weight, case, tracking, line breaks); the maker stays plain capitals
 if(slot==='sponsor'){
  const sm=kitMark({maker:null,sponsor:text},'sponsor',sponsorContext)?.art
  if(sm?.replace){const ar=(q=>q[2]!/q[3]!)(sm.viewBox.split(' ').map(Number));return <MarkArt mark={sm} cx={b.x+b.w/2} cy={b.y+b.h/2} w={box?b.w:Math.min(b.w-6,26*ar)} h={box?b.h:26} ink={ink} halo={halo} id={markId} logo={text.toLowerCase()} slot="sponsor"/>}
  const ls=sponsorLines(text),n=ls.length,cx=b.x+b.w/2,sz0=box?b.h/(n>1?1.55:0.76):n>1?size*0.86:size*1.1
  let y=b.y+(n>1?-1:b.h/2+sz0*0.34)+(n>1?sz0*0.8:0)
  return <g data-mark={slot}>{ls.map((l,i)=>{
   let sz=sz0*l.scale;const est=l.t.length*sz*(l.fam==='cond'?0.42:0.6)*(1+l.track),over=est>b.w
   const yy=y;y+=sz0*l.scale*0.98
   return <text key={i} x={cx} y={yy} textAnchor="middle" fill={ink} stroke={halo} strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" textLength={over||(box&&n===1)?b.w:undefined} lengthAdjust="spacingAndGlyphs" fontStyle={l.italic?'italic':undefined} style={{fontFamily:SPONSOR_FONT[l.fam],fontWeight:l.weight,fontSize:sz,letterSpacing:over?0:l.track*sz}} data-w={Math.round(Math.min(est,b.w))}>{l.t}</text>})}</g>
 }
 if(slot==='maker'){
  const m=kitMark({maker:text,sponsor:null},'maker')?.art
  if(m){const ar=(q=>q[2]!/q[3]!)(m.viewBox.split(' ').map(Number));return <MarkArt mark={m} cx={b.x+b.w/2} cy={b.y+b.h/2} w={ar>3?36:(m.kind==='stroke'?30:26)} h={ar>3?10:16} ink={ink} halo={halo} id={markId} logo={text.toLowerCase()} slot="maker"/>}
 }
 const s=wordmark(text),est=s.length*size*0.66,w=Math.min(est,b.w)
 return <text x={b.x+b.w/2} y={b.y+b.h/2+size*0.36} textAnchor="middle" fill={ink} stroke={halo} strokeWidth="4" strokeLinejoin="round" paintOrder="stroke" textLength={est>b.w?b.w:undefined} lengthAdjust="spacingAndGlyphs" style={{fontFamily:'var(--mag-body)',fontWeight:800,fontSize:size,letterSpacing:est>b.w?0:1}} data-mark={slot} data-w={Math.round(w)}>{s}</text>
}
function Crest({letters,ink,fill,halo,src}:{letters:string;ink:string;fill:string;halo:string;src?:string|null}){
 const b=SLOTS.crest,cx=b.x+b.w/2,cy=b.y+b.h/2
 if(src)return <image data-mark="crest" href={src} x={cx-16} y={b.y-1} width={32} height={42} preserveAspectRatio="xMidYMid meet"/>
 return <g data-mark="crest"><circle cx={cx} cy={cy} r={19} fill={fill} stroke={halo} strokeWidth="3" paintOrder="stroke"/><circle cx={cx} cy={cy} r={19} fill="none" stroke={ink} strokeWidth="1.5"/><text x={cx} y={cy+5} textAnchor="middle" fill={ink} style={{fontFamily:'var(--mag-display)',fontSize:14,fontWeight:700}}>{letters.slice(0,3)}</text></g>
}
function Back({name,number,ink,halo}:{name:string|null;number:number|null;ink:string;halo:string}){
 return <g data-mark="back">
  {name&&<text x="160" y="112" textAnchor="middle" fill={ink} stroke={halo} strokeWidth="4" paintOrder="stroke" textLength={name.length>9?120:undefined} lengthAdjust="spacingAndGlyphs" style={{fontFamily:'var(--mag-body)',fontWeight:800,fontSize:20,letterSpacing:2}}>{wordmark(name)}</text>}
  {number!==null&&<text x="160" y="210" textAnchor="middle" fill={ink} stroke={halo} strokeWidth="5" paintOrder="stroke" style={{fontFamily:'var(--mag-display)',fontWeight:700,fontSize:number>9?96:112}}>{number}</text>}
 </g>
}

function Collar({id,colour,back}:{id:CollarId;colour:string;back:boolean}){
 const neck=back?NECK_BACK:NECK
 if(id==='v-neck'&&!back)return <><path d="M136 48L160 88L184 48" fill="none" stroke={colour} strokeWidth="11" strokeLinejoin="round"/><path d="M136 48L160 88L184 48" fill="none" stroke="var(--mag-ink)" strokeWidth="1.5"/></>
 if(id==='polo'&&!back)return <><path d="M132 44L160 82L188 44" fill="none" stroke={colour} strokeWidth="16" strokeLinejoin="round"/><path d={neck} fill="none" stroke={colour} strokeWidth="11"/><path d="M158 52V86" stroke="var(--mag-ink)" strokeWidth="1.4"/><path d={neck} fill="none" stroke="var(--mag-ink)" strokeWidth="1.5"/></>
 return <><path d={neck} fill="none" stroke={colour} strokeWidth="11"/><path d={neck} fill="none" stroke="var(--mag-ink)" strokeWidth="1.5"/></>
}

/** Fifteen cuts, each a full-bleed shape the garment clips — a hoop is a rectangle across the whole board and the shirt decides what it looks like on a sleeve. */
function Pattern({id,ink}:{id:PatternId;ink:string}){
 switch(id){
  case 'solid':return null
  case 'hoops':return <g fill={ink}>{[44,96,148,200,252].map(y=><rect key={y} x="20" y={y} width="300" height="26"/>)}</g>
  case 'hoop-tonal':return <g fill={ink}>{[120,186,252].map(y=><rect key={y} x="20" y={y} width="300" height="26"/>)}</g>
  case 'stripe-wide':return <g fill={ink}>{[92,140,188,236,284].map(x=><rect key={x} x={x} y="20" width="24" height="300"/>)}</g>
  case 'twin-stripe':return <g fill={ink}><rect x="146" y="20" width="10" height="300"/><rect x="166" y="20" width="10" height="300"/></g>
  case 'pinstripe':return <g fill={ink}>{[106,133,160,187,214,241].map(x=><rect key={x} x={x} y="20" width="4" height="300"/>)}</g>
  case 'sash':return <path d="M20 250L250 30H310L70 300Z" fill={ink}/>
  case 'diagonal':return <g fill={ink} opacity="0.85">{[-120,-80,-40,0,40,80,120,160,200,240].map(o=><path key={o} d={`M${o} 320L${o+120} 20H${o+132}L${o+12} 320Z`}/>)}</g>
  case 'quarters':return <g fill={ink}><rect x="160" y="20" width="180" height="150"/><rect x="20" y="170" width="140" height="150"/></g>
  case 'halves':return <rect x="160" y="20" width="180" height="300" fill={ink}/>
  case 'chest-band':return <g fill={ink}><rect x="20" y="152" width="300" height="52"/><rect x="20" y="144" width="300" height="4"/><rect x="20" y="210" width="300" height="4"/></g>
  case 'shoulder-panel':return <g fill={ink}><path d="M100 50C120 42 200 42 220 50C224 80 229 102 233 120C206 110 114 110 87 120C91 102 96 80 100 50Z"/><path d="M90 128C88 190 87 250 87 300H98C98 248 97 190 101 130Z"/><path d="M230 128C232 190 233 250 233 300H222C222 248 223 190 219 130Z"/></g>
  case 'side-panel':return <g fill={ink}><path d="M86 112C96 118 104 130 108 146C102 190 100 240 100 300H86C84 230 84 170 86 112Z"/><path d="M234 112C224 118 216 130 212 146C218 190 220 240 220 300H234C236 230 236 170 234 112Z"/></g>
  case 'checks':return <g fill={ink}>{Array.from({length:9*9},(_,i)=>{const x=i%9,y=Math.floor(i/9);return (x+y)%2===0?<rect key={i} x={20+x*34} y={20+y*34} width="34" height="34"/>:null})}</g>
  case 'chevron':return <g fill="none" stroke={ink} strokeWidth="11">{[130,162,194,226].map(y=><path key={y} d={`M80 ${y}L160 ${y+34}L240 ${y}`}/>)}</g>
  default:return null
 }
}
