'use client'
/**
 * LIFE · THE DISPLAY WORKSHOP (owner, 23.12.2026: "a free hand: the cloth, the graphics, the text; what he made goes up in
 * the end"). The cloth is the screen; under it one tray. A tap on a tile puts it on the cloth, a finger moves it, two
 * fingers (or the one round handle) turn and grow it, and it stands straight and in the middle by itself when it is
 * nearly there. It opens on four finished ideas, never on a white page. The model is `lib/life/hood/studio.ts`, the
 * painter `studioDraw.ts`; this file is only the hands.
 *
 * Two layouts: a phone (the cloth over a tray under the thumb) and a desk (the tray a column beside it).
 */
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {add, against, change, CLOTHS, cleanText, copy, handleAt, LIMIT, OBJECTS, PEOPLE, pulled, remove, SHAPES, snap, starters, stroke, TALL, toBack, toFront, under, type Cloth, type Design, type Placed, type StampId, type Thing} from '@/lib/life/hood/studio'
import {boxOf, drawDesign, loadFigures, type Figures, type Paint} from '@/lib/life/hood/studioDraw'
import {HEAD, loadHead} from '@/lib/life/type'
import css from './Studio.module.css'

type W = (k: string, extra?: Record<string, string>) => string
type Tab = 'ideas' | 'cloth' | 'people' | 'things' | 'words' | 'brush'
const TABS: readonly Tab[] = ['ideas', 'cloth', 'people', 'things', 'words', 'brush']
const G: Record<string, string> = {
  ideas: 'M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3ZM9.6 19h4.8M10.5 21.5h3',
  cloth: 'M3 5h18v14l-3-2-3 2-3-2-3 2-3-2-3 2Z', people: 'M12 4.5a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4ZM5 20c0-4.5 3-7 7-7s7 2.5 7 7',
  things: 'M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.8L12 16.4l-5.1 2.9L8 13.5l-4.3-4 5.8-.7Z', words: 'M5 6V4h14v2M12 4v16M9 20h6',
  brush: 'M14.5 4.5l5 5-7.5 7.5-5-5ZM7 12l-1 1c-1.5 1.5-1 4-3 6.5 3 .5 6 0 7.5-1.5l1.5-1',
  undo: 'M9 7 4.5 11.5 9 16M5 11.5h9a5 5 0 0 1 0 10h-3', back: 'M14 5l-7 7 7 7', flip: 'M12 3v18M8 7 3 17h5ZM16 7l5 10h-5Z', front: 'M8 8h12v12H8ZM4 16V4h12', under: 'M4 4h12v12H4ZM20 8v12H8', copy: 'M9 9h11v11H9ZM5 15H4V4h11v1M14.5 12v5M12 14.5h5', bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6', type: 'M4 20l4-1L19 8l-3-3L5 16ZM14 7l3 3', arc: 'M3 17a9 9 0 0 1 18 0',
}
const Glyph = ({n}: {n: string}) => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={G[n]} /></svg>

/** a small picture of anything the tray offers, painted by the one painter */
function Tile({draw, tall = 1, label, on, onClick, id}: {draw: (g: CanvasRenderingContext2D, px: number) => void; tall?: number; label: string; on?: boolean; onClick: () => void; id: string}) {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => { const c = cv.current, g = c?.getContext('2d'); if (!c || !g) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); draw(g, c.width) }, [draw])
  return <button type="button" className={css.tile + ' min-h-tap'} data-on={on} data-life={`studio-${id}`} aria-label={label} aria-pressed={on} onClick={onClick}><canvas ref={cv} width={144} height={Math.round(144 * tall)} /></button>
}

