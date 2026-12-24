/**
 * LIFE · the hood — what the drawn things are made of (keepArt.ts says which thing, paper.tsx and things.tsx draw it): paper with
 * a grain, print that is strokes and never words, a hand's pencil, a torn edge. The picture's own units: 160 × 120 for every thing.
 */
import type {ReactNode} from 'react'
import {tearOf, type Art, type Era} from '@/lib/life/hood/keepArt'

/** `small`: under a thumb's width the fine print goes and the shape stays. `row`: the archive's own line, only when the caller has it */
export type Ctx = {art: Art; id: string; /** a prefix for this picture's own gradients */ u: string; small: boolean; /** laid on the table: the only size whose paper gets its grain (a shelf of forty filters is a slow phone) */ fine: boolean; era: Era; row: {date?: string | null; result?: string | null} | null}
export type Draw = (c: Ctx) => ReactNode

/** the materials: the page's own colours (keep.module.css), so a club's livery is the screen's */
export const K = {paper: 'var(--k-paper)', paper2: 'var(--k-paper2)', old: 'var(--k-old)', fibre: 'var(--k-fibre)', white: 'var(--k-white)', ink: 'var(--k-ink)', soft: 'var(--k-soft)', faint: 'var(--k-faint)', club: 'var(--k-club)', clubD: 'var(--k-club-d)', two: 'var(--k-two)', twoD: 'var(--k-two-d)',
  pencil: 'var(--k-pencil)', pen: 'var(--k-pen)', red: 'var(--k-red)', metal: 'var(--k-metal)', metalD: 'var(--k-metal-d)', metalL: 'var(--k-metal-l)', wood: 'var(--k-wood)', woodD: 'var(--k-wood-d)', dark: 'var(--k-dark)', dark2: 'var(--k-dark2)', other: 'var(--k-other)', otherD: 'var(--k-other-d)',
  green: 'var(--k-green)', orange: 'var(--k-orange)', skin: 'var(--k-skin)', glass: 'var(--k-glass)', shade: 'var(--k-shade)', light: 'var(--k-light)'} as const

const r1 = (v: number) => Math.round(v * 10) / 10

