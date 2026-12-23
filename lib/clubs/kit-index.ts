import 'server-only'
import { KIT_ART_VERSION } from './kit-art-version'
import type {ClubData} from './contract'
import {kitViews} from './gate-content'
import {kitTypeKey} from './kit-model'
import {clubKitArtwork,clubKitSourceRows,kitArt,kitSeasonKey} from './kit-sources'
import {kitFrontOf,measuredSponsor} from './kit-fronts'
import {kitsWorn} from './kits-worn'
import {kitPartsFor} from './kit-parts'
import {clubKitArchive} from './kitArchive'
import {cfsFor} from './kit-cfs'
import {hfkFor} from './kit-hfk'
import {collectorShirts} from '@/lib/collector/catalog'
import catalogueReferences from '@/content/manual/kit-catalogue-references.json'
import atalantaPhotos from '@/content/manual/kit-photos-atalanta.json'
import zrinjskiSashes from '@/content/manual/kit-sash-zrinjski-mostar.json'

type Medium='garment-photo'|'historical-photo'|'source-image'|'svg-reconstruction'|'render-preview'|'historical-drawing'
type Basis='record'|'unique-season-type'|'source-record'
export type KitMedia={kind:Medium;url:string;source:string|null;basis:Basis;approximate?:boolean}
const mediumRank: Record<KitMedia['kind'], number> = {
  'garment-photo': 0, 'historical-photo': 1, 'source-image': 2,
  'svg-reconstruction': 3, 'historical-drawing': 4, 'render-preview': 5,
}

export function preferredKitMedia(assets: readonly KitMedia[]): KitMedia | null {
  return assets.reduce<KitMedia | null>((best, asset) => {
    if (asset.kind === 'render-preview' || (asset.kind === 'svg-reconstruction' && asset.approximate)) return best
    return !best || mediumRank[asset.kind] < mediumRank[best.kind] ? asset : best
  }, null)
}

export function displayKitMedia(asset: KitMedia | null): KitMedia | null {
  if (asset?.kind !== 'svg-reconstruction') return asset
  return { ...asset, url: `${asset.url}?v=${KIT_ART_VERSION}` }
}

function media(kind:Medium,url:string,source:string|null,basis:Basis='record'):KitMedia {
 return {kind,url,source,basis}
}
const cache=new WeakMap<ClubData,ReturnType<typeof buildIndex>>()
const seasonType=(season:string,type:string)=>JSON.stringify([kitSeasonKey(season),kitTypeKey(type)])
const catalogueById=new Map(catalogueReferences.map(row=>[row.id,row]))
const historical=new Map(atalantaPhotos.map(p=>[p.id,p]))
const fkaId=(value:string)=>/(?:^|-)fka-(?:k-)?(\d+)$/.exec(value)?.[1]

/** The cutout pipeline stores accepted garment photographs separately from catalogue renderings. */
function indexedGarmentPhoto(club:string,row:{id:string;image?:string|null}){
 const number=fkaId(row.id)
 if(!number||row.image!==`/club-kits/${club}/photos/fka-${number}.webp`)return null
 return row.image
}

