'use client'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AlbumScreen } from '@/components/clubs/life/hood/AlbumScreen'
import { insertOf } from '@/lib/life/hood/keepArt'
import { FoundCard } from '@/components/clubs/life/hood/FoundCard'
import { PageWhole } from '@/components/clubs/life/hood/PageWhole'
import { BagScreen } from '@/components/clubs/life/hood/BagScreen'
import { BusSheet } from '@/components/clubs/life/hood/BusSheet'
import { CareerDesk } from '@/components/clubs/life/hood/CareerDesk'
import { CityMap } from '@/components/clubs/life/hood/CityMap'
import { CloudCard } from '@/components/clubs/life/hood/CloudCard'
import { Cupboard } from '@/components/clubs/life/hood/Cupboard'
import { EndCard } from '@/components/clubs/life/hood/EndCard'
import { EntryCard, FirstHint, LifeSoFar } from '@/components/clubs/life/hood/EntryCard'
import { FullscreenRow } from '@/components/clubs/life/hood/FullscreenRow'
import { GestureCard } from '@/components/clubs/life/hood/GestureCard'
import { HelpGuide } from '@/components/clubs/life/hood/HelpGuide'
import { Hud, type HudProps } from '@/components/clubs/life/hood/Hud'
import { HudSettings } from '@/components/clubs/life/hood/HudSettings'
import { Indicators } from '@/components/clubs/life/hood/Indicators'
import { KeyBindsRow } from '@/components/clubs/life/hood/KeyBindsRow'
import { LeaveCard } from '@/components/clubs/life/hood/LeaveCard'
import { MapScreen } from '@/components/clubs/life/hood/MapScreen'
import { MissedCard } from '@/components/clubs/life/hood/MissedCard'
import { NotebookScreen } from '@/components/clubs/life/hood/NotebookScreen'
import { PeopleWork } from '@/components/clubs/life/hood/PeopleWork'
import { PlayGlass } from '@/components/clubs/life/hood/PlayGlass'
import { Cinematic, JobCard, Pause, Settings, StoryCard } from '@/components/clubs/life/hood/Screens'
import { Boot, NameEntry, Title, Walk } from '@/components/clubs/life/hood/Walk'
import { ShopModal } from '@/components/clubs/life/hood/ShopModal'
import { Slip } from '@/components/clubs/life/hood/Slip'
import { TableCard } from '@/components/clubs/life/hood/TableCard'
import { AimPath, PowerArc } from '@/components/clubs/life/hood/kit/Kit'
import { Talk } from '@/components/clubs/life/hood/Talk'
import { TravelSheet } from '@/components/clubs/life/hood/TravelSheet'
import {CardBtn} from '@/components/clubs/life/hood/card/Card'
import { Film } from '@/components/clubs/life/hood/Film'
import css from '@/components/clubs/life/hood/hood.module.css'
import { enLine, thingOnCard } from '@/lib/life/hood/saidThing'
import { wearLivery } from '@/lib/club-livery'
import { albumPages, pageNow } from '@/lib/life/hood/album'
import { bagOf } from '@/lib/life/hood/bag'
import { cupboardOf } from '@/lib/life/hood/cupboard'
import type { District } from '@/lib/life/hood/district/build'
import { cityLevel } from '@/lib/life/hood/district/level'
import { lifeSoFar, whoCard } from '@/lib/life/hood/entry'
import { LONG_WAY_VIEW } from '@/lib/life/hood/gesture'
import { DEFAULT_HUD, denyFor, TEXT_SCALE } from '@/lib/life/hood/hud'
import { clubLang, langDir, loadLang, setScreenLang, type Lang } from '@/lib/life/hood/lang'
import { hoodLevel, type HoodClub } from '@/lib/life/hood/level'
import { notebookOf } from '@/lib/life/hood/notebook'
import { glassStart, glassView } from '@/lib/life/hood/playGlass'
import { startHood } from '@/lib/life/hood/run'
import { DEFAULT_SETTINGS } from '@/lib/life/hood/save'
import { accentFor, brandAccent, cleanName, hotFor, inkFor } from '@/lib/life/hood/shell'
import { slipOf } from '@/lib/life/hood/slip'
import { storeOf } from '@/lib/life/hood/stores'
import { endCard } from '@/lib/life/hood/story/ending'
import { newPlay, storyLevel, storyTalk, startAt } from '@/lib/life/hood/story/play'
import { missionById, nextMissions } from '@/lib/life/hood/story/director'
import { storyWord } from '@/lib/life/hood/story/words'
import type { TalkNode } from '@/lib/life/hood/talk'
import { wardrobe } from '@/lib/life/hood/wardrobe'
import { hoodWord } from '@/lib/life/hood/words'