/** lines of print: strokes of ink, each its own length (0..1 of the measure) */
export function Print({x, y, w, rows, gap = 6, h = 1.8, c = K.soft}: {x: number; y: number; w: number; rows: readonly number[]; gap?: number; h?: number; c?: string}) {
  return <path d={rows.map((k, i) => `M${x} ${r1(y + i * gap)}h${r1(w * k)}`).join('')} stroke={c} strokeWidth={h} fill="none" />
}
/** a line written by hand: joined-up strokes in words, some tall, some low, never a letter anyone could read */
export function Hand({x, y, w, id, c = K.pen, sw = 1.5, a = 3.4}: {x: number; y: number; w: number; id: string; c?: string; sw?: number; a?: number}) {
  const d = Math.max(a * .82, 2.6), n = Math.max(3, Math.round(w / d)), j = tearOf(id + x + y, n * 2, 1)
  let p = `M${r1(x)} ${r1(y)}`, run = 0
  for (let i = 0; i < n; i++) {
    // a word is three to six strokes long, then the pen lifts
    if (run > 2 && (run > 5 || j[n + i]! > .25) && i < n - 2) { p += `m${r1(d * .95)} 0`; run = 0; continue }
    const q = j[i]!, up = q > .62 ? a * 1.25 : q < -.7 ? -a * .55 : a * (.42 + .16 * Math.abs(q))
    p += up < 0 ? `c${r1(d * .1)} ${r1(-a * .5)} ${r1(d * .5)} ${r1(-a * .5)} ${r1(d * .5)} 0s${r1(-d * .4)} ${r1(-up * 1.6)} ${r1(d * .5)} 0` : `c${r1(d * .5)} ${r1(-up * .3)} ${r1(d * .8)} ${r1(-up)} ${r1(d * .55)} ${r1(-up)}s${r1(-d * .1)} ${r1(up)} ${r1(d * .45)} ${r1(up)}`
    run++
  }
  return <path d={p} stroke={c} strokeWidth={r1(sw * .85)} fill="none" strokeLinecap="round" strokeLinejoin="round" />
}
/** the points down a torn side, from (x, y0) to (x, y1), as path commands from the top */
export function tear(id: string, x: number, y0: number, y1: number, amp = 4, n = 13): string {
  const j = tearOf(id, n, amp)
  return j.map((q, i) => `L${r1(x + (i === 0 || i === n - 1 ? q * .4 : q))} ${r1(y0 + (y1 - y0) * i / (n - 1))}`).join('')
}
/** the same tear read from the bottom up (the other half of it) */
export function tearUp(id: string, x: number, y0: number, y1: number, amp = 4, n = 13): string {
  const j = tearOf(id, n, amp)
  return j.map((q, i) => [q, i] as const).reverse().map(([q, i]) => `L${r1(x + (i === 0 || i === n - 1 ? q * .4 : q))} ${r1(y0 + (y1 - y0) * i / (n - 1))}`).join('')
}
/** paper's own light: a sheet is never one flat colour. Used as `fill={url('p')}` */
export function Defs({c}: {c: Ctx}) {
  const {u} = c
  return (
    <defs>
      <linearGradient id={u + 'p'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{stopColor: K.white}} /><stop offset=".45" style={{stopColor: K.paper}} /><stop offset="1" style={{stopColor: K.paper2}} /></linearGradient>
      <linearGradient id={u + 'o'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{stopColor: K.paper}} /><stop offset="1" style={{stopColor: K.old}} /></linearGradient>
      <linearGradient id={u + 'c'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{stopColor: K.club}} /><stop offset="1" style={{stopColor: K.clubD}} /></linearGradient>
      <linearGradient id={u + 't'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{stopColor: K.two}} /><stop offset="1" style={{stopColor: K.twoD}} /></linearGradient>
      <linearGradient id={u + 'm'} x1="0" y1="0" x2=".35" y2="1"><stop offset="0" style={{stopColor: K.metalL}} /><stop offset=".45" style={{stopColor: K.metal}} /><stop offset="1" style={{stopColor: K.metalD}} /></linearGradient>
      <linearGradient id={u + 'd'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{stopColor: K.dark2}} /><stop offset="1" style={{stopColor: K.dark}} /></linearGradient>
      <linearGradient id={u + 'w'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{stopColor: K.wood}} /><stop offset="1" style={{stopColor: K.woodD}} /></linearGradient>
      {/* the grain is worked out once, and only where the thing is big enough to see it */}
      {c.fine && <filter id={u + 'g'} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" result="n" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 .1  0 0 0 0 .08  0 0 0 0 .06  0 0 0 .55 -.2" result="k" /><feComposite in="k" in2="SourceAlpha" operator="in" result="s" /><feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="s" /></feMerge></filter>}
    </defs>
  )
}
export const url = (c: Ctx, k: string) => `url(#${c.u}${k})`
/** a thing with the paper's grain on it */
export const Grain = ({c, children}: {c: Ctx; children: ReactNode}) => <g filter={c.fine ? url(c, 'g') : undefined}>{children}</g>

