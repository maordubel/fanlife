'use client'
import {useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointer, type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {buzzHit, buzzPick, buzzStart, buzzStep, buzzWon, BUZZ, CAFE_THINGS, eraOf, FACES, isOpen, kmOff, lineStart, peg, pinPoints, roadWon, SPOTS, STOPS, stopOf, tableOf, tallyAfter, tallyOf, typed, typeS, type BuzzCue, type BuzzS, type CafeThing, type Cutting, type LineS, type Road, type RoadBook, type Spot} from '@/lib/life/hood/cafe'
import {hash, type Round} from '@/lib/life/hood/clubRounds'
import type {HoodThings} from '@/lib/life/hood/things'
import type {SlipQuestion} from '@/lib/life/hood/slip'
import {clubShown} from '@/lib/life/hood/i18n/archive'
import {screenLang} from '@/lib/life/hood/lang'
import {sayOf} from '@/lib/life/hood/rumbleTable'
import {hoodWord as w} from '@/lib/life/hood/words'
import {rootOf, RoundDialog, type Journal} from './ClubBreak'
import type {MapView} from './cafeMap'
import {Icon} from './Icons'
import css from './Cafe.module.css'

type Room = Journal & {/** the club's cloth as its crest has it: flags, cards and the counter (the page's own red is orange on a lit wall) */ dye?: string; things?: HoodThings; club: string; age: number; seed: string; at: CafeThing; reduced?: boolean; face: string | null; cue: (n: string) => void; onAlbum: (() => void) | null; tallies: {quiz: string; paper: string; road: string}; back: () => void}
const pct = (s: Spot): CSSProperties => ({insetInlineStart: `${s[0]}%`, top: `${s[1]}%`, width: `${s[2]}%`, height: `${s[3]}%`})
const way = (): 'rtl' | 'ltr' => (screenLang() === 'he' ? 'rtl' : 'ltr')
const vsOf = (vs: string, h?: string): string => (screenLang() === 'he' && h ? h : clubShown(vs))

/**
 * THE CAFÉ, from his chair (lib/life/hood/cafe.ts): one picture made in Blender, moved with the finger, everything in it a
 * game he knows. The page writes only what is alive in it: the screen, the slate, the machine, and one name a thing.
 */
export function CafeRoom({things, club, dye, year = null, age, seed, at, reduced, face, cue, onAlbum, tallies, back, ...journal}: Room) {
  const ref = useRef<HTMLDialogElement>(null), pan = useRef<HTMLDivElement>(null)
  const [deal, again] = useState(0), [on, open] = useState<CafeThing | null>(null), [stop, rest] = useState(stopOf(at)), [taken, sayTaken] = useState(false)
  const table = useMemo(() => tableOf(things, club, year, `cafe-${seed}-${deal}`, age), [things, club, year, seed, deal, age])
  const era = eraOf(year), src = `/life/cafe/${era}`, colour = dye ?? things?.wing?.primary ?? 'var(--life-scene-brand-default)', rival = journal.rival ?? w('hood.who.mate')
  const swipe = useCallback((i: number, smooth: boolean) => { const el = pan.current; if (el) el.scrollTo({left: (STOPS[i]!.at / 100) * el.scrollWidth - el.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto'}) }, [])
  useEffect(() => {
    const d = ref.current!; d.showModal()
    // the first look of a visit goes past the room on its way to his chair: that is how he learns it moves
    const i = stopOf(at), still = reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
    swipe(still ? i : i > 1 ? i - 2 : i + 2, false); const id = still ? 0 : window.setTimeout(() => swipe(i, true), 420)
    const block = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'e') e.stopImmediatePropagation() }
    document.addEventListener('keydown', block, true)
    return () => { window.clearTimeout(id); document.removeEventListener('keydown', block, true); d.close() }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as he sits down
  }, [])
  const moved = () => { const el = pan.current; if (!el) return; const c = ((el.scrollLeft + el.clientWidth / 2) / el.scrollWidth) * 100; rest(STOPS.reduce((b, q, i) => (Math.abs(q.at - c) < Math.abs(STOPS[b]!.at - c) ? i : b), 0)) }
  const touch = (k: CafeThing) => {
    cue('click')
    if (k === 'album') { onAlbum?.(); return }
    if (k === 'rumble' && !table.rumble) { sayTaken(true); return }
    open(k)
  }
  const done = () => { open(null); again(n => n + 1) }
  const won = (key: 'quiz' | 'paper' | 'road', ok: boolean) => { journal.save?.(key, tallyAfter(tallies[key], ok)); if (ok && !journal.paid) journal.save?.('win', key) }
  const side = journal.manager, rec = journal.record, bz = tallyOf(tallies.quiz), round = on && on !== 'road' && on !== 'paper' && on !== 'quiz' && on !== 'album' ? (table[on] as Round | undefined) : undefined
  const line = taken ? w('hood.break.cafe.taken') : rec ? w(sayOf(rec, 'sit')) : ''
  return createPortal(<dialog ref={ref} dir={way()} data-life="cafe-room" className={css.room} aria-label={w('hood.cafe.room')} onCancel={e => { e.preventDefault(); if (on) done(); else back() }} onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} style={{'--club': colour} as CSSProperties}>
    <div className={css.pan} dir="ltr" ref={pan} onScroll={moved}>
      <div className={css.scene} data-era={era}>
        <img src={`${src}.webp`} alt="" draggable={false}/>
        <i className={css.mine} style={{maskImage: `url(${src}-club.webp)`, WebkitMaskImage: `url(${src}-club.webp)`}} aria-hidden/>
        <div className={css.tv} style={pct(FACES.tv[era])} aria-hidden>{table.goal?.kind === 'goal' ? <><b>▶</b><span>{w('hood.break.goal.vs', {team: clubShown(table.goal.clip.vs)})}</span><small>{table.goal.clip.day.slice(0, 4)}</small></> : <b>· · ·</b>}</div>
        <div className={css.slate} style={pct(FACES.slate)} aria-hidden><small>{w('hood.cafe.slate')}</small><p><span>{w('hood.break.title.rumble')}</span><b dir="ltr">{rec?.w ?? 0}:{rec?.l ?? 0}</b></p><p><span>{w('hood.cafe.thing.quiz')}</span><b dir="ltr">{bz.w}:{bz.l}</b></p></div>
        <div className={css.light} style={pct(FACES.light)} aria-hidden>{w('hood.cafe.thing.quiz')}</div>
        <div className={css.crt} style={pct(FACES.quiz)} aria-hidden><b>?</b><small>{w('hood.cafe.quiz.first')}</small></div>
        {CAFE_THINGS.map(k => isOpen(table, k, !!onAlbum) && <button type="button" key={k} data-thing={k} data-near={STOPS[stop]!.things.includes(k)} className={`${css.thing} min-h-tap`} style={pct(SPOTS[k])} onFocus={() => { if (stopOf(k) !== stop) swipe(stopOf(k), !reduced) }} onClick={() => touch(k)}>{k === 'manager' ? <><img src="/legends/brand/logo-256.webp" alt="" draggable={false}/><strong dir={way()}>{w('hood.break.title.manager')}<small>{side?.place ? w('hood.break.manager.line', {season: String(side.season), place: String(side.place), of: String(side.of)}) : w(side ? 'hood.break.manager.squad' : 'hood.break.manager.open', {season: String(side?.season ?? 1)})}</small></strong></> : <span>{w(`hood.cafe.thing.${k}`)}</span>}</button>)}
        {STOPS.map((q, i) => <i key={i} className={css.snap} style={{insetInlineStart: `${q.at}%`}} aria-hidden/>)}
      </div>
    </div>
    <header className={css.top}><button type="button" className={`${css.round} min-h-tap`} aria-label={w('hood.break.close')} onClick={back}><Icon n="close" /></button></header>
    {stop === 2 && line && <p className={css.said} role="status" key={line}>{face && <img src={face} alt=""/>}<span>{line}</span></p>}
    <nav dir="ltr" className={css.dots} aria-label={w('hood.cafe.room')}>{STOPS.map((q, i) => <button type="button" className="min-h-tap" key={i} aria-current={i === stop} aria-label={q.things.map(k => w(`hood.cafe.thing.${k}`)).join(', ')} onClick={() => swipe(i, !reduced)}><i/></button>)}</nav>
    {round && <RoundDialog {...journal} year={year} colour={dye ?? things?.wing?.primary} round={round} shelf={things?.shelf ?? {club}} name={things?.wing?.name ?? club} crest={things?.crest ?? null} reduced={reduced} back={done}/>}
    {on === 'quiz' && <Buzzer qs={table.asks} seed={hash(`${seed}/${deal}`)} rival={rival} face={face} cue={cue} paid={journal.paid} onWon={ok => won('quiz', ok)} back={done}/>}
    {on === 'paper' && <Cuttings list={table.cuttings} cue={cue} onWon={ok => won('paper', ok)} back={done}/>}
    {on === 'road' && table.home && <RoadBoard roads={table.roads} home={table.home} cue={cue} onWon={ok => won('road', ok)} back={done}/>}
  </dialog>, rootOf())
}

/** a game of the room fills the screen like the acts do: a way out, one line above, the play, and the end */
function Sheet({k, onBack, top, children, className = ''}: {k: string; onBack: () => void; top: ReactNode; children: ReactNode; className?: string}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; d.showModal(); return () => d.close() }, [])
  return <dialog ref={ref} dir={way()} data-life={`cafe-${k}`} className={`${css.sheet} ${className}`} aria-label={w(`hood.cafe.thing.${k}`)} onCancel={e => { e.preventDefault(); e.stopPropagation(); onBack() }}>
    <header className={css.bar}><button type="button" className={`${css.round} min-h-tap`} aria-label={w('hood.break.close')} onClick={onBack}><Icon n="close" /></button>{top}</header>
    {children}
  </dialog>
}
function End({k, good, score, line, again, back}: {k: string; good: boolean; score: string; line: string; again: () => void; back: () => void}) {
  return <section className={css.end} role="status" data-good={good}><b dir="ltr">{score}</b><h2>{w(`hood.cafe.${k}.end.${good ? 'won' : 'lost'}`)}</h2><p>{line}</p>
    <div><button type="button" className="min-h-tap" onClick={again}>{w('hood.cafe.again')}</button><button type="button" className={`${css.go} min-h-tap`} onClick={back}>{w('hood.cafe.room.back')}</button></div></section>
}

