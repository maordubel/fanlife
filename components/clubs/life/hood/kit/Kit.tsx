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

/** one section's share over the stand: a press faces it */
export function SectionShare({name, share, low, on, label, onClick}: {name: string; share: number; low: boolean; on: boolean; label: string; onClick: () => void}) {
  return <button type="button" className={c.panel + ' ' + c.share + ' min-h-tap'} aria-pressed={on} aria-label={label} data-low={low} style={vars({'--v': share})} onClick={onClick}><i aria-hidden="true" /><span>{name}</span><b>{Math.round(share * 100)}%</b></button>
}

/** four beats and their timing zones; `at` (0..1) is where in the four we are, `zone` the share of a beat that counts */
export function BeatLine({at, zone, flash}: {at: number; zone: number; flash?: 'hit' | 'miss' | null}) {
  return <span className={c.panel + ' ' + c.beat} data-flash={flash ?? undefined} aria-hidden="true" style={vars({'--p': at, '--zone': zone})}><span className={c.beatIn}>{[0, 1, 2, 3].map(k => <u key={k} style={vars({'--k': k})} />)}<i /></span></span>
}

/** the crowd as one: a ring and its number */
export function UnityRing({share, label, low = false}: {share: number; label: string; low?: boolean}) {
  return <div className={c.panel + ' ' + c.unity} data-low={low} role="img" aria-label={`${label} ${Math.round(share * 100)}%`} style={vars({'--v': share})}><span>{label}</span><span className={c.dial}><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" pathLength={100} /><circle cx="30" cy="30" r="25" pathLength={100} /></svg><b>{Math.round(share * 100)}%</b></span></div>
}

/** a key's cap (a desk; a phone never shows one) */
export function Key({children}: {children: ReactNode}) { return <kbd className={c.key} aria-hidden="true">{children}</kbd> }
