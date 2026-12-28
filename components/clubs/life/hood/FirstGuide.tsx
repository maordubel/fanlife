'use client'
/** LIFE · the game — a thing's home shown once, with the game's own hand on the real buttons (guide-first.ts). It lies over the
 *  screen it explains and presses it for him; a tap goes on, Skip leaves it. Reduced motion: the ring and the line, no moving hand. */
import {useCallback, useEffect, useRef, useState} from 'react'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {GUIDES, guideStep, type GuideId} from '@/lib/life/hood/guide-first'
import {useHoldLane} from './card/bus'
import css from './guide.module.css'

type Box = {x: number; y: number; w: number; h: number}
const PAD = 7
export function FirstGuide({id, screen, w, onEnd, onTick}: {id: GuideId; screen: string; w: (k: string) => string; onEnd: () => void; onTick: () => void}) {
  const [ix, setIx] = useState(0), [box, setBox] = useState<Box | null>(null), [press, setPress] = useState(false), step = GUIDES[id][ix]!
  const el = useRef<HTMLElement | null>(null), end = useRef(onEnd), tick = useRef(onTick), done = useRef(false); end.current = onEnd; tick.current = onTick
  useHoldLane()
  const leave = useCallback(() => { if (done.current) return; done.current = true; end.current() }, [])
  const on = useCallback(() => {
    if (done.current) return
    const t = el.current; el.current = null; setPress(false)
    if (step.press && t) { tick.current(); t.click() }
    const n = guideStep(id, ix); if (n === null) leave(); else setIx(n)
  }, [id, ix, step, leave])
  const onRef = useRef(on); onRef.current = on
  // its thing is looked for until the screen has it on; a thing that is not there is passed over, and a screen he left ends the showing
  useEffect(() => {
    let raf = 0, seen = 0, stop = false; const from = performance.now(); el.current = null
    const look = (t: number) => { if (stop) return
      if (!el.current?.isConnected) el.current = step.at.map(q => document.querySelector<HTMLElement>(q)).find(e => e && e.offsetParent !== null) ?? null
      const e = el.current
      if (e) { if (!seen) { seen = t; e.scrollIntoView({block: 'nearest', inline: 'center'}) }
        const r = e.getBoundingClientRect(); setBox(b => b && Math.abs(b.x - r.left) + Math.abs(b.y - r.top) + Math.abs(b.w - r.width) + Math.abs(b.h - r.height) < 1 ? b : {x: r.left, y: r.top, w: r.width, h: r.height})
        if (step.press && t - seen > step.ms - 340) setPress(true)
        if (t - seen >= step.ms) { onRef.current(); return } }
      else if (t - from > (step.may ? 450 : 2600)) { if (step.may) onRef.current(); else leave(); return }
      raf = requestAnimationFrame(look) }
    raf = requestAnimationFrame(look); return () => { stop = true; cancelAnimationFrame(raf) }
  }, [ix, step, leave])
  // (he went somewhere else by himself: he does not need to be shown)
  useEffect(() => { if (screen === step.on) return; const h = window.setTimeout(leave, 1800); return () => window.clearTimeout(h) }, [screen, step, leave])
  const low = !!box && box.y + box.h / 2 > window.innerHeight * 0.55
  return <div className={`${css.guide} z-[90]`} data-life="hood-first-guide" data-guide={id} data-step={ix} role="dialog" aria-label={w(step.line)} dir={langDir(screenLang())}>
    <button type="button" className={css.on} aria-label={w('hood.film.go')} onClick={() => onRef.current()} />
    {box && <i className={css.ring} data-press={press || undefined} aria-hidden="true" style={{left: box.x - PAD, top: box.y - PAD, width: box.w + PAD * 2, height: box.h + PAD * 2}} />}
    {box && step.press && <svg className={css.hand} data-press={press || undefined} aria-hidden="true" viewBox="0 0 48 56" style={{left: box.x + box.w / 2, top: box.y + box.h / 2}}><path d="M17 5a5 5 0 0 1 10 0v19l2.500-.600a4.500 4.500 0 0 1 5.400 2.600 4.500 4.500 0 0 1 6.500 3 4.300 4.300 0 0 1 4.600 4.300V40c0 9-6 15-15 15h-3c-6 0-9.500-2.600-12.500-7L4.500 34.500c-3-4.500 2.500-9 6.300-5.600L17 34Z" /></svg>}
    <p key={step.line} className={css.line} data-low={low || undefined} aria-live="polite">{w(step.line)}</p>
    <button type="button" className={css.skip + ' min-h-tap'} data-life="hood-guide-skip" data-low={low || undefined} onClick={leave}>{w('hood.film.skip')}</button>
  </div>
}