const w = (k: string, v: Record<string, string> = {}) => (/^(hood|hud|guide|city)\./.test(k) ? hoodWord(k, v) : storyWord(k, v))
const noop = () => {}
const STREET = '/life/worker/tlv/street.webp'

/** the screens of the game on a still of the street: the host's own props, a life already half lived */
export function UiQa({ club, district, mark, screen, lang: asked, touch, reduced, text }: { club: HoodClub; district: District | null; mark: string; screen: string; lang?: string; touch: boolean; reduced: boolean; text?: string }) {
  const lang: Lang = asked === 'en' || asked === 'he' || asked === 'el' ? asked : clubLang(club.id)
  const [ready, setReady] = useState(false)
  useEffect(() => { let on = true; void loadLang(lang).then(t => { if (on) { setScreenLang(lang, t); setReady(true) } }); return () => { on = false } }, [lang])
  const { accent, on } = accentFor(club.skin, club.id), hot = hotFor(club.skin, club.id)
  const style = {
    '--lg-brand': brandAccent(club.skin, club.id), '--lg-accent': accent, '--lg-on-accent': on, '--lg-hot': hot.hot, '--lg-on-hot': hot.on, '--lg-paper-accent': inkFor(club.skin, club.id), ...wearLivery({ primary: accent, on }),
    '--lg-accent-2': accentFor({ ...club.skin, p: club.skin.s, s: club.skin.p }, club.id).accent, '--lg-deny': denyFor(club.skin) === 'red' ? 'var(--life-scene-awning-red)' : 'var(--lg-cream)',
    '--hud-scale': String(TEXT_SCALE[text === 's' || text === 'l' ? text : 'm']), '--lg-scrim': '66%',
  } as CSSProperties
  return (
    <div className={css.lgRoot} style={style} lang={lang} data-lang={lang} data-dir={langDir(lang)} data-reduced={reduced} data-life="hood" data-screen={screen} data-ready={ready}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={css.lgCanvas} src={STREET} alt="" style={{ objectFit: 'cover' }} data-look={/^title|^name/.test(screen) ? 'title' : 'none'} />
      <div className={css.lgVeil} data-v={/^talk/.test(screen) ? 'talk' : /^title/.test(screen) ? 'title' : 'none'} />
      {ready && <One club={club} district={district} mark={mark} screen={screen} touch={touch} reduced={reduced} accent={accent} />}
    </div>
  )
}

