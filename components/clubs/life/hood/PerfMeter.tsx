'use client'
/**
 * LIFE · the hood — the performance meter over the game (Settings → Performance meter). Its own frame clock, so it
 * measures what the player sees; twice a second it prints. Copy puts the line on the clipboard. (`lib/life/hood/perf.ts`)
 */
import {useEffect, useRef, useState} from 'react'
import {frame, newPerf, report, summary, type PerfSummary} from '@/lib/life/hood/perf'
import st from './perf.module.css'

type Extra = () => {calls?: number; triangles?: number; scale?: number} | undefined
export function PerfMeter({w, stats, bootMs = null}: {w: (k: string) => string; stats: Extra; /** from opening the page to the first playable frame */ bootMs?: number | null}) {
  const perf = useRef(newPerf()), [s, setS] = useState<PerfSummary | null>(null), [copied, setCopied] = useState(false)
  const phone = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  useEffect(() => {
    let raf = 0, last = performance.now(), tick = 0
    const loop = (t: number) => { frame(perf.current, t - last); last = t; if (t - tick > 500) { tick = t; setS(summary(perf.current, !!phone)) } raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phone])
  if (!s) return null
  const x = stats() ?? {}, heap = (performance as unknown as {memory?: {usedJSHeapSize: number}}).memory?.usedJSHeapSize
  const extra = {calls: x.calls ?? 0, tris: Math.round((x.triangles ?? 0) / 1000) + 'k', dpr: Math.round((x.scale ?? window.devicePixelRatio) * 100) / 100, ...(heap ? {mb: Math.round(heap / 1048576)} : {}), ...(bootMs ? {boot: `${(bootMs / 1000).toFixed(1)}s`} : {})}
  const line = report(s, extra)
  return (
    <div className={st.meter + ' z-[70]'} data-ok={s.ok} data-life="hood-perf" aria-live="off">
      <b>{s.fps}</b><span>{w('hood.perf.fps')}</span>
      <span>{s.ms}{w('hood.perf.ms')} · p95 {s.p95}</span>
      <span>{w('hood.perf.worst')} {s.worstFps} · {w('hood.perf.long')} {s.long}</span>
      {bootMs ? <span>{w('hood.perf.boot')} {(bootMs / 1000).toFixed(1)}s</span> : null}
      <span>{extra.calls} {w('hood.perf.calls')} · {extra.tris} · {extra.dpr}x{heap ? ` · ${extra.mb}MB` : ''}</span>
      <button type="button" className="min-h-tap" onClick={() => { void navigator.clipboard?.writeText(line).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500) }, () => {}) }} data-life="hood-perf-copy">{w(copied ? 'hood.perf.copied' : 'hood.perf.copy')}</button>
    </div>
  )
}
