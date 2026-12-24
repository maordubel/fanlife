import {clubSubMetadata} from '@/lib/seo/club'
import Link from 'next/link'
import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import {Suspense,type CSSProperties} from 'react'
import {ShopStrip} from '@/components/shop/ShopStrip'
import {ClubSurface} from '@/components/clubs/ClubSurface'
import {ShirtMark} from '@/components/clubs/ClubGateWall'
import {readState} from '@/lib/master/store'
import {loadClub,resolveClubId} from '@/lib/clubs/resolver'
import {evaluationMode} from '@/lib/master/mode'
import {REGISTRY} from '@/lib/master/registry'
import {clubTheme} from '@/lib/clubs/theme'
import {uiLocale} from '@/lib/clubs/locale'
import {clubHref} from '@/lib/clubs/club-href'
import type {KitView} from '@/lib/clubs/gate-content'
import {clubKitIndex,displayKitMedia} from '@/lib/clubs/kit-index'
import {kitSeasonKey} from '@/lib/clubs/kit-sources'
import {hfkFor} from '@/lib/clubs/kit-hfk'
import {cfsFor} from '@/lib/clubs/kit-cfs'
import {cfsShirtSlug,fanShirts,shirtSlugFor} from '@/lib/fanlife/catalog'
import {shirtDateText} from '@/lib/fanlife/collector/cards'
import {KitOwnBar,KitOwnProvider,type OwnCopy} from '@/components/clubs/KitOwn'
import {KitCard,type KitCardCopy} from '@/components/clubs/kits/KitCard'
import {AlbumSpot} from '@/components/album/AlbumSpot'
import {menByShirt} from '@/lib/album/spot'
import {spotCopy} from '@/lib/album/spot-copy'
import {KitSurprise,OpenOnHash} from '@/components/clubs/kits/KitArchiveHelpers'
import en from '@/messages/clubs/en.json'
import he from '@/messages/clubs/he.json'
import atalantaPhotos from '@/content/manual/kit-photos-atalanta.json'
export const dynamic='force-dynamic'
export function generateMetadata({params}:{params:{slug:string}}){const c=REGISTRY.find(r=>r.id===params.slug);return c?clubSubMetadata({id:c.id,name:c.name,sub:'kit-archive'}):{title:en.kitArchiveTitle}}

const TYPES=['home','away','third','fourth','goalkeeper','special'] as const
const SURFACE:Record<string,string>={home:'wk-clubplate',away:'wk-sky',third:'wk-navyplate',fourth:'wk-navyplate',goalkeeper:'wk-orangeplate',special:'wk-orangeplate'}
const archiveVariant=(type:string)=>{
 const key=type.toLowerCase()
 if(key==='home'||key==='away'||key==='third'||key==='fourth')return key
 if(/^(?:goalkeeper|gk)\b/.test(key))return 'goalkeeper'
 return 'special'
}
const atalantaPhotosById=new Map(atalantaPhotos.map(photo=>[photo.id,photo]))
const year=(s:string)=>Number(/(\d{4})/.exec(s)?.[1]??0)
const anchor=(s:string)=>`season-${s.replace(/[^0-9a-z]+/gi,'-')}`
const short=(s:string)=>/^\d{4}\/\d{2}$/.test(s)?s.slice(2):s

/**
 * The club's kit archive as a sticker album (rule 124): the cover, the kit types as a segmented choice, the album's
 * contents as a season grid (decade by decade, every season one tap away), then each season's shirts as sticker cards.
 * It is evidence, not a puzzle (the Worker's split: the archive shows what the club's shirts looked like, gate 4 asks you
 * to rebuild them), so it prints the maker and sponsor that gate 4 hides until a shirt is built.
 */