export function Studio({w, pots, club, crest, wall, start, rtl, cue, reduced, onDone, onLeave}: {w: W
  /** the workshop's pots (`potsOf`): the club's own two first */ pots: readonly string[]; /** the club's name, as his language writes it */ club: string
  crest: string | null; /** the piece he sprayed on the wall */ wall: string | null; /** the one he made last time */ start: Design | null; rtl: boolean; cue: (n: string) => void; reduced: boolean
  onDone: (d: Design) => void; onLeave: () => void}) {
  const words = useMemo(() => ({club, home: w('hood.studio.line.home'), dad: w('hood.studio.line.dad'), loud: w('hood.studio.line.loud')}), [club, w])
  const lines = useMemo(() => [club, ...(['home', 'dad', 'loud', 'night', 'street', 'us'] as const).map(k => w(`hood.studio.line.${k}`))], [club, w])
  const ideas = useMemo(() => starters({pots, words}), [pots, words])
  const [d, setD] = useState<Design>(start ?? ideas[0]!), [past, setPast] = useState<Design[]>([]), [sel, setSel] = useState(-1), [tab, setTab] = useState<Tab>('ideas'), [pot, setPot] = useState(1), [size, setSize] = useState(0.03)
  const [typing, setTyping] = useState<{text: string; at: number} | null>(null), [figures, setFigures] = useState<Figures>({}), [img, setImg] = useState<HTMLImageElement | null>(null), [face, setFace] = useState(0), [guide, setGuide] = useState<{mid: boolean; level: boolean} | null>(null)
  const cv = useRef<HTMLCanvasElement>(null), root = useRef<HTMLElement>(null), dr = useRef(d); dr.current = d
  const p = useMemo<Paint>(() => ({pots, figures, font: HEAD, rtl, crest: img, wall}), [pots, figures, rtl, img, wall, face]) // eslint-disable-line react-hooks/exhaustive-deps
  const box = useCallback((t: Placed) => boxOf(t, p), [p])

  useEffect(() => { let gone = false; void loadFigures().then(f => { if (!gone) setFigures(f) }); void loadHead(lines.join(' ')).then(() => { if (!gone) setFace(1) }); return () => { gone = true } }, [lines])
  useEffect(() => { if (!crest) return; let gone = false; const i = new Image(); i.crossOrigin = 'anonymous'; i.src = crest; void i.decode().then(() => { if (!gone && i.naturalWidth) setImg(i) }).catch(() => { /* no crest on this cloth */ }); return () => { gone = true } }, [crest])
  // the cloth, painted once a change (a drag is one change a frame)
  useEffect(() => { const id = requestAnimationFrame(() => { const c = cv.current, g = c?.getContext('2d'); if (c && g) { g.setTransform(1, 0, 0, 1, 0, 0); drawDesign(g, d, p, c.width) } }); return () => cancelAnimationFrame(id) }, [d, p])
  useEffect(() => { root.current?.focus({preventScroll: true}) }, [])

  /** one step he can take back */
  const step = useCallback((next: Design, from: Design = dr.current) => { if (next === from) return; setPast(x => [...x.slice(-29), from]); setD(next) }, [])
  const undo = () => { const last = past[past.length - 1]; if (!last) return; setPast(past.slice(0, -1)); setD(last); setSel(-1); cue('page') }
  const full = d.things.length >= LIMIT.things
  const place = (t: Thing, s = 'sticker') => { if (full) { cue('bounce'); return } const next = add(d, t); step(next); setSel(t.k === 'line' ? -1 : next.things.length - 1); cue(s) }
  /** a new thing lands where there is room for it: the middle, and a step aside for each one already there */
  const spot = () => { const n = d.things.filter(t => t.k !== 'line').length % 5; return {x: 0.5 + [0, -0.18, 0.18, -0.1, 0.1][n]!, y: TALL * (0.5 + [0, 0.08, -0.08, -0.16, 0.16][n]!)} }
  const ink = () => { const c = pot < pots.length ? pot : 0; return c === d.a && d.cloth === 'plain' ? against(pots, d.a) : c }
  const stamp = (id: StampId) => place({k: 'stamp', id, ...spot(), s: id === 'crowd' ? 0.8 : id === 'bar' ? 0.7 : id === 'wall' ? 0.5 : 0.36, r: 0, c: ink()})
  const say = (text: string) => { const t = cleanText(text).trim(); if (t) { void loadHead(t).then(() => setFace(f => f + 1)); place({k: 'word', text: t, x: 0.5, y: d.things.some(x => x.k === 'word' && x.y > TALL * 0.7) ? TALL * 0.16 : TALL * 0.88, s: Math.min(0.9, 0.5 + t.length / 26), r: 0, c: against(pots, d.a)}, 'page') } }

  /* ─── the hands ─── */
  type Grab = {k: 'move' | 'pull' | 'pinch' | 'draw' | 'none'; from: Design; at: {x: number; y: number}; t?: Placed; second?: {x: number; y: number}; pts?: number[]; moved: boolean; time: number}
  const fingers = useRef(new Map<number, {x: number; y: number}>()), grab = useRef<Grab | null>(null), tapped = useRef({i: -1, at: 0}), snapped = useRef('')
  const point = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width, y: ((e.clientY - r.top) / r.width)} }
  const down = (e: React.PointerEvent) => {
    e.preventDefault(); const q = point(e); (e.currentTarget as Element).setPointerCapture?.(e.pointerId); fingers.current.set(e.pointerId, q)
    if (tab === 'brush' && fingers.current.size === 1) { grab.current = {k: 'draw', from: d, at: q, pts: [q.x, q.y], moved: false, time: e.timeStamp}; setD(add(d, {k: 'line', pts: [q.x, q.y], w: size, c: pot})); setSel(-1); cue('roll'); return }
    const cur = d.things[sel]
    if (fingers.current.size === 2 && cur && cur.k !== 'line') { const [a, b] = [...fingers.current.values()]; grab.current = {k: 'pinch', from: grab.current?.from ?? d, at: a!, second: b!, t: cur, moved: true, time: e.timeStamp}; return }
    const i = under(d, q, box)
    if (i < 0) { setSel(-1); grab.current = {k: 'none', from: d, at: q, moved: false, time: e.timeStamp}; return }
    const t = d.things[i]!; if (i !== sel) cue('click'); setSel(i)
    if (t.k === 'word' && tapped.current.i === i && e.timeStamp - tapped.current.at < 380) { setTyping({text: t.text, at: i}); grab.current = null; return }
    tapped.current = {i, at: e.timeStamp}
    grab.current = t.k === 'line' ? {k: 'none', from: d, at: q, moved: false, time: e.timeStamp} : {k: 'move', from: d, at: q, t, moved: false, time: e.timeStamp}
  }
  const pull = (e: React.PointerEvent) => { const t = d.things[sel]; if (!t || t.k === 'line') return; e.preventDefault(); e.stopPropagation(); (e.currentTarget as Element).setPointerCapture?.(e.pointerId); grab.current = {k: 'pull', from: d, at: point(e), t, moved: false, time: e.timeStamp} }
  const lay = (t: Placed) => { const s = snap(t), key = `${s.mid}${s.level}`; if (key !== snapped.current && (s.mid || s.level)) { try { navigator.vibrate?.(8) } catch { /* no buzz here */ } } snapped.current = key; setGuide(s.mid || s.level ? {mid: s.mid, level: s.level} : null); setD(x => ({...x, things: x.things.map((o, k) => (k === sel ? s.t : o))})) }
  const move = (e: React.PointerEvent) => {
    const g = grab.current; if (!g) return; const q = point(e); if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, q)
    if (!g.moved && Math.hypot(q.x - g.at.x, q.y - g.at.y) < 0.012) return; g.moved = true
    if (g.k === 'draw') { g.pts!.push(q.x, q.y); const pts = [...g.pts!]; setD(x => ({...x, things: [...x.things.slice(0, -1), {k: 'line', pts, w: size, c: pot}]})) }
    else if (g.k === 'move') lay({...g.t!, x: g.t!.x + q.x - g.at.x, y: g.t!.y + q.y - g.at.y})
    else if (g.k === 'pull') lay(pulled(g.t!, g.at, q))
    else if (g.k === 'pinch') { const [a, b] = [...fingers.current.values()]; if (!a || !b) return; const v = {x: g.second!.x - g.at.x, y: g.second!.y - g.at.y}, z = {x: b.x - a.x, y: b.y - a.y}, l = Math.hypot(v.x, v.y) || 0.01
      lay({...g.t!, x: g.t!.x + (a.x + b.x - g.at.x - g.second!.x) / 2, y: g.t!.y + (a.y + b.y - g.at.y - g.second!.y) / 2, s: g.t!.s * (Math.hypot(z.x, z.y) / l), r: g.t!.r + Math.atan2(z.y, z.x) - Math.atan2(v.y, v.x)}) }
  }
  const up = (e: React.PointerEvent) => {
    fingers.current.delete(e.pointerId); const g = grab.current; if (!g) return
    if (g.k === 'draw') { const pts = stroke(g.pts!), next: Design = full ? g.from : {...g.from, things: [...g.from.things, {k: 'line', pts, w: size, c: pot}]}; setPast(x => [...x.slice(-29), g.from]); setD(next) }
    else if (g.moved && g.k !== 'none') { setPast(x => [...x.slice(-29), g.from]); cue('page') }
    grab.current = null; setGuide(null)
  }
  const at = d.things[sel], held = at && at.k !== 'line' ? at : null
  const by = (x: Parameters<typeof change>[2], s = 'click') => { step(change(d, sel, x)); cue(s) }
  const key = (e: React.KeyboardEvent) => {
    if (typing) return
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); return }
    if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
    if (e.key === '[' || e.key === ']') { const n = d.things.length; if (n) setSel((sel + (e.key === ']' ? 1 : n - 1) + (sel < 0 && e.key === '[' ? 1 : 0)) % n); return }
    if (!held) return
    const m: Record<string, () => void> = {ArrowLeft: () => by({x: held.x - 0.02}, 'tick'), ArrowRight: () => by({x: held.x + 0.02}, 'tick'), ArrowUp: () => by({y: held.y - 0.02}, 'tick'), ArrowDown: () => by({y: held.y + 0.02}, 'tick'), '+': () => by({s: held.s * 1.08}, 'tick'), '=': () => by({s: held.s * 1.08}, 'tick'), '-': () => by({s: held.s / 1.08}, 'tick'), '.': () => by({r: held.r + 0.1}, 'tick'), ',': () => by({r: held.r - 0.1}, 'tick'), Delete: () => { step(remove(d, sel)); setSel(-1) }, Backspace: () => { step(remove(d, sel)); setSel(-1) }}
    const f = m[e.key]; if (f) { e.preventDefault(); f() }
  }

  /* ─── the tray's pictures ─── */
  const mini = useCallback((x: Design) => (g: CanvasRenderingContext2D, px: number) => drawDesign(g, x, p, px), [p])
  const one = useCallback((id: StampId, c: number) => (g: CanvasRenderingContext2D, px: number) => { const b = boxOf({k: 'stamp', id, x: 0, y: 0, s: 1, r: 0, c}, p), s = 0.86 / Math.max(b.w, b.h); g.save(); g.beginPath(); g.translate(0, -(TALL - 1) * 0.5 * px); drawThing(g, {k: 'stamp', id, x: 0.5, y: TALL / 2, s, r: 0, c}, p, px); g.restore() }, [p])
  const potOf = held ? held.c : pot, choose = (i: number) => { setPot(i); if (at) by({c: i}) }
  const hb = held ? box(held) : null, hc = held ? handleAt(held, box) : null, pct = (v: number) => `${v * 100}%`, tl = (v: number) => `${(v / TALL) * 100}%`
  const label = (id: string) => w(`hood.studio.thing.${id}`)

  return (
    <section ref={root} className={`${css.room} z-[82]`} data-life="hood-studio" data-reduced={reduced} role="dialog" aria-modal="true" aria-label={w('hood.studio.title')} tabIndex={-1} onKeyDown={key}>
      <header className={css.top}>
        <button type="button" className={css.icon} data-life="studio-leave" aria-label={w('hood.studio.leave')} onClick={onLeave}><Glyph n="back" /></button>
        <h2 className={css.title}>{w('hood.studio.title')}</h2>
        <button type="button" className={css.icon} data-life="studio-undo" aria-label={w('hood.studio.undo')} disabled={!past.length} onClick={undo}><Glyph n="undo" /></button>
        <button type="button" className={css.go + ' min-h-tap'} data-life="studio-done" onClick={() => { cue('stamp-pass'); onDone(d) }}>{w('hood.studio.done')}</button>
      </header>
      <div className={css.floor}>
        <div className={css.cloth} data-brush={tab === 'brush'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <canvas ref={cv} width={780} height={Math.round(780 * TALL)} role="img" aria-label={w('hood.studio.canvas')} />
          {guide?.mid && <i className={css.mid} />}
          {held && hb && tab !== 'brush' && <span className={css.frame} style={{left: pct(held.x), top: tl(held.y), width: pct(hb.w), height: tl(hb.h), transform: `translate(-50%, -50%) rotate(${held.r}rad)`}} data-level={guide?.level} />}
          {held && hc && tab !== 'brush' && <span className={css.handle} role="presentation" style={{left: pct(Math.min(1.02, Math.max(-0.02, hc.x))), top: tl(Math.min(TALL + 0.02, Math.max(-0.02, hc.y)))}} onPointerDown={pull}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16 16 8M11 7h6v6M13 17H7v-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
        </div>
      </div>
      <div className={css.tray}>
        {/* the pots: for the thing in his hand, or for the next one */}
        <div className={css.bar}>
          <div className={css.pots} role="radiogroup" aria-label={w('hood.studio.colour')}>{pots.map((c, i) => <button key={c} type="button" role="radio" aria-checked={potOf === i} aria-label={w('hood.studio.pot', {n: String(i + 1)})} data-life={`studio-pot-${i}`} className={css.pot} style={{'--pot': c} as React.CSSProperties} onClick={() => choose(i)} />)}</div>
          {at && tab !== 'brush' && <div className={css.tools}>
            {held?.k === 'word' && <button type="button" className={css.tool} aria-label={w('hood.studio.edit')} onClick={() => setTyping({text: held.text, at: sel})}><Glyph n="type" /></button>}
            {held?.k === 'word' && <button type="button" className={css.tool} aria-label={w('hood.studio.arc')} aria-pressed={!!held.curve} onClick={() => by({curve: !held.curve})}><Glyph n="arc" /></button>}
            {held?.k === 'stamp' && <button type="button" className={css.tool} aria-label={w('hood.studio.flip')} onClick={() => by({flip: !held.flip})}><Glyph n="flip" /></button>}
            <button type="button" className={css.tool} aria-label={w('hood.studio.front')} onClick={() => { step(toFront(d, sel)); setSel(d.things.length - 1); cue('page') }}><Glyph n="front" /></button>
            <button type="button" className={css.tool} aria-label={w('hood.studio.back')} onClick={() => { step(toBack(d, sel)); setSel(0); cue('page') }}><Glyph n="under" /></button>
            {held && <button type="button" className={css.tool} aria-label={w('hood.studio.copy')} disabled={full} onClick={() => { step(copy(d, sel)); setSel(d.things.length); cue('sticker') }}><Glyph n="copy" /></button>}
            <button type="button" className={css.tool} data-life="studio-bin" aria-label={w('hood.studio.remove')} onClick={() => { step(remove(d, sel)); setSel(-1); cue('page') }}><Glyph n="bin" /></button>
          </div>}
        </div>
        <div className={css.shelf} key={tab} data-tab={tab}>
          {tab === 'ideas' && [...(start ? [start] : []), ...ideas].map((x, i) => <Tile key={i} id={`idea-${i}`} tall={TALL} label={w('hood.studio.idea', {n: String(i + 1)})} draw={mini(x)} onClick={() => { step(x); setSel(-1); cue('page') }} />)}
          {tab === 'cloth' && CLOTHS.map((c: Cloth) => <Tile key={c} id={`cloth-${c}`} tall={TALL} on={d.cloth === c} label={w(`hood.studio.cloth.${c}`)} draw={mini({...d, cloth: c, things: []})} onClick={() => { cue('page'); if (d.cloth === c) step({...d, a: d.b, b: d.a}); else step({...d, cloth: c}) }} />)}
          {tab === 'people' && PEOPLE.map(id => <Tile key={id} id={id} label={label(id)} draw={one(id, potOf)} onClick={() => stamp(id)} />)}
          {tab === 'things' && <>{img && <Tile id="crest" label={label('crest')} draw={one('crest', 0)} onClick={() => stamp('crest')} />}{wall && <Tile id="wall" label={label('wall')} draw={one('wall', potOf)} onClick={() => stamp('wall')} />}{[...OBJECTS, ...SHAPES].map(id => <Tile key={id} id={id} label={label(id)} draw={one(id, potOf)} onClick={() => stamp(id)} />)}</>}
          {tab === 'words' && <><button type="button" className={css.write + ' min-h-tap'} data-life="studio-write" onClick={() => setTyping({text: '', at: -1})}>{w('hood.studio.write')}</button>{lines.map((l, i) => <button key={i} type="button" className={css.line + ' min-h-tap'} onClick={() => say(l)}>{l}</button>)}</>}
          {tab === 'brush' && [0.012, 0.03, 0.06, 0.11].map(s => <button key={s} type="button" className={css.nib + ' min-h-tap'} aria-pressed={size === s} aria-label={w('hood.studio.nib', {n: String(Math.round(s * 100))})} onClick={() => { setSize(s); cue('click') }}><i style={{inlineSize: 6 + s * 300, blockSize: 6 + s * 300, background: pots[pot]}} /></button>)}
        </div>
        <nav className={css.tabs} aria-label={w('hood.studio.title')}>{TABS.map(t => <button key={t} type="button" className={css.tab} data-life={`studio-tab-${t}`} aria-current={tab === t} onClick={() => { setTab(t); if (t === 'brush') setSel(-1); cue('click') }}><Glyph n={t} /><span>{w(`hood.studio.tab.${t}`)}</span></button>)}</nav>
      </div>
      {typing && <form className={css.type} onSubmit={e => { e.preventDefault(); const t = cleanText(typing.text).trim(); if (typing.at < 0) say(t); else if (t) { void loadHead(t).then(() => setFace(f => f + 1)); setSel(typing.at); step(change(d, typing.at, {text: t})) } setTyping(null) }}>
        <input autoFocus value={typing.text} maxLength={LIMIT.text} dir="auto" enterKeyHint="done" aria-label={w('hood.studio.write')} data-life="studio-input" onChange={e => setTyping({...typing, text: cleanText(e.target.value)})} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setTyping(null) } }} />
        <button type="submit" className={css.go + ' min-h-tap'} data-life="studio-write-ok">{w('hood.studio.put')}</button>
      </form>}
    </section>
  )
}

/** one thing alone, on nothing (a tile) */
function drawThing(g: CanvasRenderingContext2D, t: Placed, p: Paint, px: number) { drawDesign(g, {cloth: 'plain', a: 0, b: 0, things: [t]}, p, px, {bare: true}) }
