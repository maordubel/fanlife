'use client'
/**
 * LIFE · ATHENS, A QUARTER ON FOOT (owner, 30.12.2026: "let us complete Athens, to Piraeus"). The train brings him up in the
 * middle of it; he walks its real streets, and goes back down at any of its stations: to another quarter, or home to his own
 * street, where his life stands exactly as he left it (nothing of it is touched here). A page of its own, so a phone never
 * holds two streets. The engine is the street's own (createStage, stepHood); what is missing is everything of the story.
 * The loading is the ride: the line, its stops passing, where he changes. No words in code; logical properties.
 */
import {fetched} from '@/lib/life/hood/fetched'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import dynamic from 'next/dynamic'
import type {QuarterId} from '@/lib/life/hood/district/quarters'
import type {HoodClub} from '@/lib/life/hood/level'
import {hoodSpec} from '@/lib/life/hood/level'
import {atMouth, facing, outOf, quarterLevel, type Mouth, type QuarterDistrict} from '@/lib/life/hood/quarter/level'
import {linesAt, nameAt, ownStop, ride, stopById, stopsIn, type Leg, type Stop} from '@/lib/life/hood/quarter/metro'
import {loadAthens, type AthensRaw} from '@/lib/life/hood/map/athens'
import {bootPrefs, pickQuality} from '@/lib/life/hood/bootPrefs'
import {boxReport, openBox, readBox, sendBox} from '@/lib/life/hood/blackbox'
import {LOST_MS, noteBack} from '@/lib/life/hood/comeBack'
import {BEAT_MS, fell, markUp, openOn, sessionOf, tabName, type Rung} from '@/lib/life/hood/spare'
import {besideDog, canStroke, giveBall, startStroll, stepStroll, stroke, STROLL, type Stroll} from '@/lib/life/hood/quarter/stroll'
import {browserStore, readSave, writeSave, writeSettings, type HoodSettings, type Store} from '@/lib/life/hood/save'
import {clubLang, langDir, loadLang, setScreenLang, type Lang} from '@/lib/life/hood/lang'
import {hoodWord} from '@/lib/life/hood/words'
import {accentFor, hotFor} from '@/lib/life/hood/shell'
import {clothOf, closetWear} from '@/lib/life/hood/closet'
import {yearOf} from '@/lib/life/hood/things'
import {steerFrame, toWorld, type SteerFrame} from '@/lib/life/hood/steer'
import {stickAt as stickPush, STICK} from '@/lib/life/hood/stick'
import {startHood, stepHood, type HoodRun} from '@/lib/life/hood/run'
import {clockAfter} from '@/lib/life/hood/daylight'
import {cityAir, soundScene} from '@/lib/life/hood/soundScene'
import {openGround, STEP, type Input} from '@/lib/life/rush/sim'
import {carAt} from '@/lib/life/rush/level'
import {lightStreet} from '@/lib/life/rush-render/look/diet'
import {heroBody} from '@/lib/life/rush-render/human/age'
import {gpuHurt, noteGpuHurt} from '@/lib/life/rush-render/look/sharp'
import {facesReady} from '@/lib/life/type'
import NAMED from '@/lib/life/hood/quarter/named.json'
import type {Stage, View} from '@/lib/life/rush-render/stage'
import type {LifeSound} from '../sound'
import {Icon} from '../hood/Icons'
import {Sorry} from '../hood/Sorry'
import hood from '../hood/hood.module.css'
import css from './quarter.module.css'

type W = (k: string, v?: Record<string, string>) => string
const KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'])

