import {clubSubMetadata,GATE_DESCRIPTION} from '@/lib/seo/club'
import Link from 'next/link'
import {Suspense} from 'react'
import {ShopStrip} from '@/components/shop/ShopStrip'
import {NextStep} from '@/components/universe/NextStep'
import {REGISTRY} from '@/lib/master/registry'
import {notFound} from 'next/navigation'
import {ClubSurface} from '@/components/clubs/ClubSurface'
import {requestClub} from '@/lib/clubs/request'
import {sharedGate,gateAvailability} from '@/lib/clubs/gates'
import {uiLocale} from '@/lib/clubs/locale'
import {gameCopy} from '@/lib/clubs/game-copy'
import {roundFrom} from '@/lib/rotation/round'
import {GateHead} from '@/components/clubs/GateHead'
import {PlayHeader} from '@/components/clubs/PlayHeader'
import {modeOf,isPlayMode} from '@/lib/clubs/layout-mode'
import {GATE_VIEWS} from '@/components/clubs/gates/registry'
import type {GateSearch,ViewKey} from '@/components/clubs/gates/types'
/** the gates that are about shirts: their end shows the club's shirts for sale */
const SHIRT_GATES=new Set(['kits','kit-builder'])
export const dynamic='force-dynamic'
export async function generateMetadata({params}:{params:{slug:string;gate:string}}){const c=REGISTRY.find(r=>r.id===params.slug),g=sharedGate(params.gate),name=g?(gameCopy('en') as Record<string,string>)[`gate.${g.key}`]:null;if(!c||!g)return {title:[name,c?.name].filter(Boolean).join(' · ')||'Club games'};return clubSubMetadata({id:c.id,name:c.name,sub:g.key,title:name||g.name,description:GATE_DESCRIPTION[g.key]?.(c.name)})}
export default async function Page({params,searchParams}:{params:{slug:string;gate:string};searchParams:GateSearch}){
 const gate=sharedGate(params.gate)
 if(!gate||gate.key==='timeline')notFound()
 const resolved=await requestClub(params.slug,gate.number)
 if(!resolved)notFound()
 const club=resolved.data,locale=uiLocale(searchParams.lang),copy=gameCopy(locale),readiness=gateAvailability(club,gate.key),round=roundFrom(searchParams)
 const gameKey=`${club.identity.id}:${club.version}:${round.seed}:${round.cursor}:${locale}:${searchParams.topic||''}:${searchParams.era||''}:${searchParams.hard||''}`
 const mode=modeOf(gate.key),compact=readiness.playable&&isPlayMode(mode),sub={xi:'xiSub',trivia:'triviaSub',lineup:'lineupSub','kit-builder':'kitSub',kits:'kitsSub',memory:'memorySub',polls:'pollSub',goal:'goalSub','royal-rumble':'rumbleSub','blind-cow':'mysterySub',derby:'derbySub',archive:'archiveSub',timeline:'archiveSub'}[gate.key] as keyof typeof copy
 const langLinks=(['en','he'] as const).map(l=>({l,label:l==='en'?copy.english:copy.hebrew,href:`?${new URLSearchParams({...searchParams,lang:l} as Record<string,string>)}`}))
 const View=GATE_VIEWS[gate.key as ViewKey]
 return <ClubSurface theme={club.theme} clubId={club.identity.id} locale={locale} tabbar={!compact}><main id="main" className={`mag-game mx-auto min-h-screen ${SHIRT_GATES.has(gate.key)?'max-w-7xl':gate.key==='royal-rumble'?'max-w-5xl':'max-w-3xl'} px-gutter py-8`} lang={locale} data-mode={mode} data-gate={gate.key}>
  {compact?<PlayHeader clubId={club.identity.id} clubName={club.identity.name} title={copy[`gate.${gate.key}`]} locale={locale} help={String(copy[sub])} copy={{back:copy['play.back'],help:copy['play.help'],close:copy['play.close'],fanlife:copy['play.fanlife'],language:copy['play.language']}} langLinks={langLinks} gateNo={String(gate.number).padStart(2,'0')} gateWord={copy.ticketGate} pin={{href:`/clubs/${club.identity.id}/${gate.key}`,label:`${club.identity.name} · ${copy[`gate.${gate.key}`]}`}}/>:<GateHead clubId={club.identity.id} clubName={club.identity.name} hubLabel={copy.hub} gateNo={String(gate.number)} gateNoLabel={copy.gateNo} title={copy[`gate.${gate.key}`]} state={readiness.state} stateLabel={copy[`state.${readiness.state}` as 'state.READY']} locale={locale} langLinks={langLinks} pin={{href:`/clubs/${club.identity.id}/${gate.key}`,label:`${club.identity.name} · ${copy[`gate.${gate.key}`]}`}}/>}
  {!readiness.playable?<section className="game-panel wga-locked" data-testid="gate-locked"><h2>{copy.locked}</h2><p>{copy.lockedNote}</p><Link className="game-button" href={`/clubs/${club.identity.id}?lang=${locale}`}>{copy.backToClub}</Link></section>:<>
   {readiness.state==='PARTIAL'&&<p className="wk-cap white wga-partial">{copy.partial}</p>}
   {await View({club,locale,copy:copy as never,round,gameKey,searchParams,state:readiness.state,allowed:k=>{const g=sharedGate(k);return !!g&&resolved.allowGate(g.number)}})}
   {/* CF-01: rendered for every gate, shown only once the game has put its result on screen (DiscoveryUnit `after`) */}
   <Suspense fallback={null}><NextStep gate={gate.key} club={club.identity.id} name={club.identity.name} locale={locale} floating={compact}/></Suspense>
   {/* the shirt games end at the club's shirts for sale (16.11.2026); nothing renders while the shop has none */}
   {SHIRT_GATES.has(gate.key)&&<Suspense fallback={null}><ShopStrip subject={club.identity.id} limit={2} className="wkk-shop"/></Suspense>}
  </>}
 </main></ClubSurface>
}