/* ——— THE BUZZER: the question is typed, two hands over two buttons ——— */
const CUES: Readonly<Record<BuzzCue, string>> = {hit: 'stamp', his: 'click', right: 'clap', wrong: 'crowd-groan', next: 'tick', end: 'whistle'}
function Buzzer({qs, seed, rival, face, cue, paid, onWon, back}: {qs: readonly SlipQuestion[]; seed: number; rival: string; face: string | null; cue: (n: string) => void; paid?: boolean; onWon: (ok: boolean) => void; back: () => void}) {
  const s = useRef<BuzzS>(buzzStart(qs, seed)), [, paint] = useState(0), told = useRef(false)
  const hear = useCallback((c: BuzzCue | null) => { if (c) { cue(CUES[c]); if (c === 'hit') navigator.vibrate?.(18); if (c === 'end' && !told.current) { told.current = true; onWon(buzzWon(s.current)) } } }, [cue, onWon])
  const hearRef = useRef(hear); hearRef.current = hear
  useEffect(() => { let id = 0, was = performance.now(); const f = (now: number) => { const dt = Math.min(0.1, (now - was) / 1000); was = now; if (!document.hidden) { hearRef.current(buzzStep(s.current, dt)); paint(n => n + 1) } id = requestAnimationFrame(f) }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id) }, [])
  const q = s.current, ask = q.qs[q.i]!, hit = () => { hear(buzzHit(q)); paint(n => n + 1) }, pick = (k: number) => { hear(buzzPick(q, k)); paint(n => n + 1) }
  const again = () => { s.current = buzzStart([...qs].sort((a, b) => hash(q.seed + a.id) - hash(q.seed + b.id)), q.seed + 1); told.current = false; paint(n => n + 1) }
  const left = q.phase === 'ask' ? 1 - Math.min(1, q.t / (typeS(ask) + BUZZ.wait)) : q.phase === 'pick' ? 1 - q.t / BUZZ.pick : 1
  const top = <p className={css.score} aria-label={w('hood.break.cafe.tally', {you: String(q.me), them: String(q.him), name: rival})}><span>{w('hood.break.cafe.you')}</span><b dir="ltr">{q.me}<i>:</i>{q.him}</b><span>{rival}</span></p>
  return <Sheet k="quiz" onBack={back} top={top} className={css.machine}>
    <div className={css.screen} data-phase={q.phase}>
      {q.phase === 'end' ? <End k="quiz" good={buzzWon(q)} score={`${q.me}:${q.him}`} line={q.fast ? w('hood.cafe.quiz.fast', {n: String(q.fast)}) : paid ? w('hood.break.cafe.paid') : w('hood.cafe.quiz.run', {n: String(q.best)})} again={again} back={back}/> : <>
        <small>{q.i + 1} / {q.qs.length}{q.phase === 'pick' && q.free ? ` · ${w('hood.cafe.quiz.free')}` : q.phase === 'pick' && q.early ? ' · ×2' : ''}</small>
        <h2 aria-label={ask.prompt}><span aria-hidden>{typed(q)}{q.phase === 'ask' && <i/>}</span></h2>
        {(q.phase === 'pick' || q.phase === 'told') && <ol>{ask.options.map((o, k) => <li key={k}><button type="button" className="min-h-tap" disabled={q.phase === 'told'} data-right={q.phase === 'told' && k === ask.right} data-miss={q.phase === 'told' && q.picked === k && k !== ask.right} onClick={() => pick(k)}>{o}</button></li>)}</ol>}
        {q.phase === 'told' && <p className={css.why} role="status">{ask.explain}</p>}
      </>}
    </div>
    {q.phase !== 'end' && <footer className={css.hands} style={{'--left': left} as CSSProperties}>
      <div className={css.him} data-lit={q.phase === 'his' || (q.phase === 'told' && q.took === 'him')}>{face ? <img src={face} alt=""/> : <i aria-hidden>{rival.slice(0, 1)}</i>}<span role="status">{q.phase === 'his' ? w('hood.cafe.quiz.mine') : rival}</span></div>
      <button type="button" className={`${css.buzz} min-h-tap`} data-lit={q.phase === 'pick' && !q.free} disabled={q.phase !== 'ask'} onPointerDown={e => { e.preventDefault(); hit() }} onClick={hit}><span>{w('hood.cafe.quiz.buzz')}</span></button>
    </footer>}
  </Sheet>
}