/** inside the carriage: two windows with the tunnel's lamps (or, on the bus, the street's houses) running past, the rail and its straps, the seats' backs */
function Carriage({bus}: {bus: boolean}) {
  const homes = [[0, 120, 58], [66, 84, 46], [120, 140, 64], [192, 104, 52], [252, 128, 60]] as const
  return (
    <svg className={css.car} viewBox="-400 0 1200 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-by={bus ? 'bus' : 'metro'}>
      <defs><clipPath id="quarter-panes"><rect x="26" y="96" width="164" height="178" rx="16" /><rect x="210" y="96" width="164" height="178" rx="16" /></clipPath></defs>
      <rect x="-400" width="1200" height="440" className={css.wall} />
      {[-400, 0, 400].map(dx => <g key={dx} transform={`translate(${dx} 0)`}>
      <g clipPath="url(#quarter-panes)"><rect x="20" y="90" width="360" height="190" className={css.out} />
        {bus ? <g className={css.pass}>{[0, 1, 2].map(k => homes.map(([x, h, wd]) => <g key={k + '-' + x}><rect x={k * 316 + x} y={274 - h} width={wd} height={h} className={css.house} />{[0, 1, 2].flatMap(r => [0, 1].map(c => <rect key={r + '-' + c} x={k * 316 + x + 9 + c * (wd / 2 - 4)} y={284 - h + r * 26} width={wd / 2 - 14} height={12} className={css.pane} />))}</g>))}</g>
          : <g className={css.pass}>{[0, 1, 2, 3, 4, 5].map(k => <g key={k}><rect x={k * 158 + 40} y="112" width="58" height="9" rx="4" className={css.lamp} /><path d={`M${k * 158} 96v180`} className={css.rib} /><path d={`M${k * 158} 176h158M${k * 158} 190h158`} className={css.cable} /></g>)}</g>}
      </g>
      <g className={css.trim}><rect x="26" y="96" width="164" height="178" rx="16" /><rect x="210" y="96" width="164" height="178" rx="16" /><path d="M26 142h164M210 142h164" /></g>
      <path d="M0 58h400" className={css.rail} />
      {[56, 128, 200, 272, 344].map((x, i) => <g key={x} className={css.strap} style={{transformOrigin: `${x}px 58px`, animationDelay: `${-i * 0.23}s`}}><path d={`M${x} 58v34`} /><path d={`M${x} 92l-13 22h26z`} /></g>)}
      {[14, 112, 210, 308].map(x => <g key={x}><rect x={x} y="306" width="84" height="150" rx="18" className={css.seat} /><rect x={x + 10} y="318" width="64" height="150" rx="12" className={css.cloth} /></g>)}</g>)}
    </svg>
  )
}
/** the ride under the city while the quarter is laid: every leg with its line, its stops as dots, the train where the loading is */
function Ride({w, legs, to, k, mute}: {w: W; /** his language is still on its way: no word in another one meanwhile */ mute: boolean; legs: readonly Leg[]; to: Stop; k: number}) {
  const n = legs.reduce((a, l) => a + (l.by === 'metro' ? l.n : 3), 0) || 1, last = legs[legs.length - 1]
  let from = 0
  const line = legs.map(l => { const size = l.by === 'metro' ? l.n : 3, at = from; from += size; return {l, at, size} }), now = line.find(q => k * n <= q.at + q.size) ?? line[line.length - 1]
  const change = now && now.l !== last ? nameAt(now.l.to) : undefined
  return (
    <div className={css.ride} role="status" aria-label={w('hood.boot')} data-life="quarter-ride">
      <Carriage bus={now?.l.by === 'bus'} />
      <div className={css.board} data-mute={mute}>
        <p>{now ? now.l.by === 'metro' ? w('quarter.line', {n: String(now.l.line)}) : w('quarter.bus') : w('hood.boot')}{change && <span> · {w('quarter.change', {stop: w(`city.stop.${change.id}`)})}</span>}</p>
        <h1>{w(`city.stop.${to.id}`)}</h1>
        <div className={css.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k * 100)} aria-label={w('hood.boot')}>
          {line.map((q, i) => <b key={i} data-line={q.l.by === 'metro' ? q.l.line : 'bus'} style={{insetInlineStart: `${q.at / n * 100}%`, inlineSize: `${q.size / n * 100}%`}} />)}
          {Array.from({length: n + 1}, (_, i) => <i key={i} style={{insetInlineStart: `${i / n * 100}%`}} data-passed={i / n <= k} />)}
          <span style={{insetInlineStart: `${Math.min(1, k) * 100}%`}} />
        </div>
      </div>
    </div>
  )
}