/** a fold across a sheet: the far side in shadow, a light on the edge */
export const Fold = ({x, y0, y1, w}: {x: number; y0: number; y1: number; w: number}) => <><path d={`M${x} ${y0}h${w}V${y1}h${-w}z`} fill={K.shade} opacity=".5" /><path d={`M${x} ${y0}V${y1}`} stroke={K.shade} strokeWidth="1.6" /><path d={`M${x - 1.2} ${y0}V${y1}`} stroke={K.light} strokeWidth="1" /></>
/** creases of a sheet that has been in a fist or a back pocket */
export const Creases = ({x, y, w, h, id}: {x: number; y: number; w: number; h: number; id: string}) => { const j = tearOf(id + 'cr', 6, 1)
  return <g fill="none" strokeWidth="1.1"><path d={`M${r1(x + w * (.3 + j[0]! * .12))} ${y}L${r1(x + w * .44)} ${r1(y + h * .52)}L${r1(x + w * (.36 + j[1]! * .1))} ${y + h}M${x} ${r1(y + h * (.62 + j[2]! * .1))}L${r1(x + w * .44)} ${r1(y + h * .52)}L${x + w} ${r1(y + h * (.36 + j[3]! * .1))}`} stroke={K.shade} /><path d={`M${r1(x + w * .44)} ${r1(y + h * .52 + 1.2)}L${x + w} ${r1(y + h * (.36 + j[3]! * .1) + 1.2)}`} stroke={K.light} /></g> }

/** what a hand put on a printed thing */
export function Mark({c, x, y, w}: {c: Ctx; x: number; y: number; w: number}) {
  const m = c.art.mark
  if (!m) return null
  if (m === 'circled') return <path d={`M${x + w * .5} ${y - 9}c${w * .5} -4 ${w * .62} 15 ${w * .1} 16s${-w * .72} -11 ${-w * .2} -16.5s${w * .3} -1 ${w * .4} 1`} stroke={K.red} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  if (m === 'tally') return <path d={[0, 1, 2].map(i => `M${x + i * 24} ${y}v13m5 -13v13m5 -13v13m5 -13v13m-19 -2l23 -9`).join('')} stroke={K.pencil} strokeWidth="1.8" fill="none" strokeLinecap="round" />
  if (m === 'stamp') return <g transform={`rotate(-11 ${x + w / 2} ${y})`} fill="none" stroke={K.club} opacity=".85"><circle cx={x + w / 2} cy={y} r="13" strokeWidth="2.4" /><circle cx={x + w / 2} cy={y} r="9.5" strokeWidth="1" /><path d={`M${x + w / 2 - 6} ${y}l4 4.5l8 -9`} strokeWidth="2.6" /></g>
  if (m === 'signed-twice') return <><Hand x={x} y={y} w={w * .5} id={c.id} sw={2} a={6} /><Hand x={x + w * .46} y={y + 9} w={w * .5} id={c.id + '2'} sw={1.6} a={5} c={K.red} /></>
  if (m === 'signed') return <><Hand x={x} y={y} w={w * .8} id={c.id} sw={2.2} a={8} /><path d={`M${x} ${y + 5}q${w * .45} -5 ${w * .86} 0`} stroke={K.pen} strokeWidth="1.4" fill="none" /></>
  return <Hand x={x} y={y} w={w * (m === 'names' ? .9 : .7)} id={c.id} c={m === 'names' ? K.pen : K.pencil} sw={1.8} a={5} />
}
/** a sheet with square corners, a hair of an edge and a lifted corner */
export const Sheet = ({c, x, y, w, h, old = false, r = 1.5}: {c: Ctx; x: number; y: number; w: number; h: number; old?: boolean; r?: number}) => <><rect x={x} y={y} width={w} height={h} rx={r} fill={url(c, old ? 'o' : 'p')} /><rect x={x + .4} y={y + .4} width={w - .8} height={h - .8} rx={r} fill="none" stroke={K.faint} strokeWidth=".8" /></>
/** several of the same thing, fanned */
export const Fan = ({n, dx, dy, rot, children}: {n: number; dx: number; dy: number; rot: number; children: (i: number) => ReactNode}) => <>{Array.from({length: n}, (_, i) => <g key={i} transform={`translate(${r1((i - (n - 1) / 2) * dx)} ${r1((i - (n - 1) / 2) * dy)}) rotate(${r1((i - (n - 1) / 2) * rot)} 80 60)`}>{children(i)}</g>)}</>
