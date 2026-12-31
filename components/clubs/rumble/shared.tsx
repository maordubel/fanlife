'use client'
import {hand,seatHushed} from '@/components/highlights/seat'
import {useCallback,useEffect,useRef,useState} from 'react'
import {ROLE_FAMILY,roleOf} from '@/lib/legends/roles'
import {familyLabel} from '@/lib/clubs/display-name'
import type {GameCopy} from '@/lib/clubs/game-copy'
import type {Pos,RumbleCard} from '@/lib/clubs/rumble'
import {kitFor,type KitContext,type RumbleWardrobe} from '@/lib/clubs/rumble-kit'
import {KitPlate} from '@/components/clubs/games/KitPlate'
import {KitCloth} from '@/components/clubs/gates/kit-builder/KitCloth'
import {documentedCloth} from '@/lib/clubs/kit-model'
import {KIT_ART_VERSION} from '@/lib/clubs/kit-art-version'

/** a key of the club game copy, filled — the English UI never reaches for a Worker string */
export function tr(copy:GameCopy,key:string,vars:Record<string,string|number>={}):string{
 const raw=(copy as Record<string,string>)[key]??key
 return raw.replace(/\{(\w+)\}/g,(_,k:string)=>k in vars?String(vars[k]):`{${k}}`)
}
export {nameLabeler} from '@/lib/clubs/display-name'
export const money=(m:number)=>`€${m}M`
export const posName=(copy:GameCopy,p:Pos)=>tr(copy,`rr.pos.${p}`)
export const posShort=(copy:GameCopy,p:Pos)=>tr(copy,`rr.short.${p}`)
/** a man's exact role where a source states it and it agrees with his family (lib/legends/roles.ts, the Legends census) — CB, FB, DM, CM, AM, W, ST; else his family */
export const rolePos=(copy:GameCopy,c:{id:string;position:Pos})=>{const r=roleOf(c.id);return r&&ROLE_FAMILY[r]===c.position?tr(copy,`rr.role.${r}`):posShort(copy,c.position)}
/** the name a shirt carries on the pitch: the last word, as the terraces say it */
export const shortName=(name:string,label:(n:string)=>string=familyLabel)=>label(name)
export function years(copy:GameCopy,c:Pick<RumbleCard,'fromYear'|'toYear'>):string{
 if(c.fromYear===null&&c.toYear===null)return tr(copy,'rr.yearsUnknown')
 if(c.fromYear===c.toYear)return String(c.fromYear)
 return `${c.fromYear??''}–${c.toYear??''}`
}

/** `prefers-reduced-motion`, read after mount so the server and the first client render agree */
export function useReducedMotion():boolean{
 const [reduced,setReduced]=useState(false)
 useEffect(()=>{
  let q:MediaQueryList
  try{q=window.matchMedia('(prefers-reduced-motion: reduce)')}catch{return}
  const update=()=>setReduced(q.matches);update()
  q.addEventListener('change',update);return()=>q.removeEventListener('change',update)
 },[])
 return reduced
}

/**
 * The shirt a man wears in the Rumble (port of the Worker's `RumbleShirt`): the club's documented kit
 * nearest his years, or the club livery — never an empty box, never a rival's colour (lib/clubs/rumble-kit).
 */
/**
 * Only the shirt (owner, 16.11.2026): a full-set drawing (430 × 470, shorts below, socks beside) is framed on its shirt
 * by the SVG view fragment, so every man wears the same thing whether or not his kit has documented shorts and socks.
 * A shirt-only drawing (0 20 340 300) sits inside the same frame. One file, no second copy.
 */
export const SHIRT_VIEW='#svgView(viewBox(0,20,336,298))'
export const shirtView=(src:string)=>src.includes('#')?src:`${src}${src.includes('?')?'':`?v=${KIT_ART_VERSION}`}${SHIRT_VIEW}`