export default async function KitArchive({params,searchParams}:{params:{slug:string};searchParams:{lang?:string;type?:string;maker?:string;sponsor?:string}}) {
 const id=resolveClubId(headers().get('host'),params.slug,evaluationMode())
 if(!id)notFound()
 const [state,core,wearers]=await Promise.all([readState(),loadClub(id),menByShirt(id)])
 const c=state.clubs.find(x=>x.id===id)
 if(!c)notFound()
 const locale=uiLocale(searchParams.lang),copy=locale==='he'?he:en,theme=core?.data.theme||clubTheme(REGISTRY.find(r=>r.id===id)||c)
 const index=core?clubKitIndex(core.data):null
 const archiveDrawing=(record:NonNullable<typeof index>['records'][number]|undefined)=>displayKitMedia(record?.assets.find(a=>a.kind==='svg-reconstruction'&&!a.approximate)??null)
 const variant=archiveVariant
 const all=index?.records.map(r=>r.kit)??[],type=(TYPES as readonly string[]).includes(searchParams.type??'')?searchParams.type!:'all'
 const maker=searchParams.maker?.trim()||null,sponsor=searchParams.sponsor?.trim()||null,same=(a:string|null|undefined,b:string)=>(a??'').toLowerCase()===b.toLowerCase()
 const kits=all.filter(k=>(type==='all'||variant(k.type)===type)&&(!maker||same(k.maker,maker))&&(!sponsor||same(k.sponsor,sponsor))).sort((a,b)=>year(b.season)-year(a.season)||TYPES.indexOf(variant(a.type))-TYPES.indexOf(variant(b.type))||a.id.localeCompare(b.id))
 const cfs=cfsFor(id)
 const cfsByImage=new Map(cfs?.kits.map(photo=>[photo.image,photo]))
 const sourcePhotos=(index?.supplements??[]).filter(r=>r.season&&(
  r.id.startsWith(id+':cutout:')||r.id.startsWith(id+':indexed-photo:')||
  (r.id.startsWith(id+':catalogue:')&&cfsByImage.has(r.asset.url)&&!cfsByImage.get(r.asset.url)?.seasonAmbiguous&&
   /^\d{4}(?:\s*[-/–]\s*\d{2,4})?$/.test(r.season))||
  ((r.asset.kind==='svg-reconstruction'&&!r.asset.approximate)||r.asset.kind==='source-image')
 ))
 const sourceCards=new Map<string,(typeof sourcePhotos)[number]>()
 for(const row of sourcePhotos){
  const origin=row.id.slice(id.length+1)
  const isArtwork=row.asset.kind==='source-image'||row.asset.kind==='svg-reconstruction'||origin.startsWith('indexed-photo:')
  const key=isArtwork?JSON.stringify([kitSeasonKey(row.season!),row.type.toLowerCase(),origin.slice(origin.indexOf(':')+1)]):row.id
  const existing=sourceCards.get(key)
  if(!existing||existing.asset.kind==='svg-reconstruction'||row.asset.kind==='garment-photo')sourceCards.set(key,row)
 }
 const seasonMedia=[...sourceCards.values()]
 const visiblePhotos=maker||sponsor?[]:seasonMedia.filter(r=>type==='all'||variant(r.type)===type)
 const seasonNames=new Map<string,string>()
 for(const label of [...kits.map(k=>k.season),...visiblePhotos.map(p=>p.season!)])
  if(!seasonNames.has(kitSeasonKey(label)))seasonNames.set(kitSeasonKey(label),label)
 const seasons=[...seasonNames.values()].sort((a,b)=>year(b)-year(a)||b.localeCompare(a))
 const label=(t:string)=>copy[`kitType_${variant(t)}` as keyof typeof copy] as string
 const cardLabel=(t:string,kitId:string)=>{
  if(id==='atalanta'&&kitId.endsWith('dublin-2024-final'))return copy.kitDublinFinal
  if(t.toLowerCase()==='christmas')return copy.kitChristmas
  if(id==='atalanta'&&t.toLowerCase()==='centenary')return copy.kitCentenary
  if(id==='atalanta'&&t.toLowerCase()==='european')return copy.kitEuropean
  if(id==='atalanta'&&t.toLowerCase()==='bortolotti')return copy.kitBortolotti
  if(id==='atalanta'&&t.startsWith('Coppa Italia'))return copy.kitCoppaAnniversary
  const part=/^(?:goalkeeper|gk)[ -](home|away|third)$/i.exec(t)?.[1]
  return part?`${label(t)} · ${label(part.toLowerCase())}`:label(t)
 }
 const present=TYPES.filter(t=>all.some(k=>variant(k.type)===t)||seasonMedia.some(p=>variant(p.type)===t))
 const slugOf=Object.fromEntries(await Promise.all(kits.map(async k=>[k.id,await shirtSlugFor(id,k)] as const)))
 const photoSlug=Object.fromEntries(await Promise.all((cfsFor(id)?.kits??[]).map(async k=>[k.image,await cfsShirtSlug(id,k.image)] as const)))
 const catalogue=await fanShirts()
 const unmatched=new Set(index?.supplements.map(r=>r.asset.url))
 const workerExtras=id==='hapoel-tel-aviv'?catalogue.filter(x=>x.club===id&&x.src.startsWith('/kits/')&&unmatched.has(x.src)).sort((a,b)=>b.year-a.year||a.variant.localeCompare(b.variant)):[]
 const own:OwnCopy={have:copy.kitOwnHave,haveOn:copy.kitOwnHaveOn,want:copy.kitOwnWant,wantOn:copy.kitOwnWantOn,closet:copy.kitOwnCloset,market:copy.kitOwnMarket,saved:copy.kitOwnSaved,label:copy.kitOwnLabel}
 const ownSlugs=[...new Set([...Object.values(slugOf),...Object.values(photoSlug),...workerExtras.map(x=>x.slug)].filter((x):x is string=>!!x))]
 const seasonPhotoUrls=new Set(sourcePhotos.map(row=>row.asset.url))
 const hfk=hfkFor(id),morePhotos=cfs?.kits.filter(k=>unmatched.has(k.image)&&!seasonPhotoUrls.has(k.image))??[]
 const src=(ids:string[])=>ids.map(s=>core?.data.sources.find(x=>x.id===s)).filter((s):s is NonNullable<typeof s>=>!!s)
 const totalKits=all.length+seasonMedia.length
 const allSeasons=new Set([...all.map(k=>k.season),...seasonMedia.map(p=>p.season!)].map(kitSeasonKey)).size
 const decades=[...seasons.reduce((m,s)=>{const d=Math.floor(year(s)/10)*10;m.set(d,[...(m.get(d)??[]),s]);return m},new Map<number,string[]>())]
 const href=(p:{type?:string|null;maker?:string|null;sponsor?:string|null})=>{const base=clubHref(id,'kit-archive',locale),q=new URLSearchParams()
  const t=p.type===undefined?type:p.type,m=p.maker===undefined?maker:p.maker,sp=p.sponsor===undefined?sponsor:p.sponsor
  if(t&&t!=='all')q.set('type',t);if(m)q.set('maker',m);if(sp)q.set('sponsor',sp);const qs=q.toString();return qs?`${base}${base.includes('?')?'&':'?'}${qs}`:base}
 const typeHref=(t:string)=>href({type:t})
 // the album's index (29.11.2026): who made the shirts and who paid for the chest, era by era — every era one tap to its shirts
 const eras=(field:'maker'|'sponsor')=>{const bySeason=[...new Map([...all].sort((a,b)=>year(a.season)-year(b.season)).map(k=>[k.season,all.filter(x=>x.season===k.season)] as const))]
  const out:{name:string;from:string;to:string;n:number}[]=[]
  for(const [season,row] of bySeason){const home=row.find(k=>variant(k.type)==='home')??row[0]!,v=home[field];if(!v)continue
   const last=out[out.length-1];if(last&&last.name===v){last.to=season;last.n+=row.filter(k=>k[field]===v).length}else out.push({name:v,from:season,to:season,n:row.filter(k=>k[field]===v).length})}
  return out.reverse()}
 const makerEras=eras('maker'),sponsorEras=eras('sponsor')
 const span=(e:{from:string;to:string})=>{const a=year(e.from),b=year(e.to)+(/\//.test(e.to)?1:0);return a===b||b===a+1&&/\//.test(e.to)&&e.from===e.to?e.from:`${a}–${String(b).slice(-2)}`}
 const cardCopy:KitCardCopy={open:copy.kitOpen,close:copy.kitClose,drawing:copy.kitDrawingView,photo:copy.kitPhotoView,noMaker:copy.kitArchiveNoMaker,design:copy.kitArchiveDesign,colours:copy.kitArchiveColours,shorts:copy.kitArchiveShorts,socks:copy.kitArchiveSocks,sources:copy.kitArchiveSources,download:copy.kitDownloadSvg,rebuild:copy.kitRebuild,photoBadge:copy.kitPhotoBadge,season:copy.wkkSeason}
 const rebuildHref=core?.data.gates['kit-builder']?.playable?clubHref(id,'kit-builder',locale):null
 const longest=Math.max(6,...c.name.split(/\s+/).map(w=>w.length))
 const Card=({k}:{k:KitView})=>{
  const record=index?.byId.get(k.id),v=variant(k.type)
  const reference=id==='atalanta'?[k.id,...(k.also??[])].map(key=>atalantaPhotosById.get(key)).find(Boolean):undefined
  const realPhoto=record?.photo??record?.assets.find(asset=>asset.kind==='historical-photo')?.url??null
  const sourceImage=record?.assets.find(asset=>asset.kind==='source-image')
  const drawing=archiveDrawing(record)
  const data={id:k.id,season:k.season,label:cardLabel(k.type,k.id),type:v,maker:k.maker,sponsor:k.sponsor??null,design:k.design,colours:k.colours,
   shorts:k.shorts?[k.shorts.colour,k.shorts.trim].filter(Boolean).join(' / '):null,socks:k.socks?[k.socks.colour,k.socks.trim].filter(Boolean).join(' / '):null,
   sources:src(k.sources).map(x=>({publisher:x.publisher,url:x.url??null})),svg:drawing?.url??null,photo:realPhoto??sourceImage?.url??null,title:`${c.name} ${k.season} · ${cardLabel(k.type,k.id)}`}
  const extra=<>{drawing?.source&&<p><a href={drawing.source}>{copy.kitDrawingView} · {copy.kitArchiveSources}</a></p>}{sourceImage&&<p><a href={sourceImage.url}>{copy.kitCatalogueSourceImage}</a>{sourceImage.source&&<> · <a href={sourceImage.source}>{copy.kitArchiveSources}</a></>}</p>}{reference&&<details className="wkk-kit-more"><summary>{copy.kitArchivePhoto}</summary><figure>
     {/* eslint-disable-next-line @next/next/no-img-element */}
     <img src={reference.file} alt={`${c.name} ${k.season} · ${label(k.type)}`} width={640} height={420} loading="lazy" style={{width:'100%',height:'auto'}}/>
     <figcaption>{copy.kitPhotoResized}</figcaption>
    </figure></details>}</>
  return <KitCard k={data} copy={realPhoto||!sourceImage?cardCopy:{...cardCopy,photo:copy.kitCatalogueSourceImage,photoBadge:copy.kitCatalogueSourceImage}} fallback={<span className="wk-k">{copy.kitAwaitingDocumentedImage}</span>} rebuildHref={rebuildHref} extra={extra} own={slugOf[k.id]?<KitOwnBar slug={slugOf[k.id]!} copy={own}/>:undefined}/>}
 // a record with no drawing, no photograph and no named colour can only be a blank shirt: it is listed under the grid, not drawn as one
 const bare=(k:KitView)=>!k.colours.length&&!index?.byId.get(k.id)?.assets.length
 const Season=({s}:{s:string})=>{const key=kitSeasonKey(s),all=kits.filter(k=>kitSeasonKey(k.season)===key),row=all.filter(k=>!bare(k)),rest=all.filter(bare),photos=visiblePhotos.filter(p=>kitSeasonKey(p.season!)===key);return <section key={s} id={anchor(s)} className="wkk-season-sec" data-testid="kit-archive-season" aria-labelledby={`${anchor(s)}-h`}>
  <h3 className="wkk-season-bar" id={`${anchor(s)}-h`}><small className="wk-k">{copy.wkkSeason}</small><bdi className="wk-num">{s}</bdi><small className="wk-k wkk-season-n">{copy.wkkKitsN.replace('{n}',String(all.length+photos.length))}</small></h3>
  {row.length>0&&<ul className="wkk-kits-grid2">{row.map(k=><Card key={k.id} k={k}/>)}</ul>}
  {(()=>{const men=wearers?[...new Map(row.flatMap(k=>wearers.men[archiveDrawing(index?.byId.get(k.id))?.url.split('?')[0]??'']??[]).map(m=>[m.id,m])).values()]:[];return wearers&&men.length>0&&<AlbumSpot size="row" wing={wearers.wing} items={men} copy={spotCopy(copy,c.name,copy.albumSpotWore)}/>})()}
  {rest.length>0&&<p className="wkk-season-more" data-testid="kit-archive-undrawn"><span className="wk-k">{copy.kitAlsoOnRecord}</span>{rest.map(k=><span key={k.id} id={k.id} data-kit-id={k.id} title={k.id} className="wkk-chip">{cardLabel(k.type,k.id)}{k.maker?` · ${k.maker}`:''}{k.sponsor?` · ${k.sponsor}`:''}</span>)}</p>}
  {photos.length>0&&<div className="wkk-season-more">
   <h4 className="wk-k">{copy.kitArchiveSources}</h4>
   <ul className="wkk-kits-grid">{photos.map(p=><li key={p.id} data-kit-id={p.id} className="wk-sticker wkk-kit" data-archive-medium={p.asset.kind}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="wkk-kit-img" src={displayKitMedia(p.asset)?.url} alt={p.season+' · '+p.type} width={160} height={160} loading="lazy" decoding="async"/>
    <p className="wk-k">{cardLabel(p.type,p.id)}{cfsByImage.get(p.asset.url)?.longSleeve?' · L/S':''}</p>
    <p className="wk-k">{p.asset.kind==='svg-reconstruction'?copy.kitDrawingView:p.asset.kind==='source-image'?copy.kitCatalogueSourceImage:copy.kitPhotoView}</p>
    {photoSlug[p.asset.url]&&<KitOwnBar slug={photoSlug[p.asset.url]!} copy={own}/>}
    {p.asset.source&&<a href={p.asset.source} target="_blank" rel="noreferrer">{copy.kitArchiveSources}</a>}
   </li>)}</ul>
  </div>}
 </section>}
 // a decade's cover: its newest home shirt, drawn
 const decadeCover=(ss:string[])=>{
  const keys=new Set(ss.map(kitSeasonKey)),rows=kits.filter(k=>keys.has(kitSeasonKey(k.season))).map(k=>index?.byId.get(k.id))
  return rows.find(row=>row?.photo)?.photo??rows.map(row=>row?.assets.find(asset=>asset.kind==='source-image'||asset.kind==='historical-photo')?.url).find(Boolean)??rows.map(archiveDrawing).find(Boolean)?.url??visiblePhotos.find(p=>keys.has(kitSeasonKey(p.season!)))?.asset.url??null
 }
 const decadeKits=(ss:string[])=>{const keys=new Set(ss.map(kitSeasonKey));return kits.filter(k=>keys.has(kitSeasonKey(k.season))).length+visiblePhotos.filter(p=>keys.has(kitSeasonKey(p.season!))).length}
 return <ClubSurface theme={theme} clubId={id} locale={locale}><main id="main" className="wkk wkk-kits kit-archive">
  {index&&<a className="mag-fine" href={`/clubs/${id}/kit-archive/index.json`} download>{copy.kitArchiveIndexDownload}</a>}
  <KitOwnProvider slugs={ownSlugs}><div className="wkk-kits-layout">
   <aside className="wkk-kits-side">
    <section className="wk-panel shadow wkk-kits-cover wk-stripes" aria-labelledby="kits-h">
     <Link className="wkk-kits-back min-h-tap" href={clubHref(id,'history',locale)}>‹ {copy.historyTitle}</Link>
     <div className="wkk-kits-label"><p className="wk-k red">{copy.kitArchiveKicker}</p><h1 id="kits-h" className="wk-logo red" style={{['--len' as string]:longest} as CSSProperties}>{c.name}</h1></div>
     <ShirtMark className="wkk-kits-shirt"/>
     <span className="wk-burst wkk-kits-burst" aria-hidden="true"/>
     {totalKits>0&&<span className="wk-roundel wkk-kits-count"><b className="wk-num" dir="ltr">{totalKits}</b><small className="wk-k">{copy.wkkKitsSeasons.replace('{n}',String(allSeasons))}</small></span>}
    </section>
    <p className="wkk-kits-lede">{copy.kitArchiveLede.replace('{n}',String(totalKits))}</p>
    {totalKits>0&&<nav className="wk-seg wkk-kits-types" aria-label={copy.kitArchiveFilter}>
     {(['all',...present] as const).map(t=><Link key={t} className="min-h-tap" aria-current={t===type?'page':undefined} href={typeHref(t)}>{t==='all'?copy.kitArchiveAll:copy[`kitType_${t}` as keyof typeof copy] as string}<small dir="ltr">{t==='all'?totalKits:all.filter(k=>variant(k.type)===t).length+seasonMedia.filter(k=>variant(k.type)===t).length}</small></Link>)}
    </nav>}
    {all.length>0&&<div className="wkk-tools">
     <KitSurprise label={copy.kitSurprise}/>
     {(maker||sponsor)&&<p className="wkk-applied" aria-label={copy.kitFilters}>
      {maker&&<a className="wk-tag wkk-chip-x min-h-tap" href={href({maker:null})}>{copy.kitFilterMaker.replace('{x}',maker)} <span aria-hidden="true">✕</span></a>}
      {sponsor&&<a className="wk-tag wkk-chip-x min-h-tap" href={href({sponsor:null})}>{copy.kitFilterSponsor.replace('{x}',sponsor)} <span aria-hidden="true">✕</span></a>}
     </p>}
    </div>}
    {decades.length>1&&<nav className="wkk-decades" aria-label={copy.kitDecades}>
     <p className="wk-k red wkk-index-h">{copy.kitDecades}</p>
     <ul>{decades.map(([d,ss])=>{const cover=decadeCover(ss);return <li key={d}><a className="wk-sticker wkk-decade-tile min-h-tap" href={`#era-${d}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cover?<img src={cover} alt="" width={72} height={64} loading="lazy" decoding="async"/>:<span aria-hidden="true"/>}
      <b className="wk-num">{d}s</b><small className="wk-k">{copy.kitDecadeKits.replace('{n}',String(decadeKits(ss)))}</small></a></li>})}</ul>
    </nav>}
    {makerEras.length>0&&<details className="wk-fold wkk-eras" open={!!maker}><summary>{copy.kitMakerEras}<small className="wk-k" dir="ltr">{makerEras.length}</small></summary>
     <ul className="wkk-era-list">{makerEras.map(e=><li key={e.name+e.from}><a className="wkk-era min-h-tap" aria-current={maker&&e.name.toLowerCase()===maker.toLowerCase()?'true':undefined} href={href({maker:e.name,sponsor:null,type:'all'})}><b className="wk-head">{e.name}</b><span className="wk-num" dir="ltr">{span(e)}</span></a></li>)}</ul>
    </details>}
    {sponsorEras.length>0&&<details className="wk-fold wkk-eras" open={!!sponsor}><summary>{copy.kitSponsorEras}<small className="wk-k" dir="ltr">{sponsorEras.length}</small></summary>
     <ul className="wkk-era-list">{sponsorEras.map(e=><li key={e.name+e.from}><a className="wkk-era min-h-tap" aria-current={sponsor&&e.name.toLowerCase()===sponsor.toLowerCase()?'true':undefined} href={href({sponsor:e.name,maker:null,type:'all'})}><b className="wk-head">{e.name}</b><span className="wk-num" dir="ltr">{span(e)}</span></a></li>)}</ul>
    </details>}
   </aside>
   <div className="wkk-kits-main">
    <OpenOnHash/>
    {all.length===0?<p className="wk-cap white" data-testid="kit-archive-empty">{copy.kitArchiveEmpty}</p>:kits.length===0?<p className="wk-cap white">{copy.kitNoMatch} <a href={href({maker:null,sponsor:null,type:'all'})}>{copy.kitClearFilters}</a></p>:<>
     {decades.map(([d,ss],i)=><details key={d} id={`era-${d}`} className="wk-fold wkk-decade" open={i===0||decades.length<=2||!!maker||!!sponsor}>
      <summary><b className="wk-num">{d}s</b><small className="wk-k">{copy.kitDecadeSummary.replace('{n}',String(decadeKits(ss))).replace('{s}',String(ss.length))}</small></summary>
      <div className="wkk-decade-in">
       {ss.length>1&&<p className="wkk-decade-jump">{ss.map(x=><a key={x} href={`#${anchor(x)}`} className="wkk-jump-s" aria-label={x}>{short(x)}</a>)}</p>}
       {ss.map(x=><Season key={x} s={x}/>)}
      </div>
     </details>)}
    {cfs&&morePhotos.length>0&&type==='all'&&<section className="wkk-kits-extra" data-testid="kit-cfs" aria-labelledby="cfs-h"><h2 id="cfs-h" className="wk-logo red sm wk-tilt">{copy.kitCfsTitle.replace('{n}',String(morePhotos.length))}</h2>
      <ul className="wkk-kits-grid">{morePhotos.map(k=><li key={k.image} data-kit-id={[id,'catalogue',k.image].join(':')} className="wk-sticker wkk-kit" data-type="photo"><span className="wkk-kit-art wk-sky"><img className="wkk-kit-img" data-archive-photo="" src={k.image} alt={`${k.season} ${k.type}`} width={k.width} height={k.height} loading="lazy" decoding="async"/></span><div className="wkk-kit-body"><p className="wk-head wkk-kit-maker"><bdi>{k.season}</bdi> · {copy[`kitHfkType_${k.type}` as keyof typeof copy]??k.type}{k.longSleeve?' · L/S':''}</p>{photoSlug[k.image]&&<KitOwnBar slug={photoSlug[k.image]!} copy={own}/>}</div></li>)}</ul></section>}
     {workerExtras.length>0&&type==='all'&&<section className="wkk-kits-extra" data-testid="kit-worker" aria-labelledby="wk-h"><h2 id="wk-h" className="wk-logo red sm wk-tilt">{copy.kitWorkerTitle.replace('{n}',String(workerExtras.length))}</h2>
      <p className="wk-coupon wkk-kits-note"><a href="/shirts?club=hapoel-tel-aviv">{copy.kitWorkerLink}</a></p>
      <ul className="wkk-kits-grid">{workerExtras.map(x=><li key={x.slug} data-kit-id={[id,'worker',x.slug].join(':')} className="wk-sticker wkk-kit" data-type="photo"><span className="wkk-kit-art wk-sky"><img className="wkk-kit-img" data-archive-photo="" src={x.src} alt={`${shirtDateText(x)} ${x.variantHe}`} width={150} height={150} loading="lazy" decoding="async"/></span><div className="wkk-kit-body"><p className="wk-head wkk-kit-maker"><bdi>{shirtDateText(x)}</bdi> · {x.variantHe}</p><KitOwnBar slug={x.slug} kitId={x.kitId} copy={own}/></div></li>)}</ul></section>}
     {hfk&&type==='all'&&<section className="wkk-kits-extra" data-testid="kit-hfk" aria-labelledby="hfk-h"><h2 id="hfk-h" className="wk-logo red sm wk-tilt">{copy.kitHfkTitle.replace('{n}',String(hfk.count))}</h2>
      <ul className="wkk-kits-grid">{hfk.kits.map(k=><li key={k.id} data-kit-id={[id,'hfk',k.id].join(':')} className="wk-sticker wkk-kit" data-type="drawing"><span className="wkk-kit-art wk-newsdots"><img className="wkk-kit-img" src={k.image} alt={`${k.period} ${k.type}`} width={150} height={263} loading="lazy" decoding="async"/></span><div className="wkk-kit-body"><p className="wk-head wkk-kit-maker"><bdi>{k.period}</bdi> · {copy[`kitHfkType_${k.type}` as keyof typeof copy] as string}</p>{k.maker&&<p className="wk-k">{k.maker}</p>}</div></li>)}</ul></section>}
    </>}
   </div>
  </div></KitOwnProvider>
  {/* the shirts end where a fan can wear them (16.11.2026): the club's own products, nothing while the shop is closed */}
  <Suspense fallback={null}><ShopStrip subject={id} limit={2} className="wkk-shop"/></Suspense>
 </main></ClubSurface>
}
