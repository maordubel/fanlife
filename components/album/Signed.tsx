'use client'
import {useId} from 'react'
/**
 * THE ALBUM × LIFE (17.12.2026): a sticker signed for the fan when his hero met the man in LIFE. Drawn here as a
 * biro signature across the face — the man's own name, slanted, with the flourish under it — so the copy is unmistakably
 * his and never another man's (the name is the album's own, nothing invented). The ink sits over the face, never over the code.
 */
const sign = (name: string) => { const p = name.trim().split(/\s+/); return p.length > 1 ? `${p[0]![0]}. ${p.slice(1).join(' ')}` : name }
export function Signed({name, fresh = false}: {name: string; fresh?: boolean}) {
  const id = `sig${useId().replace(/:/g, '')}`
  return <svg className="alb-signed" data-fresh={fresh || undefined} viewBox="0 0 200 120" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <defs><filter id={id}><feTurbulence baseFrequency=".9" numOctaves="1" seed="3"/><feDisplacementMap in="SourceGraphic" scale="1.6"/></filter></defs>
    <g filter={`url(#${id})`}>
      <text x="100" y="66" textAnchor="middle" transform="rotate(-11 100 66) skewX(-14)">{sign(name)}</text>
      <path d="M38 88 C70 80 118 78 150 70 C162 67 168 72 156 78 C140 86 120 90 104 92" />
    </g>
  </svg>
}
