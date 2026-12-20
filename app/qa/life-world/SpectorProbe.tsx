'use client'
/**
 * LIFE · Spector.js on the owner's QA stand only (`/qa/life-world?spector=1`), never in the game or the public bundle.
 * The script comes from a pinned CDN file checked by its SRI hash, and only when the flag is on: the page renders the
 * stand after Spector has started spying on canvases, so the frame it captures carries every texture and shader.
 * How to compare a camera turn near Bloomfield before and after a visual pass: docs/life/spector.md.
 */
import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react'

/** Spector.js 0.9.33 (MIT, BabylonJS/Spector.js), pinned with its sha384 (computed 20.12.2026 from the jsDelivr file) */
export const SPECTOR_SRC = 'https://cdn.jsdelivr.net/npm/spectorjs@0.9.33/dist/spector.bundle.js'
export const SPECTOR_SRI = 'sha384-ICezDqIoKUhKF5afDQUSosHYLdjTNgbvpRI+LBSfWd7YR7haO20xWWVDW3AfF0rz'

type Capture = {commands?: unknown[]; [k: string]: unknown}
type Spector = {
  spyCanvases(): void
  displayUI(): void
  captureCanvas(canvas: HTMLCanvasElement, commandCount?: number, quickCapture?: boolean, fullCapture?: boolean): void
  onCapture: {add(fn: (c: Capture) => void): void}
}
declare global { interface Window { SPECTOR?: {Spector: new () => Spector} } }

function loadSpector(): Promise<Spector> {
  return new Promise((ok, fail) => {
    if (window.SPECTOR) return ok(new window.SPECTOR.Spector())
    const s = document.createElement('script')
    s.src = SPECTOR_SRC; s.integrity = SPECTOR_SRI; s.crossOrigin = 'anonymous'; s.async = true
    s.onload = () => window.SPECTOR ? ok(new window.SPECTOR.Spector()) : fail(new Error('Spector did not start'))
    s.onerror = () => fail(new Error('Spector could not load (network or SRI mismatch)'))
    document.head.appendChild(s)
  })
}

/** the stand, held until Spector spies on canvases; then one button captures one WebGL frame */
export function SpectorProbe({children}: {children: ReactNode}) {
  const spector = useRef<Spector | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [last, setLast] = useState<{n: number; url: string; at: string} | null>(null)
  useEffect(() => {
    let live = true
    loadSpector().then(sp => {
      if (!live) return
      sp.spyCanvases()
      sp.onCapture.add(c => {
        // keep the capture as a file too: the before and after of a visual pass are compared side by side (docs/life/spector.md)
        const url = URL.createObjectURL(new Blob([JSON.stringify(c)], {type: 'application/json'}))
        setLast(p => { if (p) URL.revokeObjectURL(p.url); return {n: c.commands?.length ?? 0, url, at: new Date().toISOString().replace(/[:.]/g, '-')} })
      })
      spector.current = sp; setState('ready')
    }, () => live && setState('failed'))
    return () => { live = false }
  }, [])
  const capture = useCallback(() => {
    const sp = spector.current, canvas = document.querySelector('canvas')
    if (!sp || !canvas) return
    sp.displayUI()
    sp.captureCanvas(canvas)
  }, [])
  if (state === 'loading') return <p className="p-4">Spector.js loading…</p>
  return (
    <>
      {children}
      <div className="fixed z-50 flex flex-col gap-2 p-2" style={{insetBlockStart: 8, insetInlineEnd: 8}} data-qa="spector">
        {state === 'failed'
          ? <span className="rounded bg-black/80 p-2 text-white">Spector.js failed to load</span>
          : <button type="button" className="min-h-tap rounded bg-black/80 px-3 text-white" onClick={capture}>Capture one WebGL frame</button>}
        {last && <a className="min-h-tap rounded bg-black/80 px-3 py-2 text-white" href={last.url} download={`spector-${last.at}.json`}>Save capture ({last.n} commands)</a>}
      </div>
    </>
  )
}