/* ——— THE CUTTINGS: the next one is under his thumb; he lifts it into the gap it belongs in ——— */
function CuttingFace({c, open}: {c: Cutting; open: boolean}) {
  return <><span className={css.shot} data-night={!c.shirt}>{c.shirt ? <img src={c.shirt} alt=""/> : <b>{vsOf(c.vs ?? '', c.h).slice(0, 1)}</b>}</span><strong>{c.shirt ? w('hood.cafe.paper.shirt') : w('hood.break.goal.vs', {team: vsOf(c.vs ?? '', c.h)})}</strong><em dir="ltr">{open ? c.year : '?'}</em></>
}
function Cuttings({list, cue, onWon, back}: {list: readonly Cutting[]; cue: (n: string) => void; onWon: (ok: boolean) => void; back: () => void}) {
  const [s, set] = useState<LineS>(() => lineStart(list)), [drag, move] = useState<{x: number; y: number} | null>(null), [gap, aim] = useState<number | null>(null)
  const string = useRef<HTMLOListElement>(null), from = useRef<{x: number; y: number} | null>(null), n = list.length - 1, next = s.left[0]
  const gapAt = (y: number): number | null => { const el = string.current; if (!el) return null; const r = [...el.querySelectorAll<HTMLElement>('[data-hung]')].map(q => q.getBoundingClientRect()); if (!r.length || y > el.getBoundingClientRect().bottom + 20) return null; return r.filter(q => q.top + q.height / 2 < y).length }
  const hang = (at: number) => { const next = peg(s, at), ok = next.last!.ok; set(next); cue(ok ? 'clap' : 'page'); if (ok) navigator.vibrate?.(12); if (!next.left.length) { const good = next.right >= Math.ceil(n * 0.6); window.setTimeout(() => cue(good ? 'objective' : 'crowd-murmur'), 500); onWon(good) } }
  const down = (e: RPointer<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = {x: e.clientX, y: e.clientY}; move({x: 0, y: 0}); cue('page') }
  const go = (e: RPointer<HTMLDivElement>) => { const f = from.current; if (!f) return; move({x: e.clientX - f.x, y: e.clientY - f.y}); const r = e.currentTarget.getBoundingClientRect(), g = f.y - e.clientY > 24 ? gapAt(r.top + r.height / 2) : null; if (g !== gap) { aim(g); if (g !== null) cue('tick') } }
  const up = () => { from.current = null; move(null); if (gap !== null) hang(gap); aim(null) }
  const Gap = ({i}: {i: number}) => <li className={css.gap} data-aim={gap === i}><button type="button" className="min-h-tap" disabled={!next} aria-label={w('hood.cafe.paper.gap', {n: String(i + 1)})} onClick={() => hang(i)}/></li>
  return <Sheet k="paper" onBack={back} top={<p className={css.goal}>{w(next ? 'hood.cafe.paper.goal' : 'hood.cafe.paper.all')}<small>{s.right} / {n}</small></p>} className={css.desk}>
    <ol className={css.string} ref={string} data-drag={!!drag}>{next && <li className={css.when} aria-hidden>{w('hood.cafe.paper.old')}</li>}
      {s.hung.map((c, i) => [<Gap key={'g' + i} i={i}/>, <li key={c.id} data-hung className={css.cut} data-last={s.last?.id === c.id ? (s.last.ok ? 'ok' : 'moved') : undefined} style={{'--turn': `${((hash(c.id) % 5) - 2) * 0.6}deg`} as CSSProperties}><CuttingFace c={c} open/></li>])}
      <Gap i={s.hung.length}/>{next && <li className={css.when} aria-hidden>{w('hood.cafe.paper.new')}</li>}</ol>
    {next ? <div className={css.hold}><div key={next.id} className={`${css.cut} ${css.held}`} data-up={!!drag} style={drag ? {transform: `translate(${drag.x}px,${drag.y - 26}px) rotate(-1.5deg)`} : undefined} onPointerDown={down} onPointerMove={go} onPointerUp={up} onPointerCancel={() => { from.current = null; move(null); aim(null) }}><CuttingFace c={next} open={false}/></div></div>
      : <End k="paper" good={s.right >= Math.ceil(n * 0.6)} score={`${s.right}/${n}`} line={w('hood.cafe.paper.source')} again={() => set(lineStart([...list].sort((a, b) => hash(a.id + s.hung[0]!.id + s.right) - hash(b.id + s.hung[0]!.id + s.right))))} back={back}/>}
  </Sheet>
}