/** down in the station: where to. His own street first, then every stop open that year, by the way he would ride there */
function Choose({w, raw, year, own, here, onPick, onClose, onHome}: {w: W; raw: AthensRaw | null; year: number; /** the station of his own street */ own: string; here: Stop; onPick: (s: Stop) => void; onClose: () => void; onHome: () => void}) {
  const list = raw ? stopsIn(raw, year, own).filter(s => s.id !== here.id && s.quarter !== 'ampelokipoi' && s.quarter !== stopById(own)?.quarter).map(s => ({s, legs: ride(raw, here, s, year)})).filter(q => q.legs.length) : []
  const say = (legs: readonly Leg[]) => { const n = legs.reduce((a, l) => a + (l.by === 'metro' ? l.n : 0), 0), ch = legs.length > 1 ? nameAt(legs[0]!.to) : undefined
    return [n ? w(n === 1 ? 'quarter.stops.one' : 'quarter.stops', {n: String(n)}) : '', legs.some(l => l.by === 'bus') ? w('quarter.bus') : '', ch ? w('quarter.change', {stop: w(`city.stop.${ch.id}`)}) : ''].filter(Boolean).join(' · ') }
  return (
    <section className={`${css.sheet} z-[64]`} role="dialog" aria-modal="true" aria-label={w('quarter.pick')} data-life="quarter-pick">
      <p>{w('quarter.here', {stop: w(`city.stop.${here.id}`)})}</p>
      <h2>{w('quarter.pick')}</h2>
      <button type="button" className={css.home + ' min-h-tap'} onClick={onHome} data-life="quarter-home">{w('quarter.home')}</button>
      <ol>{list.map(({s, legs}) => <li key={s.id}><button type="button" className="min-h-tap" onClick={() => onPick(s)} data-life={`quarter-to-${s.id}`}>
        <span className={css.lines}>{(raw ? linesAt(raw, s, year) : []).map(l => <i key={l} data-line={l}>{l}</i>)}</span><span><b>{w(`city.stop.${s.id}`)}</b><small>{w(`city.quarter.${s.quarter}`)} · {say(legs)}</small></span></button></li>)}</ol>
      <button type="button" className={css.stay + ' min-h-tap'} onClick={onClose} data-life="quarter-stay">{w('quarter.stay')}</button>
    </section>
  )
}

export type QuarterProps = {club: HoodClub; district: QuarterDistrict; quarter: QuarterId; to: string; from: string | null; quality?: 'lite' | 'high'; owner?: boolean; build?: string | null; /** the test stand: a year of its own, no save */ year?: number; probe?: boolean}

