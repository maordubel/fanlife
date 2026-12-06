import type {ClubData} from './contract'
import {kitViews,type KitView} from './gate-content'
import {clubKitIndex} from './kit-index'
import type {KitParts} from './kit-parts'
import {forbiddenColor} from './theme'
import {COLOUR_KEYS,colourHex,documentedCloth,variantOf,type ClothSpec,type ColourKey,type Variant} from './kit-model'
import type {StudioLimits} from './kit-studio'
import type {StudioIdentity} from './kit-design'
import {SWATCH} from './rumble-kit'
import type {ShirtOutline,SponsorBox} from './kit-model'

/**
 * Gate 5 · The Kit Studio — what the collection may show (Wave kits, 8.10.2026).
 *
 * A shirt in the collection is a row of the club's own archive. The Worker's rule (audit §8) is that a shirt which has not
 * been ASSEMBLED in gate 4 shows its season and an outline and nothing else — a locked card that printed its sponsor would
 * be the answer sheet of that shirt's puzzle, one tap away. So the page sends the facts of a shirt only when it is
 * "open" without a build: when gate 4 cannot be played for this club (nothing to unlock with), or when the shirt cannot be
 * drawn and so could never be a gate-4 puzzle. Every other shirt travels as `{id, season, variant}` and its facts are fetched
 * by a server action that checks the build token gate 4 minted.
 *
 * Pure, server-side. Nothing here reads a browser API.
 */
export type OpenKit={id:string;season:string;variant:Variant;type:string;maker:string|null;design:string|null;sponsor:string|null;colours:string[];/** null when the archive names something we cannot paint faithfully */cloth:ClothSpec|null;svg?:string;parts:KitParts;sources:{title:string;url:string|null}[];referencePhoto?:string;sourceImage?:string;sponsorBox?:SponsorBox;shirtOutline?:ShirtOutline}
export type CollectionRow={id:string;season:string;variant:Variant;/** facts travel only for an open shirt */open:OpenKit|null}

const year=(season:string)=>{const m=/(\d{4})/.exec(season);return m?Number(m[1]):0}
export const sortedKits=(data:ClubData):KitView[]=>kitViews(data).sort((a,b)=>year(a.season)-year(b.season)||a.id.localeCompare(b.id))
const paintable=(data:ClubData)=>(hex:string)=>forbiddenColor(data.theme,hex)

/** one kit as the collection card shows it, with the sources resolved to titles */
export function openKit(data:ClubData,k:KitView):OpenKit{
 const cloth=documentedCloth(k,()=>false)
 const record=clubKitIndex(data).byId.get(k.id)!
 const referencePhoto=record.photo
 const sourceImage=record.assets.find(asset=>asset.kind==='source-image'||asset.kind==='historical-photo')?.url
 return {id:k.id,season:k.season,variant:variantOf(k.type),type:k.type,maker:k.maker,design:k.design,sponsor:k.sponsor??null,colours:k.colours,cloth,sponsorBox:record.sponsorBox,shirtOutline:record.shirtOutline,svg:record.svg??undefined,parts:record.parts,sources:k.sources.map(id=>data.sources.find(s=>s.id===id)).filter((s):s is NonNullable<typeof s>=>!!s).slice(0,4).map(s=>({title:s.title,url:s.url})),...(referencePhoto?{referencePhoto}:{}),...(sourceImage?{sourceImage}:{})}
}
/** a shirt gate 4 can deal: drawable under this club's colour policy */
export const isBuildable=(data:ClubData,k:KitView)=>documentedCloth(k,()=>false)!==null
export const gate4Playable=(data:ClubData)=>!!data.gates['kit-builder']?.playable

export function collectionOf(data:ClubData):CollectionRow[]{
 const gate4=gate4Playable(data)
 return sortedKits(data).map(k=>{
  const open=!gate4||!isBuildable(data,k)
  return {id:k.id,season:k.season,variant:variantOf(k.type),open:open?openKit(data,k):null}
 })
}

const dist=(a:string,b:string)=>{const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return [16,8,0].reduce((n,sh)=>n+((x>>sh&255)-(y>>sh&255))**2,0)}
/** the swatch closest to one of the club's approved colours, among the colours its colour policy lets the page show */
function nearest(hex:string,allowed:ColourKey[],not:ColourKey|null=null):ColourKey|null{
 if(!/^#[\da-f]{6}$/i.test(hex))return null
 const pool=allowed.filter(k=>k!==not)
 return pool.length?pool.reduce((best,k)=>dist(colourHex(k),hex)<dist(colourHex(best),hex)?k:best):null
}
/** KS-R02: the club's approved identity — its own primary and secondary, whether a rivalry is approved, a wordmark if it fits */
export function identityOf(data:ClubData):StudioIdentity{
 const allowed=COLOUR_KEYS.filter(k=>!paintable(data)(SWATCH[k]!)),primary=nearest(data.theme.primary,allowed),secondary=nearest(data.theme.secondary,allowed,primary)
 const word=data.identity.name.toUpperCase()
 return {primary,secondary,derby:data.theme.colorPolicy.status==='approved'&&data.theme.colorPolicy.rivalIdentityColors.length>0,wordmark:/^[A-Z0-9 .'-]{2,12}$/.test(word)?word:null}
}

/** the studio's palette and documented parts — the club's own, under its colour policy (rule 95), the club's colours first */
export function studioLimits(data:ClubData):StudioLimits{
 const kits=kitViews(data),id=identityOf(data)
 const uniq=(xs:(string|null|undefined)[])=>[...new Set(xs.map(x=>x?.trim()).filter((x):x is string=>!!x))].sort((a,b)=>a.localeCompare(b))
 const safe=[...COLOUR_KEYS],first=[id.primary,id.secondary].filter((k):k is ColourKey=>!!k)
 return {colours:[...first,...safe.filter(k=>!first.includes(k))],makers:uniq(kits.map(k=>k.maker)),sponsors:uniq(kits.map(k=>k.sponsor))}
}