/* ——— THE ROAD BOARD: a map with no names, a pin over his thumb ——— */
function RoadBoard({roads, home, cue, onWon, back}: {roads: readonly Road[]; home: RoadBook['from']; cue: (n: string) => void; onWon: (ok: boolean) => void; back: () => void}) {
  const box = useRef<HTMLDivElement>(null), [map, draw] = useState<MapView | null>(null), [i, next] = useState(0), [pin, put] = useState<{x: number; y: number} | null>(null), [hold, grab] = useState(false), [told, tell] = useState<{km: number; p: number} | null>(null), [got, add] = useState<readonly number[]>([]), sum = got.reduce((a, b) => a + b, 0)
  useEffect(() => { let live = true; const el = box.current!; const fit = () => { const r = el.getBoundingClientRect(); void import('./cafeMap').then(m => { if (live && r.width) draw(m.drawMap(r.width, r.height)) }) }; fit(); const o = new ResizeObserver(fit); o.observe(el); return () => { live = false; o.disconnect() } }, [])
  const r = roads[i], over = i >= roads.length, truth = r && map ? map.at(r.lat, r.lng) : null, base = map ? map.at(home.lat, home.lng) : null
  const spot = (e: RPointer<HTMLDivElement>) => { const b = e.currentTarget.getBoundingClientRect(); return {x: Math.max(4, Math.min(b.width - 4, e.clientX - b.left)), y: Math.max(4, Math.min(b.height - 4, e.clientY - b.top - (e.pointerType === 'mouse' ? 0 : 58)))} }
  const drop = (at: {x: number; y: number}) => { const q = map?.back(at.x, at.y); if (!q || !r || told) return; const km = kmOff(r, q), p = pinPoints(km); tell({km, p}); add(v => [...v, p]); cue(p === 3 ? 'clap' : p ? 'stamp' : 'crowd-groan'); if (p === 3) navigator.vibrate?.(16) }
  const on = () => { if (!told) return; if (i + 1 >= roads.length) { onWon(roadWon(sum, roads.length)); cue(roadWon(sum, roads.length) ? 'objective' : 'crowd-murmur') } next(i + 1); tell(null); put(null) }
  const key = (e: React.KeyboardEvent) => { const d = {ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12]}[e.key]; if (d && !told && map) { e.preventDefault(); const p = pin ?? {x: map.w / 2, y: map.h / 2}; put({x: Math.max(4, Math.min(map.w - 4, p.x + d[0]!)), y: Math.max(4, Math.min(map.h - 4, p.y + d[1]!))}) } else if (e.key === 'Enter' && !told && pin) { e.preventDefault(); drop(pin) } }
  return <Sheet k="road" onBack={back} top={<p className={css.goal}>{r ? <><span dir="ltr">{r.y}</span> · {w('hood.break.goal.vs', {team: vsOf(r.vs, r.h?.[0])})}</> : w('hood.cafe.thing.road')}</p>} className={css.cork}>
    <div className={css.wall}><ol className={css.stubs}>{roads.map((q, k) => <li key={q.id} data-now={k === i} data-p={got[k]}><b>{q.y}</b><span aria-hidden>{'●'.repeat(got[k] ?? 0)}{'○'.repeat(3 - (got[k] ?? 0))}</span></li>)}</ol>
    <div ref={box} dir="ltr" className={css.map} role="application" tabIndex={0} aria-label={w('hood.cafe.road.goal')} onKeyDown={key} onPointerDown={e => { if (told || !map || over) return; e.currentTarget.setPointerCapture(e.pointerId); grab(true); put(spot(e)); cue('tick') }} onPointerMove={e => { if (hold) put(spot(e)) }} onPointerUp={e => { if (!hold) return; grab(false); drop(spot(e)) }} onPointerCancel={() => { grab(false); put(null) }}>
      {map && <svg viewBox={`0 0 ${map.w} ${map.h}`} width={map.w} height={map.h} aria-hidden><path className={css.land} d={map.land}/><path className={css.edge} d={map.borders}/>
        {roads.slice(0, i).map(q => { const p = map.at(q.lat, q.lng); return base && p ? <g key={q.id} opacity=".55"><path className={css.thread} d={arc(base, p)}/><circle cx={p.x} cy={p.y} r="5"/></g> : null })}
        {base && <circle className={css.base} cx={base.x} cy={base.y} r="7"/>}
        {told && truth && base && <g key={i}><path className={css.thread} data-new pathLength={1} d={arc(base, truth)}/>{pin && <path className={css.off} d={`M${pin.x} ${pin.y}L${truth.x} ${truth.y}`}/>}<circle className={css.true} cx={truth.x} cy={truth.y} r="8"/></g>}
        {pin && <g className={css.pin} data-hold={hold} transform={`translate(${pin.x} ${pin.y})`}><path d="M0 0L-3 -20H3Z"/><circle cy="-26" r="11"/></g>}</svg>}
    </div></div>
    {!pin && !over && map && <p className={css.ask}>{w('hood.cafe.road.goal')}</p>}
    {told && r && <button type="button" className={`${css.told} min-h-tap`} data-p={told.p} onClick={on} autoFocus><strong>{screenLang() === 'he' && r.h ? r.h[1] : r.city}</strong><span>{told.p === 3 ? w('hood.cafe.road.there') : w('hood.cafe.road.off', {km: String(Math.round(told.km / 10) * 10)})}</span><b dir="ltr">{'●'.repeat(told.p)}{'○'.repeat(3 - told.p)}</b></button>}
    {over && <End k="road" good={roadWon(sum, roads.length)} score={`${sum}/${roads.length * 3}`} line={w('hood.cafe.road.source')} again={() => { next(0); add([]) }} back={back}/>}
  </Sheet>
}
const arc = (a: {x: number; y: number}, b: {x: number; y: number}): string => { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.16; return `M${a.x} ${a.y}Q${mx} ${my} ${b.x} ${b.y}` }