function Walked({club, district, quarter, to, from, quality: asked, owner, build, year: asYear, probe}: QuarterProps) {
  const own = ownStop(club.id)
  const start = useMemo(() => {
    const store: Store | null = browserStore(), p = bootPrefs({store, media: q => window.matchMedia(q).matches}), tab = tabName(sessionOf()), on = openOn(store, p.settings, p.coarse, tab)
    const s = readSave(store, club.id), age = s?.story?.state.age ?? 12, year = asYear ?? yearOf(club.born, age) ?? 1990
    return {store, coarse: p.coarse, osReduced: p.osReduced, settings: on.settings, on, tab, age, year, save: s}
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const {store, coarse, age, year, save} = start, settings: HoodSettings = start.settings, reduced = settings.reduced || start.osReduced, lang: Lang = settings.lang ?? clubLang(club.id)
  const [gpuDown, setGpuDown] = useState(false), quality = pickQuality({gpuDown, saved: settings.quality, asked, coarse, district: true})
  const [raw, setRaw] = useState<AthensRaw | null>(null), [noMap, setNoMap] = useState(false), [said, setWords] = useState(lang === 'en' ? 1 : 0)
  const w = useCallback<W>((k, v) => hoodWord(k, v), [])
  const [k, setK] = useState(0.03), [ready, setReady] = useState(false), [sorry, setSorry] = useState<'lost' | 'err' | 'died' | null>(null), [picking, setPicking] = useState(false), [near, setNear] = useState<string | null>(null), [dogNear, setDogNear] = useState(false), [gift, setGift] = useState(false), [touch, setTouch] = useState(coarse), [stickAt, setStickAt] = useState<{x: number; y: number; dx: number; dy: number} | null>(null), [leaving, setLeaving] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null), stageRef = useRef<Stage | null>(null), runRef = useRef<HoodRun | null>(null), keys = useRef<Record<string, boolean>>({}), stick = useRef({id: -1, ox: 0, oy: 0, x: 0, y: 0}), lookPtr = useRef({id: -1, x: 0, y: 0}), steer = useRef<SteerFrame | null>(null), arrow = useRef<HTMLElement | null>(null), dist = useRef<HTMLElement | null>(null), named = useRef<HTMLElement | null>(null), sound = useRef<LifeSound | null>(null), petRef = useRef<() => void>(() => {}), sprint = useRef(false), strollRef = useRef<Stroll | null>(null), still = useRef(false), clock = useRef(12 * 60 + 40)
  still.current = picking || !!sorry || leaving
  useEffect(() => { let on = true; void loadLang(lang).then(t => { if (on) { setScreenLang(lang, t); setWords(n => n + 1) } }).catch(() => { if (on) setWords(n => n + 1) }); void loadAthens().then(m => { if (on) { if (m) setRaw(m); else setNoMap(true) } }); return () => { on = false } }, [lang])

  // the quarter as it is that year: its stations open or not yet
  const built = useMemo(() => {
    if (!raw && !noMap) return null
    const open = raw ? stopsIn(raw, year).map(s => ({id: s.id, name: s.sign, lines: linesAt(raw, s, year) as number[]})) : undefined
    const q = quarterLevel(club, district, 1, {at: to, open}); q.level.hood!.year = year
    return q
  }, [raw, noMap, club, district, to, year])
  const spec = useMemo(() => hoodSpec(club.id, 1, 'dusk'), [club.id]), dest = built?.mouths.find(m => m.stop.id === to)?.stop ?? built?.mouths[0]?.stop ?? stopById(to) ?? stopById('omonia')!
  const legs = useMemo(() => { const a = stopById(from) ?? stopById(own)!; return raw ? ride(raw, a, dest, year) : [] }, [raw, from, own, dest, year])

  const goHome = useCallback(() => { setLeaving(true); markUp(store, null, start.tab); noteBack(sessionOf(), club.id, 'same'); window.location.replace(`/clubs/${encodeURIComponent(club.id)}/life?launch=1`) }, [club.id, start.tab, store])
  const goTo = useCallback((s: Stop, here: Stop) => {
    const m = built?.mouths.find(q => q.stop.id === s.id), run = runRef.current
    // another station of the same quarter: up the other stairs, on the same page
    if (m && run) { const p = outOf(run.level, m); run.sim.x = p.x; run.sim.z = p.z; run.sim.heading = facing(run.level, p); setPicking(false); return }
    setLeaving(true); markUp(store, null, start.tab)
    const u = new URL(window.location.href); u.searchParams.set('to', s.id); u.searchParams.set('from', here.id); window.location.replace(u.toString())
  }, [built, start.tab, store])

  // the picture: built once, warmed behind the ride, watched like the street's own (a page the phone kills opens lighter)
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas || !built) return
    let alive = true, lost = 0; const {level} = built, box = openBox(store), rung: Rung = quality === 'high' ? 'high' : gpuHurt() ? 'spare' : 'lite', dev = {ua: navigator.userAgent, dpr: devicePixelRatio, viewport: [innerWidth, innerHeight] as [number, number]}
    const tell = (why: string) => { if (owner && !probe) sendBox(boxReport(club.id, `athens ${quarter}: ${why}`, readBox(store), dev)) }
    if (start.on.died && !gpuDown) tell(`page killed on ${start.on.died}`)
    if (start.on.lowered) writeSettings(store, start.settings); if (start.on.spare) noteGpuHurt()
    box.step('open', {build, rung, quarter, year})
    const seen = () => markUp(store, document.hidden ? null : rung, start.tab), left = () => markUp(store, null, start.tab)
    seen(); const beat = window.setInterval(() => { if (!document.hidden) { seen(); const s = stageRef.current?.stats(); box.beat('beat', {quarter, programs: s?.programs, textures: s?.textures, mb: s?.card?.mb, calls: s?.calls, tris: s?.triangles}) } }, BEAT_MS)
    document.addEventListener('visibilitychange', seen); window.addEventListener('pagehide', left)
    const run = startHood(level); run.sim.heading = facing(level, level.start); runRef.current = run
    const view = (): View => { const st = save?.story?.state, flags = st?.flags ?? {}, keeps = st?.keeps ?? []
      return {cam: 'chase', ending: false, endT: 0, outcome: null, intro: 0, brief: false, hood: {matchday: false, groundFull: false, job: 'idle', shirt: keeps.includes('shirt'), wear: closetWear({flags, done: st?.done ?? [], year}, null, clothOf(club.id, club.skin))}} as View }
    // the man and his dog, somewhere on their round when he comes up (the square's bus stop finds them near)
    const stroll = quarter === STROLL.in ? startStroll(to === 'kypseli' ? 0.93 : 0.3 + 0.5 * Math.random()) : null; strollRef.current = stroll
    const seenAs: View = {...view(), ...(stroll ? {stroll} : {})}
    // they stand at the kerb while a car goes by
    const cars = (p: {x: number; z: number}) => level.cars.some(c => c.v > 0 && [0, 0.7, 1.4].some(q => { const k = carAt(c, run.sim.t + q); return Math.hypot(k.x - p.x, k.z - p.z) < c.len / 2 + 1 }))
    const humans = fetched(() => import('@/lib/life/rush-render/human/kit'), {still: () => alive}).then(q => q.preloadHumans(lightStreet(quality), heroBody(age).cast)).catch(() => false)
    void Promise.all([fetched(() => import('@/lib/life/rush-render/stage'), {still: () => alive}), humans, facesReady()]).then(async ([{createStage}, ok]) => {
      if (!alive) return; setK(0.3)
      if (!document.hidden) await new Promise<void>(r => requestAnimationFrame(() => setTimeout(r, 0)))
      if (!alive) return
      let st: Stage
      try { st = createStage({heroAge: age, canvas, level, spec, skin: club.skin, quality, reduced, gateLabel: '', people: ok ? 'human' : 'classic'}) } catch (e) {
        box.step('fail', {why: String((e as Error)?.stack ?? e).slice(0, 1200)}); tell('the picture failed'); if (quality === 'lite') { setSorry('err'); return }
        noteGpuHurt(); setGpuDown(true); return }
      stageRef.current = st; st.resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight); st.setClock(clock.current); setK(0.5); box.step('built')
      await Promise.resolve(st.settle()).catch(() => undefined); if (!alive) return; box.step('settled')
      await st.warm(q => { if (alive) setK(0.6 + 0.4 * q) }, {sim: run.sim, view: seenAs}); if (!alive) return
      box.step('warm'); setK(1); setReady(true)
    }).catch(e => { if (!alive) return; box.step('fail', {why: String((e as Error)?.stack ?? e).slice(0, 1200)}); tell('the picture failed'); setSorry('err') })
    const taken = (e: Event) => { e.preventDefault(); box.step('context lost', {hidden: document.hidden}); if (!document.hidden) { noteGpuHurt(); fell(store, start.tab) } window.clearTimeout(lost); lost = window.setTimeout(() => { if (!document.hidden) setSorry('lost') }, LOST_MS) }, given = () => { window.clearTimeout(lost); setSorry(s => s === 'lost' ? null : s)
      // (the loading card until the street is laid again: rush-render/look/calm.ts may give the card half a minute first)
      const home = shownRef.current ? stageRef.current?.returned() : null; if (home) { setReady(false); void home.then(() => { if (alive) setReady(true) }) } }
    canvas.addEventListener('webglcontextlost', taken); canvas.addEventListener('webglcontextrestored', given)
    const size = () => stageRef.current?.resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight); window.addEventListener('resize', size)

    // the walk: fixed steps, one picture a frame
    const names = (NAMED as unknown as Record<string, [string, string, number, number][]>)[quarter] ?? []
    let raf = 0, last = performance.now(), acc = 0, tick = 0, stepIn = 0, gap = 0
    const pad = (): Input => { const q = keys.current, r = {x: (q.KeyD || q.ArrowRight ? 1 : 0) - (q.KeyA || q.ArrowLeft ? 1 : 0) + stick.current.x, y: (q.KeyS || q.ArrowDown ? 1 : 0) - (q.KeyW || q.ArrowUp ? 1 : 0) + stick.current.y}
      steer.current = steerFrame(lookPtr.current.id !== -1 ? null : steer.current, r, stageRef.current?.steerYaw(run.sim.heading) ?? Math.PI); const g = toWorld(r, steer.current.ref); return {x: g.x, z: g.z, sprint: !!(q.ShiftLeft || q.ShiftRight) || sprint.current, act: false} }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); const real = Math.max(0, Math.min((now - last) / 1000, 0.25)); last = now
      const st = stageRef.current; if (!st || !shownRef.current) return
      if (!still.current) { clock.current = clockAfter(clock.current, real); st.setClock(clock.current); acc += real; let n = 0; while (acc >= STEP && n++ < 12) { stepHood(run, stroll && stroll.pet >= 0 ? {x: 0, z: 0, sprint: false, act: false} : pad(), STEP); acc -= STEP
          if (stroll) { stepStroll(stroll, run.sim, STEP, cars)
            // a stroke: he goes the last step to him by himself, and faces him
            if (stroll.pet >= 0) { const g = besideDog(stroll, run.sim), e = Math.min(1, STEP * 6); if (openGround(level, g.x, g.z)) { run.sim.x += (g.x - run.sim.x) * e; run.sim.z += (g.z - run.sim.z) * e } run.sim.heading = Math.atan2(stroll.dog.x - run.sim.x, stroll.dog.z - run.sim.z) } } } if (n >= 12) acc = 0 }
      // the lens comes round to their side while his hand is on the dog
      if (stroll && stroll.pet >= 0 && lookPtr.current.id === -1) { const to = run.sim.heading + 1.15, d = Math.atan2(Math.sin(to - st.viewYaw()), Math.cos(to - st.viewYaw())); st.look(d * Math.min(1, real * 4), 0) }
      st.render(run.sim, seenAs, real)
      const s = stick.current; if (s.id !== -1) setStickAt({x: s.ox, y: s.oy, dx: Math.max(-1, Math.min(1, s.x)) * STICK.radius, dy: Math.max(-1, Math.min(1, s.y)) * STICK.radius})
      const {sim} = run, snd = sound.current
      if (++tick % 20 === 0) {
        const m = atMouth(built.mouths, sim); setNear(m?.stop.id ?? null); setDogNear(!!stroll && canStroke(stroll, sim))
        const sc = soundScene({clock: clock.current, toGround: Infinity, matchday: false, speed: sim.speed, sprinting: sim.sprinting, covered: still.current, talking: false, town: 'ath'})
        snd?.loop('street', sc.street.name, sc.street.level); gap = sc.stepEvery; snd?.setSurface(sc.floor)
        if (level.hood?.city?.district.sea) { let sea = Infinity; for (const l of level.hood.city.district.sea.water) for (const q of l) sea = Math.min(sea, Math.hypot(q.x - sim.x, q.z - sim.z)); const air = cityAir({club: 'olympiacos', year, clock: clock.current, covered: still.current, toSea: sea}); snd?.city('sea', air.level) }
        // the nearest way down, always in sight: a quarter is never a place to be lost in
        const to = built.mouths.reduce<{m: Mouth; d: number} | null>((b, q) => { const d = Math.hypot(q.x - sim.x, q.z - sim.z); return !b || d < b.d ? {m: q, d} : b }, null)
        if (to && dist.current) dist.current.textContent = w('quarter.near', {stop: w(`city.stop.${to.m.stop.id}`), m: String(Math.round(to.d / 5) * 5)})
        // the square, the park or the landmark he stands by, in its own name (the City of Athens' own list)
        const by = names.reduce<{q: (typeof names)[number]; d: number} | null>((b, q) => { const d = Math.hypot(q[2] - sim.x, q[3] - sim.z); return d < (b?.d ?? 70) ? {q, d} : b }, null)
        if (named.current) named.current.textContent = by ? by.q[lang === 'el' ? 0 : 1] : ''
        if (to && arrow.current) arrow.current.style.transform = `rotate(${-(Math.atan2(to.m.x - sim.x, to.m.z - sim.z) - st.viewYaw())}rad)`
      }
      if (snd && gap > 0 && !still.current) { stepIn -= real; if (stepIn <= 0) { stepIn = gap; snd.play('step') } }
    }
    raf = requestAnimationFrame(frame)
    if (probe) Object.assign(window as object, {__quarter: {run, stroll, mouths: built.mouths, go: (x: number, z: number, h?: number) => { run.sim.x = x; run.sim.z = z; if (h !== undefined) run.sim.heading = h }, clock: (m: number) => { clock.current = m }, turn: (y: number) => stageRef.current?.look(y - (stageRef.current?.viewYaw() ?? 0), 0)}})
    // (the measure of the phone gate, by the names it already asks for)
    if (owner || probe) Object.assign(window as object, {__hoodGl: () => stageRef.current?.stats() ?? null})
    return () => { alive = false; cancelAnimationFrame(raf); window.clearInterval(beat); window.clearTimeout(lost); document.removeEventListener('visibilitychange', seen); window.removeEventListener('pagehide', left); left(); window.removeEventListener('resize', size); canvas.removeEventListener('webglcontextlost', taken); canvas.removeEventListener('webglcontextrestored', given); stageRef.current?.dispose(); stageRef.current = null; setReady(false) }
  }, [built, quality]) // eslint-disable-line react-hooks/exhaustive-deps
  const shownRef = useRef(false); shownRef.current = ready
  useEffect(() => { if (owner || probe) Object.assign(window as object, {__hoodShell: {screen: ready ? 'playing' : 'boot'}}) }, [ready, owner, probe])

  // keys and the first touch (the sound wakes on it, and the thumb stick shows)
  useEffect(() => {
    const down = (e: KeyboardEvent) => { if (KEYS.has(e.code)) { if (!still.current) e.preventDefault(); keys.current[e.code] = true } else if (e.code === 'Escape') setPicking(false); else if (e.code === 'KeyE' && !e.repeat && !still.current) petRef.current()
       wake() }, up = (e: KeyboardEvent) => { keys.current[e.code] = false }, blur = () => { keys.current = {} }
    let asked = false
    const wake = () => { if (!settings.sound || asked) { sound.current?.wake(); return } asked = true; void import('../sound').then(m => { sound.current = new m.LifeSound(); sound.current.wake() }) }, point = (e: PointerEvent) => { if (e.pointerType === 'touch') setTouch(true); wake() }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur); window.addEventListener('pointerdown', point)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); window.removeEventListener('pointerdown', point); sound.current?.close(); sound.current = null }
  }, [settings.sound])

  const hold = (e: React.PointerEvent) => (e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  const stickOn = {onPointerDown: (e: React.PointerEvent) => { stick.current = {id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0}; hold(e); setStickAt({x: e.clientX, y: e.clientY, dx: 0, dy: 0}) }, onPointerMove: (e: React.PointerEvent) => { if (e.pointerId === stick.current.id) Object.assign(stick.current, stickPush(stick.current, e.clientX, e.clientY)) },
    onPointerUp: (e: React.PointerEvent) => { if (e.pointerId === stick.current.id) { stick.current = {id: -1, ox: 0, oy: 0, x: 0, y: 0}; setStickAt(null) } }, onPointerCancel: (e: React.PointerEvent) => { if (e.pointerId === stick.current.id) { stick.current = {id: -1, ox: 0, oy: 0, x: 0, y: 0}; setStickAt(null) } }}
  const lookOff = (e: React.PointerEvent) => { if (e.pointerId === lookPtr.current.id) lookPtr.current.id = -1 }
  const lookOn = {onPointerDown: (e: React.PointerEvent) => { if (lookPtr.current.id === -1) { lookPtr.current = {id: e.pointerId, x: e.clientX, y: e.clientY}; hold(e) } }, onPointerMove: (e: React.PointerEvent) => { const L = lookPtr.current; if (e.pointerId !== L.id) return; const dx = e.clientX - L.x, dy = e.clientY - L.y; L.x = e.clientX; L.y = e.clientY; stageRef.current?.look(-dx * 3.6 / Math.max(320, innerWidth), -dy * 1.4 / Math.max(480, innerHeight)) }, onPointerUp: lookOff, onPointerCancel: lookOff}

  // a hand on the dog. The first time in this life he gives his ball for it, straight into the Box of the life that waits at home
  const pet = () => { const o = strollRef.current, run = runRef.current; if (!o || !run || !canStroke(o, run.sim)) return
    stroke(o); setDogNear(false); sound.current?.play('dog-brush'); if (!giveBall(readSave(store, club.id))) return
    window.setTimeout(() => { const kept = giveBall(readSave(store, club.id)); if (kept && writeSave(store, club.id, kept)) { sound.current?.play('keep'); setGift(true); window.setTimeout(() => setGift(false), 5200) } }, STROLL.stroke * 1000) }
  petRef.current = pet
  const {accent, on: onAccent} = accentFor(club.skin, club.id), hot = hotFor(club.skin, club.id), here = stopById(near) ?? dest
  return (
    <div className={hood.lgRoot + ' ' + css.root} dir={langDir(lang)} lang={lang} data-lang={lang} data-dir={langDir(lang)} data-reduced={reduced} data-life="quarter" data-quarter={quarter} data-ready={ready} data-screen={ready ? 'playing' : 'boot'} style={{'--lg-accent': accent, '--lg-on-accent': onAccent, '--lg-hot': hot.hot, '--lg-on-hot': hot.on, '--lg-club': hot.hot} as React.CSSProperties}>
      <canvas key={quality + (gpuDown ? '-down' : '')} ref={canvasRef} className={hood.lgCanvas} aria-hidden="true" />
      {ready && !picking && <>
        <div className={css.zones} dir="ltr">{touch && <div className={css.walkZone} {...stickOn} data-life="quarter-stick" />}<div className={css.lookZone} {...lookOn} /></div>
        {touch && !stickAt && <div dir="ltr"><div className={hood.lgStickGhost} aria-hidden="true"><i /></div></div>}
        {touch && stickAt && <div dir="ltr"><div className={hood.lgStick} style={{insetBlockStart: stickAt.y, insetInlineStart: stickAt.x}} aria-hidden="true"><i style={{transform: `translate(${stickAt.dx}px, ${stickAt.dy}px)`}} /></div></div>}
        <header className={css.top}>
          <div className={css.place}><b>{w(`city.quarter.${quarter}`)}</b><small><bdi ref={named} /><span>{year}</span></small></div>
          <button type="button" className="min-h-tap" onClick={goHome} data-life="quarter-back"><Icon n="back" /><span>{w('quarter.home')}</span></button>
        </header>
        <footer className={css.foot} dir="ltr">
          {gift ? <p className={css.gift} role="status" dir="auto" data-life="quarter-ball">{w('quarter.dog.ball')}</p> : dogNear ? <button type="button" dir="auto" className={css.go + ' min-h-tap'} onClick={pet} data-life="quarter-dog">{w('quarter.dog')}</button> : near ? <button type="button" dir="auto" className={css.go + ' min-h-tap'} onClick={() => setPicking(true)} data-life="quarter-down">{w(stopById(near)?.bus ? 'quarter.ride' : 'quarter.metro')}</button> : <p className={css.way}><i ref={arrow} aria-hidden="true">↑</i><span ref={dist} dir="auto" /></p>}
          {touch && <button type="button" className={css.run + ' min-h-tap'} aria-label={w('hood.act.sprint')} onPointerDown={() => { sprint.current = true }} onPointerUp={() => { sprint.current = false }} onPointerCancel={() => { sprint.current = false }} onPointerLeave={() => { sprint.current = false }} onContextMenu={e => e.preventDefault()}><Icon n="sprint" /></button>}
        </footer>
      </>}
      {picking && <Choose w={w} raw={raw} year={year} own={own} here={here} onPick={s => goTo(s, here)} onClose={() => setPicking(false)} onHome={goHome} />}
      {(!ready || leaving) && !sorry && <Ride w={w} mute={!said} legs={leaving ? [] : legs} to={dest} k={leaving ? 0 : k} />}
      {sorry && <Sorry w={w} why={sorry} name="" k={1} going={false} onGo={() => window.location.reload()} onLeave={goHome} />}
    </div>
  )
}
/** only in the browser: the save, the settings and the year are read before the first picture */
export const QuarterWalk = dynamic(() => Promise.resolve(Walked), {ssr: false})
