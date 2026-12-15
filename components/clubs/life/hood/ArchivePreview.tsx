'use client'
/**
 * LIFE · the hood — U09, the archive preview (GOLD 20 · U09). One sourced picture, its caption, era, source and rights;
 * swipe and pinch on a phone, arrows and the wheel on a desktop; double tap to look close. "Open full archive" goes to
 * the leaving card (U29), never straight to the browser. The browser's back closes it. (`lib/life/hood/archivePreview.ts`)
 */
import {useEffect, useRef, useState, type PointerEvent as PE} from 'react'
import {CardBtn, LgCard} from './card/Card'
import st from './archive.module.css'
import {popGuard} from '@/lib/life/hood/keymap'
import {current, drag, failed, key, pinch, retry, step, swipeEnd, toggleZoom, wheel, type Preview} from '@/lib/life/hood/archivePreview'

export function ArchivePreview({w, preview, onChange, onClose, onFull, onShown}: {w: (k: string) => string; preview: Preview; onChange: (p: Preview) => void; onClose: () => void; onFull: () => void; /** the picture is on the glass: the return ticket is spent */ onShown?: (id: string) => void}) {
  const it = current(preview), n = preview.items.length
  const say = (k: string) => (k.startsWith('hood.') ? w(k) : k)
  const pts = useRef(new Map<number, {x: number; y: number}>()), g = useRef<{x: number; y: number; d0: number; z0: number; tap: number; moved: boolean} | null>(null)
  const box = useRef<HTMLDivElement | null>(null), live = useRef(preview), gone = useRef(false)
  live.current = preview
  const [tries, setTries] = useState(0)
  // the browser's back closes the preview, not the game (one history step for the preview's whole life: the callbacks are read
  // through refs, so the host re-rendering never pops and pushes it again)
  const closeRef = useRef(onClose), changeRef = useRef(onChange)
  closeRef.current = onClose; changeRef.current = onChange
  useEffect(() => {
    try { history.pushState({...(history.state ?? {}), lifeArchive: true}, '') } catch { /* a sandboxed frame: the close button still works */ }
    const back = () => { gone.current = true; closeRef.current() }
    window.addEventListener('popstate', back)
    return () => { window.removeEventListener('popstate', back); if (!gone.current) try { if ((history.state as {lifeArchive?: boolean} | null)?.lifeArchive) { popGuard.skip++; history.back() } } catch { /* nothing to undo */ } }
  }, [])
  useEffect(() => { onShown?.(current(preview).id) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const r = key(live.current, e.key); if (r === 'close') { e.preventDefault(); closeRef.current() } else if (r !== live.current) { e.preventDefault(); changeRef.current(r) } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const wh = (e: WheelEvent) => { e.preventDefault(); changeRef.current(wheel(live.current, e.deltaY)) }
    el.addEventListener('wheel', wh, {passive: false})
    return () => el.removeEventListener('wheel', wh)
  }, [])
  const size = () => { const r = box.current?.getBoundingClientRect(); return {w: r?.width || 1, h: r?.height || 1} }
  const dist = () => { const [a, b] = [...pts.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const down = (e: PE<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, {x: e.clientX, y: e.clientY})
    const now = performance.now(), last = g.current?.tap ?? 0
    g.current = {x: e.clientX, y: e.clientY, d0: dist(), z0: live.current.zoom, tap: now, moved: false}
    if (pts.current.size === 1 && now - last < 300) { onChange(toggleZoom(live.current)); g.current.tap = 0 }
  }
  const move = (e: PE<HTMLDivElement>) => {
    const p = pts.current.get(e.pointerId), s = g.current
    if (!p || !s) return
    const {w: W, h: H} = size(), dx = (e.clientX - p.x) / W, dy = (e.clientY - p.y) / H
    pts.current.set(e.pointerId, {x: e.clientX, y: e.clientY})
    if (Math.abs(e.clientX - s.x) + Math.abs(e.clientY - s.y) > 6) s.moved = true
    if (pts.current.size >= 2 && s.d0 > 0) onChange(pinch(live.current, s.z0, dist() / s.d0))
    else if (live.current.zoom > 1) onChange(drag(live.current, dx / live.current.zoom, dy / live.current.zoom))
  }
  const up = (e: PE<HTMLDivElement>) => {
    const s = g.current, one = pts.current.size === 1
    pts.current.delete(e.pointerId)
    if (!s || !one || !s.moved) return
    const {w: W, h: H} = size()
    onChange(swipeEnd(live.current, (e.clientX - s.x) / W, (e.clientY - s.y) / H))
  }
  const cancel = (e: PE<HTMLDivElement>) => { pts.current.delete(e.pointerId); g.current = null }
  const title = w('hood.archive.title')
  return (
    <LgCard kind="dialog" className="z-[60]" label={title} kicker={w('hood.archive.kicker')} title={title} onClose={onClose} closeLabel={w('hood.shop.close')} life="hood-archive"
      actions={<>
        <CardBtn quiet onClick={onClose} life="hood-archive-close">{w('hood.shop.close')}</CardBtn>
        <CardBtn primary onClick={onFull} life="hood-archive-full">{w('hood.shop.archive')}</CardBtn>
      </>}>
      <div className={st.frame} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} data-zoom={preview.zoom > 1} data-life="hood-archive-photo"
        role="img" aria-label={say(it.caption)}>
        {preview.failed
          ? <div className={st.fail} data-life="hood-archive-fail"><p>{w('hood.archive.fail')}</p><CardBtn onClick={() => { setTries(t => t + 1); onChange(retry(preview)) }} life="hood-archive-retry">{w('hood.archive.retry')}</CardBtn></div>
          : <img key={`${it.id}:${tries}`} src={it.src} alt="" decoding="async" draggable={false} onError={() => onChange(failed(live.current))}
              style={{transform: `scale(${preview.zoom}) translate(${preview.pan.x * 100}%, ${preview.pan.y * 100}%)`}} />}
      </div>
      <div className={st.nav}>
        <CardBtn quiet disabled={n < 2} onClick={() => onChange(step(preview, -1))} life="hood-archive-prev">{w('hood.archive.prev')}</CardBtn>
        <span className={st.count} aria-live="polite">{w('hood.archive.count').replace('{i}', String(preview.i + 1)).replace('{n}', String(n))}</span>
        <CardBtn quiet disabled={n < 2} onClick={() => onChange(step(preview, 1))} life="hood-archive-next">{w('hood.archive.next')}</CardBtn>
      </div>
      <dl className={st.meta}>
        <div><dt>{w('hood.archive.caption')}</dt><dd>{say(it.caption)}</dd></div>
        <div><dt>{w('hood.archive.era')}</dt><dd>{it.era}</dd></div>
        <div><dt>{w('hood.archive.source')}</dt><dd>{say(it.source)}</dd></div>
        <div><dt>{w('hood.archive.rights')}</dt><dd>{say(it.rights)}</dd></div>
      </dl>
      <p className={st.how}>{w('hood.archive.how')}</p>
    </LgCard>
  )
}