function One({ club, district, mark, screen, touch, reduced, accent }: { club: HoodClub; district: District | null; mark: string; screen: string; touch: boolean; reduced: boolean; accent: string }): ReactNode {
  const things = club.things, born = club.born ?? 1978
  const state = useMemo(() => { const s = startAt(club.id, 'the-way-in'); return { ...s, money: 42, bonds: { ...s.bonds, dad: 4, mate: 3, kiosk: 1 }, flags: { ...s.flags, 'been:home': true, 'been:kiosk': true, 'been:ground': true } } }, [club.id])
  const cards = (things?.cards ?? []).filter((_, i) => i % 3 !== 1).map(c => c.id)
  const refs = { clock: useRef(null), arrow: useRef(null), dist: useRef(null), map: useRef(null), ring: useRef(null), acts: useRef(null) } as unknown as HudProps['refs']
  const run = useMemo(() => startHood(storyLevel(district ? cityLevel(hoodLevel(club, 1), district, 1) : hoodLevel(club, 1)).level), [club, district])
  const names: Record<string, string> = Object.fromEntries(run.level.hood!.people.map(p => [p.id, p.name ?? hoodWord(`hood.who.${p.id}`)]))
  const offers = nextMissions(state), next = offers[0]?.mission
  const [s, setS] = useState(DEFAULT_SETTINGS)
  useEffect(() => {
    const d = refs.dist.current as unknown as HTMLElement | null, c = refs.clock.current as unknown as HTMLElement | null
    if (d) d.textContent = '180 m'
    if (c) c.textContent = '18:25'
  })
  const hud = (o: Partial<HudProps>) => <Hud title={next ? w(`story.m.${next.id}.title`) : undefined} steps={{ n: 2, of: 4 }} w={w} refs={refs} hidden={false} touch={touch} cam="chase" sprintOn={false} ghost={false} onCoachOk={noop} kicker={w('story.active.kicker', { title: next ? w(`story.m.${next.id}.title`) : '', n: '2', m: '4' })} objective={next ? w('story.next.life', { who: names[next.giver] ?? next.giver }) : ''} free={false} hasTarget
    place={null} banner={null} near={null} cash={42} stickAt={null} onMap={noop} onPause={noop} onBag={noop} onCam={noop} onTalk={noop} onSprint={noop} onNotebook={noop} onAlbum={noop}
    album={{ season: '1986–87', n: 7, all: 24, whole: false }} heart={62} hello={w('hud.hello.evening', { name: 'Dani' })} people={3} stick={{ down: noop, move: noop, up: noop }} reduced={reduced} {...o} />
  const title = (hasSave: boolean) => <Walk on era={hasSave ? 'father' : 'child'} step="title"><Title w={w} mark={mark} crest={things?.crest ?? null} club={club.skin.name} clubHref="#" hasSave={hasSave} saveName="Dani" onContinue={noop} onNew={noop} onSettings={noop} cloud="out" onCloud={noop} /></Walk>
  // the hand of the album's stand: the last three he found, stuck in for real on the stand
  const [stuckQa, setStuckQa] = useState<string[]>([]), last = pageNow(albumPages(things, born, state.age, cards))?.slots.filter(x => x.got).slice(0, 3).map(x => x.card.id) ?? [], handQa = last.filter(x => !stuckQa.includes(x))
  const [name, arg] = screen.split(':') as [string, string | undefined]
  const nightId = state.done.slice().reverse().find(m => club.nights?.[m]) ?? null
  const ward = { born, age: state.age, keeps: state.keeps, flags: state.flags, bonds: state.bonds, bought: [] as number[] }
  switch (name) {
    case 'boot': return <Walk on era="child" step="boot" k={0.62}><Boot w={w} k={0.62} /></Walk>
    case 'title': return title(arg === 'saved')
    case 'name': return <Walk on era="child" step="name"><NameEntry w={w} clean={cleanName} onGo={noop} onBack={noop} /></Walk>
    case 'who': { const c = whoCard({ name: 'Dani', age: 6, town: club.town ?? null, year: born + 6 }); return <EntryCard w={w} view={{ kind: 'who', ...c }} crest={things?.crest ?? null} onGo={noop} /> }
    case 'intro': return <Cinematic w={w} lines={['feel.open.1', 'feel.open.2'].map(k => w(k))} reduced={reduced} ms={600000} onDone={noop} />
    case 'narr': return <Film w={w} glass={{ fx: null, shot: 0, caption: null, insert: null } as never} shirt={null} crest={null} night={null} narr={w('story.narr.first-morning.1')} narrThing={thingOnCard(born + 6, 'story.narr.first-morning.1')} onSkip={noop} />
    case 'hud': return <>{hud(arg === 'free' ? { free: true, objective: w('hood.free'), kicker: w('hood.kicker') }
      : arg === 'busy' ? { near: w('hood.hud.talk.to', { name: names.mate ?? '' }), onCut: noop, onTable: noop, feel: { clock: { key: 'feel.clock.kickoff', left: 95, hot: true, late: false }, promises: [], watch: false, carry: true, find: null }, voice: { id: 1, who: names.mate ?? '', text: w('story.idle.mate') } }
      : arg === 'voice' ? { voice: { id: 1, text: w('feel.cb.half-ticket'), thing: thingOnCard(born + 6, 'feel.cb.half-ticket') } }
      : arg === 'see' ? { near: w('hood.scene.the-mirror.see'), nearThing: thingOnCard(born + 6, 'hood.scene.the-mirror.see'), banner: { id: 1, kind: 'minor', title: w('hood.place.home'), sub: w('hood.reveal.home'), thing: thingOnCard(born + 6, 'hood.reveal.home') } }
      : {})}{arg === 'hint' && <FirstHint text={w(touch ? 'story.entry.hint.walk.touch' : 'story.entry.hint.walk.keys')} step="walk" later={w('hood.hint.later')} onLater={noop} />}
      {arg === 'what' && <div className={css.lgWhat} role="status"><p>{w('guide.now.who', { who: names.mate ?? '', place: w('hood.place.kiosk'), m: '180' })}</p><div><button type="button" className="min-h-tap" data-primary="true">{w('guide.now.way')}</button><button type="button" className="min-h-tap">{w('guide.now.book')}</button></div></div>}
      {arg === 'toasts' && <Indicators thing={id => ({nameKey: `story.keep.${id}`, look: null, year: null})} w={w} name={x => names[x] ?? x} stamp={{ id: 1, key: 'hood.stamp.done', kind: 'done' } as never} items={[]} />}</>
    case 'talk': { const who = (next?.giver ?? 'dad') as 'dad', script = storyTalk(newPlay(state), who), node = arg === 'line' ? { id: 'l', who, line: `story.idle.${who}`, next: null } : script.nodes[script.start]!
      return <Talk portrait={who} auto={arg === 'city'} node={node as TalkNode} name={names[who] ?? ''} w={w} reduced onGo={noop} onChoose={noop} onLeave={noop} /> }
    case 'play': return <>{hud({ quiet: true })}<PlayGlass w={w} view={glassView(glassStart({ skill: (arg ?? 'hold') as 'hold', at: 'ground' }, { money: 42, bonds: state.bonds }))} onPress={noop} onHold={noop} onPick={noop} onLeave={noop} /></>
    case 'stand': return hud({})
    case 'aim': return <>{hud({ quiet: true })}<div className={css.lgAim} data-in="true" style={{ '--aim': .12, '--zone': .26 } as CSSProperties}><AimPath className={css.lgAimPath} /><PowerArc className={css.lgAimArc} /></div></>
    case 'missed': return <MissedCard w={w} fail={{ kind: 'missed-moment', words: w('hood.miss.qa.line') }} onRetry={noop} onCarry={noop} />
    case 'gesture': return <GestureCard w={w} view={LONG_WAY_VIEW} onPick={noop} />
    case 'cloud': return <CloudCard w={w} onClose={noop} />
    case 'leave': return <LeaveCard w={w} leave={{ href: '#', saved: true, kind: 'shop' } as never} onStay={noop} />
    case 'job': return <JobCard w={w} title={next ? w(`story.m.${next.id}.title`) : ''} onGo={noop} onMap={noop} />
    case 'table': return <TableCard w={w} onPick={noop} onClose={noop} view={{ night: 'qa', version: 'gate', why: 'story.heist.the-end.first', items: [{ need: 'thing', mission: 'qa', state: 'open', way: null, ways: [{ id: 'confetti', effect: 'story:accept:qa' }], lead: true }, { need: 'money', mission: 'qa', state: 'done', way: 'shift', ways: [], lead: false }, { need: 'people', mission: 'qa', state: 'open', way: null, ways: [{ id: 'dad', effect: 'story:accept:qa' }, { id: 'mate', effect: 'story:accept:qa' }], lead: false }] }} />
    case 'chapter': return <StoryCard onGo={noop} reduced={reduced} view={{ kind: 'chapter', kicker: `${w('story.stage.teen')} · ${w('story.chapter', { n: '6' })}`, title: next ? w(`story.m.${next.id}.title`) : '', lines: [w('story.later.1'), w(arg ? `story.entry.bridge.${arg}` : 'story.theme.teen')], things: arg ? insertOf([], enLine(`story.entry.bridge.${arg}`)) : [], year: born + 20, chips: [], archive: null, plate: STREET, go: w('story.card.go') }} />
    case 'aftermath': { const n = nightId ? club.nights?.[nightId] : null; return <StoryCard onGo={noop} onRemember={noop} reduced={reduced} view={{ kind: 'aftermath', kicker: w('story.stage.child'), title: nightId ? w(`story.m.${nightId}.title`) : '', lines: [nightId ? w(`story.m.${nightId}.aftermath`) : ''], chips: [{ label: names.dad ?? '', value: '+2', tone: 'up' }, { label: w('story.delta.money'), value: '-5', tone: 'down' }, { label: w('story.delta.kept'), value: w('story.keep.scarf'), tone: 'box' }], plate: null, things: insertOf(['first-stub']), year: n?.year, archive: n?.match ? { kicker: w('story.archive.paper'), date: n.on ?? String(n.year), result: n.match.result, title: null, titleLocale: null, source: null } : null, go: w('story.card.continue'), remember: { label: w('story.card.remember'), done: false } }} /> }
    case 'map': return <MapScreen club={club.id} w={w} run={run} year={born + state.age} keeps={state.keeps} waypoint={null} wayLabel="" onWaypoint={noop} onClose={noop} onTab={noop} onCity={noop} accent={accent} mapKey={0} reduced={reduced} clock="18:25" objective={next ? w('story.next.life', { who: names[next.giver] ?? '' }) : ''} target={null} travel={{ fresh: () => false, known: id => id !== 'school', mode: 'walk', change: noop, price: () => 4, cash: 42, taxi: noop, race: noop }} />
    case 'city': return <CityMap w={w} club={club.id} year={born + state.age} canTravel onDistrict={noop} onTravel={noop} onClose={noop} />
    case 'album': return <AlbumScreen onTab={() => undefined} w={w} pages={albumPages(things, born, state.age, arg === 'last' ? (things?.cards ?? []).map(c => c.id) : cards)} wing={things?.wing} crest={things?.crest ?? null} hand={arg === 'none' ? [] : arg === 'last' ? handQa.slice(-1) : handQa} reduced={reduced} onStick={id => setStuckQa(x => [...x, id])} where={[w('hood.album.where.street', { n: '4' }), w('hood.album.where.swap')]} onClose={noop} />
    case 'found': return <>{hud({ album: { season: '1986–87', n: 7, all: 24, whole: false, hand: 2 } })}<FoundCard w={w} card={things!.cards[Number(arg) || 0]!} wing={things?.wing} line={w('hood.album.pasted', { season: '1986–87', n: '8', all: '24' })} share={8 / 24} double={arg === 'double' ? 2 : null} reduced={reduced} onStick={noop} /></>
    case 'whole': { const p = albumPages(things, born, state.age, (things?.cards ?? []).map(c => c.id)).find(x => x.now)!; return <div className={css.lgScreen} data-solid="true"><PageWhole w={w} page={p} label={p.season} wing={things?.wing} reduced={reduced} onClose={noop} /></div> }
    case 'bag': return <BagScreen w={w} items={bagOf({ batteries: 0, dadsScarf: false }, true, { keeps: state.keeps, carried: [] })} cards={(things?.cards ?? []).slice(0, 6)} cardsAll={things?.cards.length ?? 0} wing={things?.wing} accent={accent} second={club.skin.s} onWear={noop} onClose={noop} onTab={noop} onAlbum={noop} />
    case 'notebook': return <NotebookScreen onTab={() => undefined} w={w} book={notebookOf({ offers, open: null, flags: state.flags, places: run.level.hood!.places.map(p => p.id) })} who={id => names[id] ?? id} place={id => w(`hood.place.${id}`)} looking={null} waypoint={null} onLook={noop} onWay={noop} onClose={noop} dream={{ can: true, view: null }} onDream={noop}><LifeSoFar w={w} stubs={lifeSoFar(state, missionById)} /></NotebookScreen>
    case 'cupboard': return <Cupboard w={w} c={cupboardOf({ things, born, age: state.age, money: 42, keeps: state.keeps, moments: {}, sources: [], done: [], shirts: [], cards, stubs: [], dadsRail: null, mended: [] } as never)} crest={things?.crest ?? null} links={{ album: '#', kits: '#', archive: '#' }} onBuy={noop} onFilm={noop} onClose={noop} onTab={noop} ward={wardrobe(things, ward)} />
    case 'store': return <ShopModal w={w} store={storeOf('club', { clubId: club.id, things, ward, money: 42, week: state.week, day: state.day, born, age: state.age } as never)} mode={(arg === 'bag' ? { m: 'bag' } : arg === 'fitting' ? { m: 'fitting' } : { m: 'inspect', key: 'club:acc:scarf' })} held={null} wearing={null} basket={['club:acc:scarf']} onMode={noop} onAdd={noop} onRemove={noop} onHold={noop} onHeld={noop} onEquip={noop} onConfirm={noop} onArchive={noop} onReal={noop} onClose={noop} />
    case 'slip': return <Slip w={w} slip={slipOf(things?.quiz, born + state.age, 'w1d1')} triviaHref="#" onPaid={noop} onClose={noop} />
    case 'travel': return <TravelSheet w={w} way="coach" money={42} mate={names.mate ?? ''} onBoard={noop} onCancel={noop} />
    case 'bus': return <BusSheet w={w} here={1} best={3} stops={[0, 1, 2, 3, 4].map(i => ({ i, name: w('hood.bus.stopN', { n: String(i + 1) }), by: i === 3 ? [w('hood.place.ground')] : [], m: Math.abs(i - 1) * 280 }))} onPick={noop} onCancel={noop} />
    case 'desk': return <CareerDesk w={w} kind={arg === 'owner' ? 'owner' : 'founder'} onClose={noop} onSettle={noop} />
    case 'people': return <PeopleWork w={w} who={id => names[id] ?? hoodWord(`hood.who.${id}`)} met={id => id} view={{ people: [{ who: 'dad', trust: 4 }, { who: 'mate', trust: 3 }], met: [], work: [], promises: [] }} onClose={noop} />
    case 'pause': return <Pause w={w} mark={mark} crest={things?.crest ?? null} club={club.skin.name} name="Dani" thought={next ? w(`story.m.${next.id}.offer`) : null} captions onCaptions={noop} onPeople={noop} onShops={noop} onPhoto={noop} onCupboard={noop} onResume={noop} onMap={noop} onBag={noop} onSettings={noop} onHelp={noop} onQuit={noop} cloud="out" onCloud={noop} />
    case 'settings': return <SettingsAt tab={arg}><Settings w={w} s={s} quality="lite" onChange={setS} onBack={noop} hud={part => <HudSettings w={w} p={DEFAULT_HUD} onChange={noop} onReplay={noop} part={part} />} keys={<><FullscreenRow w={w} /><KeyBindsRow w={w} binds={{}} onChange={noop} /></>} /></SettingsAt>
    case 'help': return <HelpGuide w={w} onBack={noop} />
    case 'end': { const e = endCard({ ...state, done: [...state.done, 'the-way-home'], flags: { ...state.flags, ending: 'give' } }, { club: club.skin.name, nights: club.nights ?? {}, ending: 'give' }); return e ? <EndCard w={w} card={e} club={club.skin.name} page={null} onClose={noop} onAlbum={noop} onNew={noop} /> : null }
    case 'error': return <div className={css.lgErr}><section className={css.lgCard} role="alertdialog"><h2>{w('hood.brand')}</h2><p>{w('hood.err')}</p><div className={css.lgErrActions}><CardBtn primary onClick={noop}>{w('hood.boot.retry')}</CardBtn><CardBtn quiet onClick={noop}>{w('hood.boot.leave')}</CardBtn></div></section></div>
    default: return null
  }
}

/** opens Settings on one of its tabs, by the tab's own button */
function SettingsAt({ tab, children }: { tab?: string; children: ReactNode }) {
  useEffect(() => { if (tab) document.querySelector<HTMLButtonElement>(`[data-life="hood-set-tab-${tab}"]`)?.click() }, [tab])
  return <>{children}</>
}
