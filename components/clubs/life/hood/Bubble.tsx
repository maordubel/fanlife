'use client'
/** LIFE · the game — one bubble: its shape by the voice, its words in spoken groups, its tail to the mouth (lib/life/hood/speech). The
 *  place comes from outside, as a transform on the two refs; nothing here measures or moves in a frame. */
import {lineDir} from '@/lib/life/hood/lang'
import {memo, useLayoutEffect, useMemo, useRef, useState, type CSSProperties} from 'react'
import {balloon, TAIL} from '@/lib/life/hood/speech/balloon'
import {groupsOf, landsAt, wordsOf, type Prop, type Voice} from '@/lib/life/hood/speech/speech'
import css from './talk.module.css'

const S = {fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round'} as const
/** the thing in the hand: shown beside the words, never described by them */
export function Thing({n}: {n: Prop}) {
  return <svg viewBox="0 0 48 36" aria-hidden="true" focusable="false">{
    n === 'ticket' ? <g {...S}><path d="M4 7h40v7a4 4 0 0 0 0 8v7H4v-7a4 4 0 0 0 0-8z" /><path d="M31 9v18" strokeDasharray="2.5 3.5" /><path d="M11 15h13M11 21h9" /></g>
    : n === 'radio' ? <g {...S}><rect x="5" y="12" width="38" height="20" rx="3" /><path d="M10 12L34 3M10 18h15M10 22.5h15M10 27h15" /><circle cx="34.5" cy="22" r="4.5" /></g>
    : n === 'scarf' ? <g {...S}><path d="M9 5h30v8H9zM12 13v18M17 13v18M22 13v18M12 31h10" /></g>
    : n === 'coin' ? <g {...S}><circle cx="24" cy="18" r="13" /><path d="M24 11v14M20 14h6a2.5 2.5 0 0 1 0 5h-4" /></g>
    : <g {...S}><circle cx="24" cy="18" r="14" /><path d="M24 11l6 4.5-2.3 7h-7.4L18 15.5z" /></g>}</svg>
}

export type Ink = 'hero' | 'side' | 'other'
type P = {id: string; text: string; voice: Voice; ink: Ink; name?: string | null; face?: string | null; prop?: Prop; loud?: number; cut?: boolean; root: (el: HTMLDivElement | null) => void; tail: (el: SVGSVGElement | null) => void}

export const Bubble = memo(function Bubble({id, text, voice, ink, name, face, prop, loud, cut, root, tail}: P) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({w: 0, h: 0})
  const groups = useMemo(() => groupsOf(text), [text]), seed = useMemo(() => [...id].reduce((a, c) => a + c.charCodeAt(0), 7) % 97, [id])
  useLayoutEffect(() => {
    const read = () => { const el = box.current; if (el) setSize(s => (s.w === el.offsetWidth && s.h === el.offsetHeight ? s : {w: el.offsetWidth, h: el.offsetHeight})) }
    read(); let live = true; void document.fonts?.ready.then(() => { if (live) read() })
    return () => { live = false }
  }, [text, name, face])
  const lands = useMemo(() => landsAt(groups), [groups])
  const words = groups.map((g, i) => <span key={i} className={css.group} style={{'--g': i, '--at': lands[i] + 'ms'} as CSSProperties}>{g.map((w, k) => <span key={k}><span className={css.word}>{w.map((p, j) => p.hard ? <b key={j}>{p.t}</b> : <span key={j}>{p.t}</span>)}</span>{' '}</span>)}</span>)
  if (voice === 'chant') return <div ref={root} className={css.chant} data-loud={loud ?? 2} data-beat={id} aria-hidden="true"><p style={{direction: lineDir(text)}}>{words}</p></div>
  const d = size.w ? balloon(voice, size.w, size.h, seed) : '', t = voice === 'aside' || voice === 'thought' ? null : TAIL[voice]
  return (
    <div ref={root} className={css.bubble} data-voice={voice} data-ink={ink} data-cut={cut} data-beat={id} data-docked={!!face} data-short={wordsOf(text) <= 2} aria-hidden="true" style={{'--last': (lands.at(-1) ?? 0) + 95 + 'ms'} as CSSProperties}>
      <div className={css.pop}>
        {face && <span className={css.face}><img src={face} alt="" decoding="async" /></span>}
        <div ref={box} className={css.words}>
        {d && voice !== 'aside' && <svg className={css.shape} width={size.w} height={size.h} focusable="false"><path className={css.fill} d={d} /><path className={css.edge} d={d} /></svg>}
        {/* the tail over the body: its fill opens the body's edge, its own edge is an open line, so one outline runs round both */}
        {voice !== 'aside' && !face && <svg ref={tail} className={css.tail} width="1" height="1" focusable="false">
          {voice === 'thought' ? <g><circle className={css.fill} cx="0" cy="26" r="6.5" /><circle className={css.fill} cx="2" cy="58" r="4.2" /><circle className={css.fill} cx="0" cy="86" r="2.8" /></g> : <><path className={css.fill} d={t! + 'Z'} /><path className={css.edge} d={t!} /></>}
        </svg>}
          {name && <span className={css.name}>{name}</span>}
          <p style={{direction: lineDir(text)}}>{words}</p>
          {prop && <span className={css.prop}><Thing n={prop} /></span>}
        </div>
      </div>
    </div>
  )
})

const noop = () => {}
/** a line somebody lets fall as he passes: one bubble, its tail straight down at him; the host moves `at` with him */
export const Remark = memo(function Remark({id, text, ink, dir, at}: {id: number; text: string; ink: Ink; dir: 'rtl' | 'ltr'; at: (id: number, el: HTMLElement | null) => void}) {
  const box = useRef<HTMLDivElement | null>(null), tail = useRef<SVGSVGElement | null>(null)
  useLayoutEffect(() => { const b = box.current; if (b && tail.current) tail.current.style.transform = `translate(${b.offsetWidth / 2}px, ${b.offsetHeight - 3}px) scale(.8, .13)` })
  return <div ref={el => { box.current = el; at(id, el) }} className={css.remark} dir={dir}>
    <span className="sr-only">{text}</span>
    <Bubble id={`r${id}`} text={text} voice={/!$/.test(text) && wordsOf(text) <= 4 ? 'shout' : 'talk'} ink={ink} root={noop} tail={el => { tail.current = el }} />
  </div>
})
