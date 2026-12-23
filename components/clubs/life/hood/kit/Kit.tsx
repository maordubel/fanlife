'use client'
/**
 * LIFE · the play kit — the shared pieces of a mini-game played in the world (docs/rules/life-visual-target.md, section 6).
 * They only draw: the caller owns the rules and writes what moves as custom properties (see kit.module.css), and hands in
 * every word. Used by the street's skill bar (HoodHost), the stand's lead (StandBars) and free to any act.
 */
import type {CSSProperties, ReactNode} from 'react'
import c from './kit.module.css'

export const kitPanel = c.panel
const vars = (v: Record<string, number>) => v as unknown as CSSProperties
const ARC = 'M54 11 A80 80 0 0 1 54 149'

/** the curved power meter by the hand: reads `--aim` (-1..1) and `--zone` (0..1) from any element above it */
export function PowerArc({className}: {className?: string}) {
  return <svg className={c.arc + (className ? ' ' + className : '')} viewBox="0 0 110 160" aria-hidden="true">
    <path d={ARC} className={c.arcEdge} style={{strokeWidth: 23}} /><path d={ARC} className={c.arcBed} />
    <path d={ARC} pathLength={100} className={c.arcHot} /><path d={ARC} pathLength={100} className={c.arcZone} />
    <path d="M59 3 A89 89 0 0 1 59 157" pathLength={100} className={c.arcTicks} />
    <g className={c.needle}><path d="M80 80H106" /><circle cx="94" cy="80" r="7" /></g>
  </svg>
}

/** the aim on the ground, from his feet away from us */
export function AimPath({className}: {className?: string}) {
  const d = 'M34 200 L34 46 L18 46 L50 6 L82 46 L66 46 L66 200'
  return <svg className={c.path + (className ? ' ' + className : '')} viewBox="0 0 100 200" aria-hidden="true"><path d={d + 'Z'} className={c.pathFill} /><path d={d} className={c.pathDots} /></svg>
}

/** a key's cap (a desk; a phone never shows one) */
export function Key({children}: {children: ReactNode}) { return <kbd className={c.key} aria-hidden="true">{children}</kbd> }
