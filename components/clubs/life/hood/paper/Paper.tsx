'use client'
/**
 * LIFE · a transition on paper (lib/life/hood/paper): one camera over one sheet, drawn as a function of the film's own second.
 * React draws the things once; every frame after that is a transform on each of them (no layout, nothing re-rendered), so a
 * phone moves flat pictures and no more. The prints he comes out of and goes into are windows: the live street under this
 * sheet, drawn at the print's own size and angle (`canvas`), so the picture on the paper IS the street.
 */
import {useEffect, useMemo, useRef, type CSSProperties} from 'react'
import {focusOf, heldAt, holeAt, layoutOf, lensAt, thingAt, toGlass, viewOf, washAt, TINTED, type Thing} from '@/lib/life/hood/paper/engine'
import {paperOf, type PaperId} from '@/lib/life/hood/paper/films'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {KeepObject} from '../KeepObject'
import {DRAWINGS} from './drawn'
import s from './paper.module.css'
import k from '../keep.module.css'

type W = (k: string, extra?: Record<string, string>) => string
/** the letters of a typed line that are down by now (a typewriter's pace, never slower than the beat can hold) */
const TYPED = 27
const TILE = 640

export function Paper({id, clock, still = false, from, to, title, year, w, canvas, has}: {
  id: PaperId; /** the film's own second */ clock: () => number; still?: boolean
  /** the year (or the age) of the print he comes from, and of the one he goes into, in outline behind them */ from: string; to: string; /** his age, the year, the town, under the new print */ title: string | null
  /** the year the things on the paper are of (a telephone, a ticket) */ year: number | null; w: W; /** the live street, for the prints */ canvas?: () => HTMLElement | null; /** what this life holds */ has: (what: string) => boolean
}) {
  const film = paperOf(id), root = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), ground = useRef<HTMLDivElement>(null), wash = useRef<HTMLDivElement>(null), shade = useRef<HTMLDivElement>(null)
  const els = useRef<(HTMLElement | null)[]>([]), hasRef = useRef(has); hasRef.current = has
  const things = useMemo(() => film.beats.flatMap((b, i) => b.things.filter(t => (!t.if || hasRef.current(t.if)) && !(t.unless && hasRef.current(t.unless))).map(t => ({t, i}))), [film])
  const clockRef = useRef(clock); clockRef.current = clock
  const canvasRef = useRef(canvas); canvasRef.current = canvas
  const dir = langDir(screenLang())
  useEffect(() => {
    const box = root.current; if (!box) return
    let raf = 0, live = true, wPx = 0, hPx = 0, V = viewOf(390, 720), L = layoutOf(film, V)
    // the street's canvas eases its own transforms (the title's zoom): under this lens it follows to the frame
    const cv = canvasRef.current?.() ?? null; if (cv) cv.style.transition = 'none'
    const typed = new Map<number, number>()
    const place = (el: HTMLElement | null | undefined, x: number, y: number, scale: number, r: number, o: number) => { if (!el) return
      const off = o < 0.01 || x < -wPx * 0.9 || x > wPx * 1.9 || y < -hPx * 0.9 || y > hPx * 1.9
      if (off) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; return }
      if (el.style.visibility !== 'visible') el.style.visibility = 'visible'
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) rotate(${r.toFixed(3)}deg) scale(${scale.toFixed(4)})`; el.style.opacity = o.toFixed(3) }
    const draw = () => {
      const bw = box.clientWidth, bh = box.clientHeight
      if (bw !== wPx || bh !== hPx) { wPx = bw; hPx = bh; V = viewOf(bw, bh); L = layoutOf(film, V); box.style.setProperty('--u', `${V.k}px`); box.style.setProperty('--vw', `${bw}px`); box.style.setProperty('--vh', `${bh}px`) }
      const raw = Math.min(L.len, Math.max(0, clockRef.current())), t = still ? heldAt(film, L, raw) : raw, c = lensAt(L, t), z = c.z
      things.forEach(({t: th, i}, n) => { const sec = t - L.at[i]!, q = thingAt(th, still ? 99 : sec, film.beats[i]!.dur), g = toGlass(c, V, {x: L.spot[i]!.x + q.x, y: L.spot[i]!.y + q.y}), el = els.current[n]
        place(el, g.x, g.y, z * q.s, c.r + q.r, q.o * focusOf(L, i, t)); if (!el || el.style.visibility === 'hidden') return
        if (th.k === 'drawn') el.style.setProperty('--p', q.p.toFixed(4))
        if (th.k === 'say' || th.k === 'pen') { const on = el.querySelector<HTMLElement>('[data-on]'), full = el.dataset.text ?? '', len = still ? full.length : Math.max(0, Math.min(full.length, Math.floor((sec - (th.in ?? 0) - 0.12) * TYPED)))
          if (on && typed.get(n) !== len) { typed.set(n, len); on.textContent = full.slice(0, len); (on.nextSibling as HTMLElement).textContent = full.slice(len) } } })
      // the sheet itself: one soft tile, drawn small and carried by the camera
      if (ground.current) { const m = TILE * V.k, wrap = (n: number) => -(((n * V.k) % m) + m) % m
        ground.current.style.transform = `translate(${(wPx / 2).toFixed(1)}px, ${(hPx / 2).toFixed(1)}px) rotate(${c.r.toFixed(3)}deg) scale(${z.toFixed(4)}) translate(${wrap(c.x).toFixed(1)}px, ${wrap(c.y).toFixed(1)}px)` }
      // the two prints, their years behind them and his age under the new one
      const set = (name: string, p: {x: number; y: number} | null, o: number) => { const el = box.querySelector<HTMLElement>(`[data-print="${name}"]`), yr = box.querySelector<HTMLElement>(`[data-year="${name}"]`)
        if (!p) { place(el, 0, 0, 1, 0, 0); place(yr, 0, 0, 1, 0, 0); return }
        const a = toGlass(c, V, p), b = toGlass(c, V, {x: p.x, y: p.y - V.h / 2 - 190}); place(el, a.x, a.y, z, c.r, 1); place(yr, b.x, b.y, z, c.r, o) }
      set('from', L.open, 1); set('to', L.close, 1)
      const cap = box.querySelector<HTMLElement>('[data-life="hood-film-title"]'); if (cap) { const p = toGlass(c, V, {x: L.close.x, y: L.close.y + V.h / 2 + 118}); place(cap, p.x, p.y, z / L.far, c.r, 1) }
      const h = holeAt(L, V, t, c), sh = sheet.current
      if (sh) { if (!h) { sh.style.clipPath = 'none'; if (cv) cv.style.transform = '' }
        else { const a = (h.r * Math.PI) / 180, co = Math.cos(a) * h.z / 2, si = Math.sin(a) * h.z / 2, pt = (x: number, y: number) => `${(h.x + x * wPx * co - y * hPx * si).toFixed(1)} ${(h.y + x * wPx * si + y * hPx * co).toFixed(1)}`
          sh.style.clipPath = `path(evenodd, "M0 0H${wPx}V${hPx}H0ZM${pt(-1, -1)}L${pt(1, -1)}L${pt(1, 1)}L${pt(-1, 1)}Z")`
          if (cv) { cv.style.transformOrigin = '50% 50%'; cv.style.transform = `translate(${(h.x - wPx / 2).toFixed(2)}px, ${(h.y - hPx / 2).toFixed(2)}px) rotate(${h.r.toFixed(3)}deg) scale(${h.z.toFixed(4)})` } } }
      // the flash is on the glass, over everything; a dark is on the paper, under the typed lines, so a line is read in it
      const ws = washAt(film, L, t, still); for (const el of [wash.current, shade.current]) if (el) { const mine = ws && (ws.kind === 'flash') === (el === wash.current), a = mine ? (still ? (ws.kind === 'flash' ? 0 : Math.min(ws.kind === 'black' ? 1 : 0.4, ws.a)) : ws.a) : 0; if (mine) el.dataset.kind = ws.kind; el.style.opacity = a.toFixed(3) }
    }
    const loop = () => { if (!live) return; draw(); raf = requestAnimationFrame(loop) }
    draw(); raf = requestAnimationFrame(loop)
    return () => { live = false; cancelAnimationFrame(raf); if (cv) { cv.style.transform = ''; cv.style.transformOrigin = ''; void cv.offsetWidth /* it is whole again before it may ease */; cv.style.transition = '' } }
  }, [film, things, still])
  const unit = (n: number) => `calc(${n} * var(--u))`
  return (
    <div ref={root} className={s.paper + ' ' + k.obj} data-life="hood-paper" data-paper={id}>
      <div ref={sheet} className={s.sheet}>
        <div ref={ground} className={s.ground} style={{['--tile' as string]: unit(TILE)}} aria-hidden="true" />
        {(['from', 'to'] as const).map(n => <span key={n} className={s.year} data-year={n} aria-hidden="true">{n === 'from' ? from : to}</span>)}
        {(['from', 'to'] as const).map(n => <span key={n} className={s.print} data-print={n} aria-hidden="true"><i /><i /></span>)}
        {title && <p className={s.title} data-life="hood-film-title" aria-live="polite" dir={dir}>{title}</p>}
        <div ref={shade} className={s.wash} aria-hidden="true" />
        {things.map(({t}, n) => <ThingBox key={n} t={t} n={n} set={el => { els.current[n] = el }} unit={unit} w={w} year={year} dir={dir} />)}
      </div>
      <div ref={wash} className={s.wash} aria-hidden="true" />
      <div className={s.lens} aria-hidden="true" />
      <p className={s.said} aria-live="polite">{things.flatMap(({t}) => (t.k === 'say' || t.k === 'pen' ? [w(t.key)] : [])).join(' ')}</p>
    </div>
  )
}

function ThingBox({t, n, set, unit, w, year, dir}: {t: Thing; n: number; set: (el: HTMLElement | null) => void; unit: (n: number) => string; w: W; year: number | null; dir: string}) {
  const style: CSSProperties = {inlineSize: unit(t.w)}
  if (t.k === 'say' || t.k === 'pen') { const text = w(t.key); return <p ref={set} className={t.k === 'say' ? s.say : s.pen} style={style} data-text={text} dir={dir} aria-hidden="true"><span data-on="" /><span data-off="">{text}</span></p> }
  if (t.k === 'print') return <span ref={set} className={s.photo} style={style} aria-hidden="true"><img src={`/life/paper/${t.src}.webp`} alt="" decoding="async" /></span>
  if (t.k === 'cut') return <span ref={set} className={s.cut} style={style} aria-hidden="true"><img src={`/life/paper/${t.src}.webp`} alt="" decoding="async" />{TINTED.includes(t.src) && <i style={{['--mask' as string]: `url(/life/paper/${t.src}-c.webp)`}} />}</span>
  if (t.k === 'art') return <span ref={set} className={s.thing} style={style} aria-hidden="true"><KeepObject art={t.art} id={`paper-${t.art.look}-${n}`} size="m" year={year} tilt={false} className={s.art} /></span>
  const d = DRAWINGS[t.d]
  return <span ref={set} className={s.thing} style={style} aria-hidden="true"><svg viewBox={`0 0 200 ${d.h}`} className={s.drawn} data-drawn={t.d}>{d.draw({n: t.n ?? 3, v: t.v ?? ''})}</svg></span>
}