function buildIndex(data:ClubData) {
 const club=data.identity.id, kits=kitViews(data)
 const bySeason=new Map<string,number>()
 for(const k of kits){const key=seasonType(k.season,k.type);bySeason.set(key,(bySeason.get(key)??0)+1)}
 const cfs=cfsFor(club)
 const shopBySeason=new Map<string,NonNullable<typeof cfs>['kits']>()
 for(const photo of cfs?.kits??[]){
  const key=seasonType(photo.season,photo.type),group=shopBySeason.get(key)??[]
  group.push(photo);shopBySeason.set(key,group)
 }
 const references=clubKitArchive(club)?.records??[]
 const cutouts=references.filter(p=>p.usableInApp&&!p.seasonAmbiguous)
 const documentedWorn=references.filter(p=>p.photoKind==='worn'&&p.cutQuality==='ok'&&!p.seasonAmbiguous)
 const cutoutById=new Map([...documentedWorn,...cutouts].flatMap(p=>{
  const id=/-(\d+)\/?$/.exec(p.sourcePage)?.[1]
  return id?[[id,p] as const]:[]
 }))
 const artwork=clubKitArtwork(club)
 const photoRows=new Map(artwork.filter(row=>indexedGarmentPhoto(club,row)).map(row=>[row.id,row]))
 const sourceUrls=new Map((data.sources??[]).map(source=>[source.id,source.url]))
 const worker=club==='hapoel-tel-aviv'?collectorShirts():[]
 const used=new Set<string>()
 const checked=new Set(kitsWorn(club)?.checked??[])
 const records=kits.map(kit=>{
  const ids=[kit.id,...(kit.also??[])], assets:KitMedia[]=[]
  const front=kitFrontOf(kit)
  const key=seasonType(kit.season,kit.type)
  const sashRefs=club==='zrinjski-mostar'?zrinjskiSashes as Record<string,{source:string}>:{}
  const exactReferences=new Set(ids.flatMap(id=>{
   const local=id.startsWith(club+':')?id.slice(club.length+1):id
   return [id,sashRefs[local]?.source??'']
  }))
  const candidate=kitArt(club,kit.id,kit.season,kit.type,kit.also)
  const art=candidate?.matchedBy==='unique-season-type'&&bySeason.get(key)!==1?null:candidate
  if(front)assets.push(media('garment-photo',front.photo,front.source))
  for(const id of exactReferences){
   const number=/(?:fka-k-|-kit-)(\d+)\/?$/.exec(id)?.[1],p=number?cutoutById.get(number):null
   if(p?.seasonLabel&&seasonType(p.seasonLabel,p.typeRaw||p.variant)===key)assets.push(media(p.usableInApp?'garment-photo':'historical-photo','/kits/'+club+'/'+p.file.split('/').pop(),p.sourcePage))
   const archive=historical.get(id)
   if(archive)assets.push(media('historical-photo',archive.file,archive.sourceUrl))
  }
  const shortIds=new Set(ids.map(id=>id.startsWith(club+':')?id.slice(club.length+1):id))
  for(const p of worker)if(p.kitId&&shortIds.has(p.kitId))assets.push(media('garment-photo',p.src,null))
  for(const id of ids){
   const local=id.startsWith(club+':')?id.slice(club.length+1):id
   const row=photoRows.get(local)
   if(!row||seasonType(row.season,row.type)!==key)continue
   const photo=indexedGarmentPhoto(club,row)
   const sourceId=fkaId(row.id)
   const source=kit.sources.map(id=>sourceUrls.get(id)).find(url=>
    url&&/^https:\/\/(?:www\.)?footballkitarchive\.com\//.test(url)&&url.endsWith(`-${sourceId}/`))
   if(photo)assets.push(media('garment-photo',photo,source??row.reference??null))
  }
  const options=shopBySeason.get(key)??[]
  if(bySeason.get(key)===1&&options.length===1){
   const p=options[0]!
   if(!p.seasonAmbiguous&&!p.longSleeve)assets.push(media('garment-photo',p.image,p.credit?.page??p.page??p.credit?.url??cfs?.source.archivePage??null,'unique-season-type'))
  }
  if(art?.image)assets.push(media('source-image',art.image,art.reference,art.matchedBy))
  if(art)assets.push({...media('svg-reconstruction',art.svg,art.reference,art.matchedBy),approximate:art.approximate})
  if(art?.preview)assets.push(media('render-preview',art.preview,art.reference,art.matchedBy))
  for(const id of ids){
   const ref=catalogueById.get(id)
   if(!ref||ref.season!==kit.season||ref.type!==kit.type)continue
   const file=ref.id.replace(':','/')
   assets.push(media('source-image',`/club-kits/catalogue/${file}.webp`,ref.source))
  }
  const unique=assets.filter((a,i)=>a.url!=='/kits/fka-2026-27-away.webp'&&assets.findIndex(x=>x.url===a.url)===i)
  for(const a of unique)used.add(a.url)
  // its record in the kit book (lib/kit/worn): cut, cloth, crest, maker and sponsor by measure, for whoever draws the shirt itself
  const drawing=art?/\/svg\/([^/]+)\.svg$/.exec(art.svg)?.[1]:undefined
  return {id:kit.id,worn:drawing?{club,id:drawing,checked:checked.has(drawing)}:null,aliases:ids.slice(1),kit,assets:unique,parts:kitPartsFor(club,kit),
   sponsorBox:measuredSponsor(front),shirtOutline:front?.outline,approximate:art?.approximate??null,
   photo:unique.find(a=>a.kind==='garment-photo')?.url??null,svg:art&&!art.approximate?art.svg:null}
 })
 const byId=new Map(records.flatMap(row=>[row.id,...row.aliases].map(id=>[id,row] as const)))
 const supplements:{id:string;season:string|null;type:string;asset:KitMedia}[]=[]
 function add(origin:string,id:string,season:string|null,type:string,asset:KitMedia){
  if(asset.url==='/kits/fka-2026-27-away.webp'||used.has(asset.url))return
  used.add(asset.url);supplements.push({id:[club,origin,id].join(':'),season,type,asset})
 }
 for(const p of [...cutouts,...documentedWorn])add('cutout',p.slug,p.seasonLabel,p.variant,media(p.usableInApp?'garment-photo':'historical-photo','/kits/'+club+'/'+p.file.split('/').pop(),p.sourcePage,'source-record'))
 for(const p of worker)add('worker',p.slug,p.seasonLabel,p.variant,media('garment-photo',p.src,null,'source-record'))
 for(const p of cfs?.kits??[])add('catalogue',p.id,p.seasonAmbiguous?null:p.season,p.type,media('garment-photo',p.image,p.credit?.page??p.page??p.credit?.url??cfs?.source.archivePage??null,'source-record'))
 for(const p of hfkFor(club)?.kits??[])add('hfk',p.id,p.period,p.type,media('historical-drawing',p.image,p.page,'source-record'))
 function indexSource(row:{id:string;season:string;type:string},asset:KitMedia){
  if(used.has(asset.url))return
  const owner=byId.get(club+':'+row.id)??byId.get(row.id)
  if(owner&&seasonType(owner.kit.season,owner.kit.type)===seasonType(row.season,row.type)){owner.assets.push({...asset,basis:'record'});used.add(asset.url)}
  else add(asset.kind,row.id,row.season,row.type,asset)
 }
 for(const row of artwork){
  const photo=indexedGarmentPhoto(club,row)
  if(photo)add('indexed-photo',row.id,row.season,row.type,media('garment-photo',photo,row.reference??null,'source-record'))
  indexSource(row,{...media('svg-reconstruction','/club-kits/'+club+'/svg/'+row.id+'.svg',row.reference??null,'source-record'),approximate:!!row.readUnsure})
 }
 for(const row of kitsWorn(club)?.added??[])add('owner',row.id,row.season,row.slot,media('historical-drawing',row.src,null,'source-record'))
 for(const row of clubKitSourceRows(club)){
  if(row.image)indexSource(row,media('source-image',row.image,row.reference??null,'source-record'))
 }
 return {club,records,byId,supplements}
}

/** Resolves the saved game id and all folded source ids. Unmatched images retain source-scoped ids. */
export function clubKitIndex(data:ClubData){
 let index=cache.get(data)
 if(!index){index=buildIndex(data);cache.set(data,index)}
 return index
}