export function RumbleShirt({card,side,wardrobe,className,playedOn,keeper}:{card:Pick<RumbleCard,'id'|'fromYear'|'toYear'>&Partial<Pick<RumbleCard,'position'>>;side:'us'|'them';wardrobe:RumbleWardrobe;className?:string}&KitContext){
 const worn=kitFor(card,side,wardrobe,{playedOn,keeper:keeper??card.position==='GK'})
 const [failed,setFailed]=useState<string|null>(null)
 const svg=worn.source==='archive'?worn.kit.svg:undefined
 // eslint-disable-next-line @next/next/no-img-element -- the archive ships a local SVG at its original size
 if(svg&&svg!==failed)return <img src={shirtView(svg)} alt="" data-shirt="archive-svg" title={worn.source==='archive'?(worn.approx?'~ ':'')+worn.kit.season:undefined} loading="lazy" decoding="async" draggable={false} className={className} style={{width:'100%',height:'100%',objectFit:'contain'}} onError={()=>setFailed(svg)}/>
 const photo=side==='us'?wardrobe.photos?.[card.id]:undefined
  // eslint-disable-next-line @next/next/no-img-element -- the measured bytes are the shipped bytes (rule 69)
 if(photo&&!playedOn&&!keeper&&card.position!=='GK')return <img src={photo.src} alt="" data-archive-photo="" data-shirt="photo" title={photo.label} loading="lazy" decoding="async" draggable={false} className={className} style={{objectFit:'contain'}}/>
 if(worn.source==='archive'&&worn.kit.parts){
  const {kit}=worn,parts=kit.parts!
  const cloth=documentedCloth({colours:kit.colours,design:parts.design,maker:parts.maker,sponsor:parts.sponsor},()=>false)
  const crest=parts.crest?.kind==='historical'?parts.crest.src:null
  if(cloth&&!kit.shorts&&!kit.socks)return <KitCloth spec={crest?{...cloth,crest:true,crestArt:crest}:cloth} texture={false} className={className}/>
 }
 if(worn.source==='archive')return <KitPlate kit={{...worn.kit,id:`${worn.kit.id}-${side}`}} label={false} decorative className={className}/>
 const classic=wardrobe.classic?.[worn.variant]
 // the club's classic drawing, untitled: it dresses him in the club's look without claiming a season (16.11.2026)
 // eslint-disable-next-line @next/next/no-img-element -- the archive ships a local SVG at its original size
 if(classic&&classic!==failed)return <img src={shirtView(classic)} alt="" data-shirt="classic-svg" loading="lazy" decoding="async" draggable={false} className={className} style={{width:'100%',height:'100%',objectFit:'contain'}} onError={()=>setFailed(classic)}/>
 const home=worn.variant==='home'
 return <KitPlate kit={{id:`livery-${worn.variant}`,design:home?'plain':'chest band',colours:[],season:''}} label={false} decorative className={className} paints={home?{a:'var(--club-primary)',b:null}:{a:'var(--mag-card)',b:wardrobe.awayNeutral?'var(--mag-muted)':'var(--club-primary)'}}/>
}

/** the budget's crown — drawn, one ink */
export function Crown({className}:{className?:string}){
 return <svg viewBox="0 0 32 22" className={className} aria-hidden="true" focusable="false"><path d="M2 6l7 6 7-10 7 10 7-6-3 15H5z" fill="currentColor"/><rect x="5" y="19" width="22" height="2" fill="currentColor"/></svg>
}

/** a row of marquee bulbs */
export function Bulbs({n,className}:{n:number;className?:string}){
 return <span className={className} aria-hidden="true">{Array.from({length:n},(_,i)=><i key={i}/>)}</span>
}

/** sound: the crowd recordings the Worker plays, only after the player's own tap, and muted on request */
const SFX={kickoff:'/life/sfx/whistle-1.m4a',goal:'/life/sfx/crowd-real-goal.m4a',concede:'/life/sfx/crowd-real-miss.m4a',kick:'/life/sfx/ball-kick.m4a',final:'/life/sfx/whistle-3.m4a',roar:'/life/sfx/crowd-real-final.m4a'} as const
export type Sfx=keyof typeof SFX
const SOUND_KEY='fan-life:rumble:sound'
export function useRumbleSound(){
 const [on,setOn]=useState(true),ref=useRef(true)
 useEffect(()=>{try{const v=window.localStorage.getItem(SOUND_KEY)!=='off';ref.current=v;setOn(v)}catch{}},[])
 const toggle=useCallback(()=>{const next=!ref.current;ref.current=next;setOn(next);try{window.localStorage.setItem(SOUND_KEY,next?'on':'off')}catch{}},[])
 const play=useCallback((name:Sfx,volume=.6)=>{if(!ref.current||seatHushed())return;try{const a=new Audio(SFX[name]);hand(a)(volume);void a.play().catch(()=>undefined)}catch{}},[])
 return {on,toggle,play}
}
