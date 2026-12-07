'use client'
/**
 * LIFE · the game — THE WALL (`lib/life/hood/spray.ts`): a graffiti piece made with the real verbs. Shake the can (it
 * rattles, the phone buzzes), hold to spray (the pressure comes up; close is a hard thin line, far a soft wide one; mist
 * drifts past; stop on one spot and it runs), put a card down and lift it, outline → fill → light, the can running dry.
 * The tap way sprays each layer through its card for him. The wall's bricks show through thin paint. No letters.
 */
import {useEffect, useRef, useState} from 'react'
import {LAYERS, SPRAY_FEEL, SPRAY_H, SPRAY_W, decalOf, inDesign, liftStencil, newSpray, nextLayer, placeStencil, shake, sprayResult, sprayStep, stencilLets, tapLayer, type Layer, type SprayEvent, type SprayResult} from '@/lib/life/hood/spray'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

export function SprayWall({w, palette, cue, onDone}: {w: W; palette: [string, string, string]; cue: (name: string) => void; onDone: (r: SprayResult, decal: string) => void}) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLElement>(null)
  const st = useRef(newSpray()), finger = useRef<{x: number; y: number} | null>(null), dist = useRef(0.35), cardMode = useRef(false)
  const [, setTick] = useState(0), [card, setCard] = useState(false), [layer, setLayer] = useState<Layer>(0)
  const lastCue = useRef<Record<string, number>>({})
  /** the pop of a covered layer: the wall flashes the layer's colour and the chip jumps (none under reduced motion) */
  const popT = useRef(-9)

  const feel = (evs: SprayEvent[]) => {
    const now = performance.now()
    for (const e of new Set(evs)) {
      if (e === 'covered') popT.current = now
      const f = SPRAY_FEEL[e]
      // the hiss is a loop of short samples, not one per frame
      if (f.cue && now - (lastCue.current[e] ?? 0) > (e === 'hiss' ? 260 : e === 'sputter' ? 120 : 60)) { cue(f.cue); lastCue.current[e] = now }
      if (f.buzz && e !== 'hiss') { try { navigator.vibrate?.(f.buzz) } catch { /* no buzz here */ } }
    }
  }

  useEffect(() => {
    let raf = 0, prev = performance.now()
    const tok = (n: string) => getComputedStyle(box.current!).getPropertyValue(n).trim()
    const brickA = tok('--lg-navy-2'), brickB = tok('--lg-navy-3'), mortar = tok('--lg-navy'), chalk = tok('--lg-cream-dim'), cardInk = tok('--lg-cream')
    const draw = () => {
      const c = cv.current, s = st.current
      if (!c) return
      const g = c.getContext('2d')!, cw = c.width, ch = c.height, sx = cw / SPRAY_W, sy = ch / SPRAY_H
      // the wall: bricks, mortar, and the chalk sketch of the piece
      g.fillStyle = mortar; g.fillRect(0, 0, cw, ch)
      for (let r = 0; r < SPRAY_H / 2; r++) for (let k = -1; k < SPRAY_W / 4 + 1; k++) { g.fillStyle = (r + k) % 3 ? brickA : brickB; g.fillRect((k * 4 + (r % 2) * 2) * sx + 1, r * 2 * sy + 1, 4 * sx - 2, 2 * sy - 2) }
      g.globalAlpha = 0.22; g.fillStyle = chalk
      for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) if (inDesign(s.layer, x, y)) g.fillRect(x * sx + sx * 0.4, y * sy + sy * 0.4, sx * 0.2, sy * 0.2)
      // the paint: thin paint lets the bricks through
      for (const l of [0, 1, 2] as Layer[]) { g.fillStyle = palette[l]; const p = s.paint[l]!
        for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) { const a = p[y * SPRAY_W + x]!; if (a > 0.02) { g.globalAlpha = Math.min(1, a * 1.1); g.fillRect(x * sx, y * sy, sx + 0.5, sy + 0.5) } } }
      // runs
      for (const d of s.drips) { g.globalAlpha = 0.85; g.fillStyle = palette[d.layer]; g.fillRect(d.x * sx - sx * 0.18, d.y * sy, sx * 0.36, d.len * sy) }
      // the card on the wall
      if (s.stencil) { g.globalAlpha = 0.55; g.fillStyle = cardInk
        for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) if (!stencilLets(s.stencil, x, y) && Math.hypot(x - s.stencil.x, (y - s.stencil.y) * 1.45) < 13) g.fillRect(x * sx, y * sy, sx + 0.5, sy + 0.5) }
      // a covered layer lands: a ring of its colour sweeps out from the middle of the piece
      const k = (performance.now() - popT.current) / 500
      if (k >= 0 && k < 1 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { g.globalAlpha = 1 - k; g.strokeStyle = palette[s.layer]; g.lineWidth = 10 * (1 - k) + 2; g.beginPath(); g.arc(cw / 2, ch / 2, 40 + k * cw * 0.45, 0, Math.PI * 2); g.stroke() }
      g.globalAlpha = 1
    }
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now
      const s = st.current
      if (finger.current && !cardMode.current) feel(sprayStep(s, {dt, at: finger.current, dist: dist.current}))
      else sprayStep(s, {dt, at: null, dist: dist.current})
      draw(); setTick(t => (t + 1) % 1e6)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    // a real shake of the phone shakes the can
    const motion = (e: DeviceMotionEvent) => { const a = e.acceleration; if (a && Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) > 14) feel(shake(st.current, 0.12)) }
    window.addEventListener('devicemotion', motion)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('devicemotion', motion) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette])

  const cell = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return {x: ((e.clientX - r.left) / r.width) * SPRAY_W, y: ((e.clientY - r.top) / r.height) * SPRAY_H} }
  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    if (cardMode.current) { const c = cell(e); feel(placeStencil(st.current, c.x, c.y)); cardMode.current = false; setCard(true); return }
    finger.current = cell(e)
  }
  const s = st.current, can = s.can[s.layer]!, out = can <= 0
  const finish = () => { const r = sprayResult(st.current); onDone(r, decalOf(st.current)) }
  return (
    <section ref={box} className={css.lgScreen + ' ' + css.lgSpray} data-solid="true" aria-label={w('hood.spray.kicker')} data-life="hood-spray" data-layer={LAYERS[layer]}>
      <div className={css.lgSprayTop}>
        <p className={css.lgKicker}>{w('hood.spray.kicker')}</p>
        <h1 className={css.lgSprayGoal}>{w(`hood.spray.goal.${layer}`)}</h1>
        <p className={css.lgSprayHint}>{w('hood.spray.hint')}</p>
      </div>
      <canvas ref={cv} width={SPRAY_W * 16} height={SPRAY_H * 16} className={css.lgSprayWall} role="img" aria-label={card ? w('hood.spray.wall') : cardMode.current ? w('hood.spray.place') : w('hood.spray.wall')}
        onPointerDown={down} onPointerMove={e => { if (finger.current) finger.current = cell(e) }} onPointerUp={() => { finger.current = null }} onPointerCancel={() => { finger.current = null }} />
      <div className={css.lgSprayMeters} aria-hidden="true">
        <span className={css.lgSprayMeter} data-low={can < 0.2}><i style={{inlineSize: `${Math.round(can * 100)}%`, background: palette[s.layer]}} />{w('hood.spray.can')}</span>
        <span className={css.lgSprayMeter}><i style={{inlineSize: `${Math.round(s.shake * 100)}%`}} />{w('hood.spray.shaken')}</span>
        <span className={css.lgSprayChips}>{palette.map((c, i) => <b key={i} data-on={i === s.layer} style={{background: c}} />)}</span>
      </div>
      <label className={css.lgSprayDist}><span>{w('hood.spray.near')}</span><input type="range" min={0} max={100} defaultValue={35} aria-label={w('hood.spray.distance')} onChange={e => { dist.current = Number(e.target.value) / 100 }} /><span>{w('hood.spray.far')}</span></label>
      <div className={css.lgSprayBtns}>
        <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="spray-shake" onPointerDown={() => feel(shake(st.current))}>{w('hood.spray.shake')}</button>
        <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="spray-card" onClick={() => { if (st.current.stencil) { feel(liftStencil(st.current)); setCard(false) } else { cardMode.current = true; setCard(false) } }}>{w(card ? 'hood.spray.lift' : 'hood.spray.card')}</button>
        <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="spray-tap" onClick={() => { feel(tapLayer(st.current)); setCard(false) }}>{w('hood.spray.tap')}</button>
        {layer < 2 && <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="spray-next" onClick={() => { feel(nextLayer(st.current)); setLayer(st.current.layer); setCard(false) }}>{w('hood.spray.next')}</button>}
        <button type="button" className={css.lgBtn + ' min-h-tap'} data-primary={layer === 2 || out} data-life="spray-done" onClick={finish}>{w('hood.spray.done')}</button>
      </div>
    </section>
  )
}
