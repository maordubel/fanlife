import {clubSubMetadata} from '@/lib/seo/club'
import Link from 'next/link'
import {headers} from 'next/headers'
import {notFound} from 'next/navigation'
import {Suspense,type CSSProperties} from 'react'
import {ShopStrip} from '@/components/shop/ShopStrip'
import {ClubSurface} from '@/components/clubs/ClubSurface'
import {KitPlate} from '@/components/clubs/games/KitPlate'
import {ShirtMark} from '@/components/clubs/ClubGateWall'
import {readState} from '@/lib/master/store'
import {loadClub,resolveClubId} from '@/lib/clubs/resolver'
import {evaluationMode} from '@/lib/master/mode'
import {REGISTRY} from '@/lib/master/registry'
import {clubTheme} from '@/lib/clubs/theme'
import {uiLocale} from '@/lib/clubs/locale'
import {clubHref} from '@/lib/clubs/club-href'
import {kitViews,type KitView} from '@/lib/clubs/gate-content'
import {variantOf} from '@/lib/clubs/kit-model'
import {kitArt} from '@/lib/clubs/kit-sources'
import {clubKitPhotoOf} from '@/lib/clubs/kitArchive'
import {hfkFor} from '@/lib/clubs/kit-hfk'
import {cfsFor,cfsPhoto} from '@/lib/clubs/kit-cfs'
import {cfsShirtSlug,fanShirts,shirtSlugFor} from '@/lib/fanlife/catalog'
import {shirtDateText} from '@/lib/fanlife/collector/cards'
import {KitOwnBar,KitOwnProvider,type OwnCopy} from '@/components/clubs/KitOwn'
import {KitCard,type KitCardCopy} from '@/components/clubs/kits/KitCard'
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
 const [state,core]=await Promise.all([readState(),loadClub(id)])
 const c=state.clubs.find(x=>x.id===id)
 if(!c)notFound()
 const locale=uiLocale(searchParams.lang),copy=locale==='he'?he:en,theme=core?.data.theme||clubTheme(REGISTRY.find(r=>r.id===id)||c)
 const variant=id==='atalanta'?archiveVariant:variantOf
 const all=core?kitViews(core.data):[],type=(TYPES as readonly string[]).includes(searchParams.type??'')?searchParams.type!:'all'
 const maker=searchParams.maker?.trim()||null,sponsor=searchParams.sponsor?.trim()||null,same=(a:string|null|undefined,b:string)=>(a??'').toLowerCase()===b.toLowerCase()
 const kits=all.filter(k=>(type==='all'||variant(k.type)===type)&&(!maker||same(k.maker,maker))&&(!sponsor||same(k.sponsor,sponsor))).sort((a,b)=>year(b.season)-year(a.season)||TYPES.indexOf(variant(a.type))-TYPES.indexOf(variant(b.type))||a.id.localeCompare(b.id))
 const seasons=[...new Set(kits.map(k=>k.season))]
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
 const present=TYPES.filter(t=>all.some(k=>variant(k.type)===t))
 const slugOf=Object.fromEntries(await Promise.all(kits.map(async k=>[k.id,await shirtSlugFor(id,k)] as const)))
 const photoSlug=Object.fromEntries(await Promise.all((cfsFor(id)?.kits??[]).map(async k=>[k.image,await cfsShirtSlug(id,k.image)] as const)))
 const catalogue=await fanShirts(),catSrc:Record<string,string>={}
 for(const k of kits){const sl=slugOf[k.id];const sh=sl?catalogue.find(x=>x.slug===sl):null;if(sh?.src&&sh.src.startsWith('/kits/'))catSrc[k.id]=sh.src}
 const usedSrc=new Set(Object.values(catSrc))
 const workerExtras=id==='hapoel-tel-aviv'?catalogue.filter(x=>x.club===id&&x.src.startsWith('/kits/')&&!usedSrc.has(x.src)).sort((a,b)=>b.year-a.year||a.variant.localeCompare(b.variant)):[]
 const own:OwnCopy={have:copy.kitOwnHave,haveOn:copy.kitOwnHaveOn,want:copy.kitOwnWant,wantOn:copy.kitOwnWantOn,closet:copy.kitOwnCloset,market:copy.kitOwnMarket,saved:copy.kitOwnSaved,label:copy.kitOwnLabel}
 const ownSlugs=[...new Set([...Object.values(slugOf),...Object.values(photoSlug),...workerExtras.map(x=>x.slug)].filter((x):x is string=>!!x))]
 const hfk=hfkFor(id),cfs=cfsFor(id),shown=new Set(all.map(k=>`${k.season}|${variantOf(k.type)}`)),morePhotos=cfs?.kits.filter(k=>!shown.has(`${k.season}|${variantOf(k.type)}`))??[]
 const src=(ids:string[])=>ids.map(s=>core?.data.sources.find(x=>x.id===s)).filter((s):s is NonNullable<typeof s>=>!!s)
 const allSeasons=new Set(all.map(k=>k.season)).size
 const decades=[...seasons.reduce((m,s)=>{const d=Math.floor(year(s)/10)*10;m.set(d,[...(m.get(d)??[]),s]);return m},new Map<number,string[]>())]
 const href=(p:{type?:string|null;maker?:string|null;sponsor?:string|null})=>{const base=clubHref(id,'kit-archive',locale),q=new URLSearchParams()
  const t=p.type===undefined?type:p.type,m=p.maker===undefined?maker:p.maker,sp=p.sponsor===undefined?sponsor:p.sponsor
  if(t&&t!=='all')q.set('type',t);if(m)q.set('maker',m);if(sp)q.set('sponsor',sp);const qs=q.toString();return qs?`${base}${base.includes('?')?'&':'?'}${qs}`:base}
 const typeHref=(t:string)=>href({type:t})
 // the album's index (29.11.2026): who made the shirts and who paid for the chest, era by era — every era one tap to its shirts
 const eras=(field:'maker'|'sponsor')=>{const bySeason=[...new Map([...all].sort((a,b)=>year(a.season)-year(b.season)).map(k=>[k.season,all.filter(x=>x.season===k.season)] as const))]
  const out:{name:string;from:string;to:string;n:number}[]=[]
  for(const [season,row] of bySeason){const home=row.find(k=>variantOf(k.type)==='home')??row[0]!,v=home[field];if(!v)continue
   const last=out[out.length-1];if(last&&last.name===v){last.to=season;last.n+=row.filter(k=>k[field]===v).length}else out.push({name:v,from:season,to:season,n:row.filter(k=>k[field]===v).length})}
  return out.reverse()}
 const makerEras=eras('maker'),sponsorEras=eras('sponsor')
 const span=(e:{from:string;to:string})=>{const a=year(e.from),b=year(e.to)+(/\//.test(e.to)?1:0);return a===b||b===a+1&&/\//.test(e.to)&&e.from===e.to?e.from:`${a}–${String(b).slice(-2)}`}
 const cardCopy:KitCardCopy={open:copy.kitOpen,close:copy.kitClose,drawing:copy.kitDrawingView,photo:copy.kitPhotoView,noMaker:copy.kitArchiveNoMaker,design:copy.kitArchiveDesign,colours:copy.kitArchiveColours,shorts:copy.kitArchiveShorts,socks:copy.kitArchiveSocks,sources:copy.kitArchiveSources,download:copy.kitDownloadSvg,rebuild:copy.kitRebuild,photoBadge:copy.kitPhotoBadge,season:copy.wkkSeason}
 const rebuildHref=core?.data.gates['kit-builder']?.playable?clubHref(id,'kit-builder',locale):null
 const longest=Math.max(6,...c.name.split(/\s+/).map(w=>w.length))
 const Card=({k}:{k:KitView})=>{
  const photo=clubKitPhotoOf(id,k)??catSrc[k.id]??cfsPhoto(id,k.season,k.type),a=kitArt(id,k.id,k.season,k.type,k.also),v=variant(k.type)
  const reference=id==='atalanta'?[k.id,...(k.also??[])].map(key=>atalantaPhotosById.get(key)).find(Boolean):undefined
  const realPhoto=photo??a?.image??a?.preview??null
  const data={id:k.id,season:k.season,label:cardLabel(k.type,k.id),type:v,maker:k.maker,sponsor:k.sponsor??null,design:k.design,colours:k.colours,
   shorts:k.shorts?[k.shorts.colour,k.shorts.trim].filter(Boolean).join(' / '):null,socks:k.socks?[k.socks.colour,k.socks.trim].filter(Boolean).join(' / '):null,
   sources:src(k.sources).map(x=>({publisher:x.publisher,url:x.url??null})),svg:a?.svg??null,photo:realPhoto,title:`${c.name} ${k.season} · ${cardLabel(k.type,k.id)}`}
  const extra=reference?<details className="wkk-kit-more"><summary>{copy.kitArchivePhoto}</summary><figure>
     {/* eslint-disable-next-line @next/next/no-img-element */}
     <img src={reference.file} alt={`${c.name} ${k.season} · ${label(k.type)}`} width={640} height={420} loading="lazy" style={{width:'100%',height:'auto'}}/>
     <figcaption>{reference.credit} · <a href={reference.sourceUrl} target="_blank" rel="noopener noreferrer">{copy.kitOriginalPhoto} ↗</a>{' · '}{reference.licenseUrl?<a href={reference.licenseUrl} target="_blank" rel="noopener noreferrer">{reference.license} ↗</a>:reference.license} · {copy.kitPhotoResized}</figcaption>
    </figure></details>:null
  return <KitCard k={data} copy={cardCopy} fallback={<KitPlate kit={k} label={false}/>} rebuildHref={rebuildHref} extra={extra} own={slugOf[k.id]?<KitOwnBar slug={slugOf[k.id]!} copy={own}/>:undefined}/>}
 // a record with no drawing, no photograph and no named colour can only be a blank shirt: it is listed under the grid, not drawn as one
 const bare=(k:KitView)=>!k.colours.length&&!kitArt(id,k.id,k.season,k.type,k.also)?.svg&&!(clubKitPhotoOf(id,k)??catSrc[k.id]??cfsPhoto(id,k.season,k.type))
 const Season=({s}:{s:string})=>{const all=kits.filter(k=>k.season===s),row=all.filter(k=>!bare(k)),rest=all.filter(bare);return <section key={s} id={anchor(s)} className="wkk-season-sec" data-testid="kit-archive-season" aria-labelledby={`${anchor(s)}-h`}>
  <h3 className="wkk-season-bar" id={`${anchor(s)}-h`}><small className="wk-k">{copy.wkkSeason}</small><bdi className="wk-num">{s}</bdi><small className="wk-k wkk-season-n">{copy.wkkKitsN.replace('{n}',String(all.length))}</small></h3>
  {row.length>0&&<ul className="wkk-kits-grid2">{row.map(k=><Card key={k.id} k={k}/>)}</ul>}
  {rest.length>0&&<p className="wkk-season-more" data-testid="kit-archive-undrawn"><span className="wk-k">{copy.kitAlsoOnRecord}</span>{rest.map(k=><span key={k.id} className="wkk-chip">{cardLabel(k.type,k.id)}{k.maker?` · ${k.maker}`:''}{k.sponsor?` · ${k.sponsor}`:''}</span>)}</p>}
 </section>}
 // a decade's cover: its newest home shirt, drawn
 const decadeCover=(ss:string[])=>{const k=kits.find(x=>ss.includes(x.season)&&variantOf(x.type)==='home')??kits.find(x=>ss.includes(x.season));return k?kitArt(id,k.id,k.season,k.type,k.also)?.svg??null:null}
 const decadeKits=(ss:string[])=>kits.filter(k=>ss.includes(k.season)).length
 return <ClubSurface theme={theme} clubId={id} locale={locale}><main id="main" className="wkk wkk-kits kit-archive">
  <KitOwnProvider slugs={ownSlugs}><div className="wkk-kits-layout">
   <aside className="wkk-kits-side">
    <section className="wk-panel shadow wkk-kits-cover wk-stripes" aria-labelledby="kits-h">
     <Link className="wkk-kits-back min-h-tap" href={clubHref(id,'history',locale)}>‹ {copy.historyTitle}</Link>
     <div className="wkk-kits-label"><p className="wk-k red">{copy.kitArchiveKicker}</p><h1 id="kits-h" className="wk-logo red" style={{['--len' as string]:longest} as CSSProperties}>{c.name}</h1></div>
     <ShirtMark className="wkk-kits-shirt"/>
     <span className="wk-burst wkk-kits-burst" aria-hidden="true"/>
     {all.length>0&&<span className="wk-roundel wkk-kits-count"><b className="wk-num" dir="ltr">{all.length}</b><small className="wk-k">{copy.wkkKitsSeasons.replace('{n}',String(allSeasons))}</small></span>}
    </section>
    <p className="wkk-kits-lede">{copy.kitArchiveLede.replace('{n}',String(all.length))}</p>
    {all.length>0&&<nav className="wk-seg wkk-kits-types" aria-label={copy.kitArchiveFilter}>
     {(['all',...present] as const).map(t=><Link key={t} className="min-h-tap" aria-current={t===type?'page':undefined} href={typeHref(t)}>{t==='all'?copy.kitArchiveAll:copy[`kitType_${t}` as keyof typeof copy] as string}<small dir="ltr">{t==='all'?all.length:all.filter(k=>variantOf(k.type)===t).length}</small></Link>)}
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
     <ul>{decades.map(([d,ss])=>{const cover=decadeCover(ss);return <li key={d}><a className="wk-sticker wkk-decade-tile min-h-tap" href={`#decade-${d}`}>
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
     {decades.map(([d,ss],i)=><details key={d} id={`decade-${d}`} className="wk-fold wkk-decade" open={i===0||decades.length<=2||!!maker||!!sponsor}>
      <summary><b className="wk-num">{d}s</b><small className="wk-k">{copy.kitDecadeSummary.replace('{n}',String(decadeKits(ss))).replace('{s}',String(ss.length))}</small></summary>
      <div className="wkk-decade-in">
       {ss.length>1&&<p className="wkk-decade-jump">{ss.map(x=><a key={x} href={`#${anchor(x)}`} className="wkk-jump-s" aria-label={x}>{short(x)}</a>)}</p>}
       {ss.map(x=><Season key={x} s={x}/>)}
      </div>
     </details>)}
    {cfs&&morePhotos.length>0&&type==='all'&&<section className="wkk-kits-extra" data-testid="kit-cfs" aria-labelledby="cfs-h"><h2 id="cfs-h" className="wk-logo red sm wk-tilt">{copy.kitCfsTitle.replace('{n}',String(morePhotos.length))}</h2>
      <p className="wk-coupon wkk-kits-note">{copy.kitCfsCredit}</p>
      <ul className="wkk-kits-grid">{morePhotos.map(k=><li key={k.id} className="wk-sticker wkk-kit" data-type="photo"><span className="wkk-kit-art wk-sky"><img className="wkk-kit-img" data-archive-photo="" src={k.image} alt={`${k.season} ${k.type}`} width={k.width} height={k.height} loading="lazy" decoding="async"/></span><div className="wkk-kit-body"><p className="wk-head wkk-kit-maker"><bdi>{k.season}</bdi> · {copy[`kitHfkType_${k.type}` as keyof typeof copy]??k.type}{k.longSleeve?' · L/S':''}</p><p className="wk-k wkk-kit-svg"><a href={k.credit?.page??k.credit?.url??cfs.source.archivePage} target="_blank" rel="noopener noreferrer">{k.credit?.publisher??cfs.source.publisher}</a></p>{photoSlug[k.image]&&<KitOwnBar slug={photoSlug[k.image]!} copy={own}/>}</div></li>)}</ul></section>}
     {workerExtras.length>0&&type==='all'&&<section className="wkk-kits-extra" data-testid="kit-worker" aria-labelledby="wk-h"><h2 id="wk-h" className="wk-logo red sm wk-tilt">{copy.kitWorkerTitle.replace('{n}',String(workerExtras.length))}</h2>
      <p className="wk-coupon wkk-kits-note">{copy.kitWorkerCredit} <a href="/shirts?club=hapoel-tel-aviv">{copy.kitWorkerLink}</a></p>
      <ul className="wkk-kits-grid">{workerExtras.map(x=><li key={x.slug} className="wk-sticker wkk-kit" data-type="photo"><span className="wkk-kit-art wk-sky"><img className="wkk-kit-img" data-archive-photo="" src={x.src} alt={`${shirtDateText(x)} ${x.variantHe}`} width={150} height={150} loading="lazy" decoding="async"/></span><div className="wkk-kit-body"><p className="wk-head wkk-kit-maker"><bdi>{shirtDateText(x)}</bdi> · {x.variantHe}</p><KitOwnBar slug={x.slug} kitId={x.kitId} copy={own}/></div></li>)}</ul></section>}
     {hfk&&type==='all'&&<section className="wkk-kits-extra" data-testid="kit-hfk" aria-labelledby="hfk-h"><h2 id="hfk-h" className="wk-logo red sm wk-tilt">{copy.kitHfkTitle.replace('{n}',String(hfk.count))}</h2>
      <p className="wk-coupon wkk-kits-note">{copy.kitHfkCredit} <a href={hfk.source.homePage} target="_blank" rel="noopener noreferrer">{hfk.source.publisher}</a></p>
      <ul className="wkk-kits-grid">{hfk.kits.map(k=><li key={k.id} className="wk-sticker wkk-kit" data-type="drawing"><span className="wkk-kit-art wk-newsdots"><img className="wkk-kit-img" src={k.image} alt={`${k.period} ${k.type}`} width={150} height={263} loading="lazy" decoding="async"/></span><div className="wkk-kit-body"><p className="wk-head wkk-kit-maker"><bdi>{k.period}</bdi> · {copy[`kitHfkType_${k.type}` as keyof typeof copy] as string}</p>{k.maker&&<p className="wk-k">{k.maker}</p>}</div></li>)}</ul></section>}
    </>}
   </div>
  </div></KitOwnProvider>
  {/* the shirts end where a fan can wear them (16.11.2026): the club's own products, nothing while the shop is closed */}
  <Suspense fallback={null}><ShopStrip subject={id} limit={2} className="wkk-shop"/></Suspense>
 </main></ClubSurface>
}
