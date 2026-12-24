'use client'
/**
 * LIFE · the game — THE WALL (`lib/life/hood/spray.ts`): a graffiti piece made with the real verbs, on the wall in the
 * street, in the one shell every game wears (acts/GlassShell.module.css). His finger is the nozzle; the round button
 * under the thumb is the can: it rattles when he shakes it, and its rim is the paint that is left. The outline goes up on
 * the chalk, then the fill, then a friend holds the card for the last colour and it comes off on a hard edge. Nothing
 * else to press: a colour that is up brings the next can. The hand icon sprays the colour for him. No letters.
 */
import {useEffect, useRef, useState, type CSSProperties} from 'react'
import {HAND_DIST, LAYERS, SPRAY, SPRAY_FEEL, SPRAY_H, SPRAY_W, TAP_STEPS, decalOf, inDesign, liftStencil, newSpray, nextCan, shake, sprayFlow, sprayResult, sprayStep, stencilLets, tapWalk, type Layer, type SprayEvent, type SprayResult, type WallDesign} from '@/lib/life/hood/spray'
import {CloseIcon, HandIcon} from './acts/ActShell'
import css from './acts/GlassShell.module.css'
import w3 from './acts3d/acts3d.module.css'
import {SPRAY3, sprayCell, sprayFrame, sprayLens, sprayPlane, sprayPoint, type Anchor, type ArenaFrame, type L3} from '@/lib/life/hood/acts3d'
import {touchOn} from '@/lib/life/hood/acts3d/project'

type W = (k: string, extra?: Record<string, string>) => string

/** the wall in the street (acts3d): where it is, where he stood, and the frame the stage draws it from */
export type SprayWorld = {anchor: Anchor; from: L3; frameRef: {current: ArenaFrame | null}}
/** he steps back and looks at it before anybody says a word */
const BACK_MS = 1500, PX = 16

export function SprayWall({w, palette, design = 'ring', cue, onDone, world}: {w: W; palette: [string, string, string]; design?: WallDesign; cue: (name: string) => void; onDone: (r: SprayResult, decal: string) => void
  /** played on the wall in the street (the camera over his shoulder, his own arm on the can) instead of on a card */
  world?: SprayWorld | null}) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLElement>(null), pad = useRef<HTMLDivElement>(null)
  const st = useRef(newSpray(design)), finger = useRef<{x: number; y: number} | null>(null), /** the one finger that is the nozzle: a second one changes nothing */ nozzle = useRef<number | null>(null), auto = useRef<number | null>(null), back = useRef<number | null>(null)
  const [, setTick] = useState(0), lastCue = useRef<Record<string, number>>({}), popT = useRef(-9)
  const view = useRef({aspect: 0.5, center: {x: 0.5, y: 0.5}}), aim = useRef<L3 | null>(null), stand = useRef<number>(-SPRAY3.side), rattle = useRef(0), born = useRef(performance.now()), told = useRef(onDone)
  told.current = onDone

  const feel = (evs: SprayEvent[]) => {
    const now = performance.now()
    for (const e of new Set(evs)) {
      if (e === 'covered') popT.current = now
      if (e === 'rattle') rattle.current = 1
      const f = SPRAY_FEEL[e]
      // the hiss is a loop of short samples, not one per frame
      if (f.cue && now - (lastCue.current[e] ?? 0) > (e === 'hiss' ? 260 : e === 'sputter' ? 120 : 60)) { cue(f.cue); lastCue.current[e] = now }
      if (f.buzz && e !== 'hiss') { try { navigator.vibrate?.(f.buzz) } catch { /* no buzz here */ } }
    }
  }

  useEffect(() => {
    let raf = 0, prev = performance.now(), over = false, was = '', shown = '', n = 0, cutOf = ''
    const card = document.createElement('canvas')
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, soft = document.createElement('canvas'); soft.width = SPRAY_W; soft.height = SPRAY_H
    const tok = (n: string) => getComputedStyle(box.current!).getPropertyValue(n).trim()
    const brickA = tok('--lg-navy-2'), brickB = tok('--lg-navy-3'), mortar = tok('--lg-navy'), chalk = tok('--lg-cream')
    /** cells into a small picture, then blown up soft: paint has no squares */
    const lay = (g: CanvasRenderingContext2D, ink: string, at: (i: number, x: number, y: number) => number) => {
      const q = soft.getContext('2d')!; q.clearRect(0, 0, SPRAY_W, SPRAY_H); q.fillStyle = ink
      for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) { const a = at(y * SPRAY_W + x, x, y); if (a > 0.02) { q.globalAlpha = Math.min(1, a); q.fillRect(x, y, 1, 1) } }
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(soft, 0, 0, SPRAY_W * PX, SPRAY_H * PX)
    }
    const draw = () => {
      const c = cv.current, s = st.current
      if (!c) return
      const g = c.getContext('2d')!; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height)
      // in the street the bricks are the street's; on a card they are drawn
      if (!world) { g.fillStyle = mortar; g.fillRect(0, 0, c.width, c.height); for (let r = 0; r < SPRAY_H / 2; r++) for (let k = -1; k < SPRAY_W / 4 + 1; k++) { g.fillStyle = (r + k) % 3 ? brickA : brickB; g.fillRect((k * 4 + (r % 2) * 2) * PX + 1, r * 2 * PX + 1, 4 * PX - 2, 2 * PX - 2) } }
      // the chalk he goes by: only the edge of this colour, and only while it is not up
      if (back.current === null && !s.stencil) { g.fillStyle = chalk; g.globalAlpha = s.covered[s.layer] ? 0 : 0.6
        for (let y = 0; y < SPRAY_H; y++) for (let x = 0; x < SPRAY_W; x++) if (inDesign(s.layer, x, y, s.design) && (!inDesign(s.layer, x - 1, y, s.design) || !inDesign(s.layer, x + 1, y, s.design) || !inDesign(s.layer, x, y - 1, s.design) || !inDesign(s.layer, x, y + 1, s.design)) && (x + y) % 2) { g.beginPath(); g.arc((x + 0.5) * PX, (y + 0.5) * PX, 2.6, 0, Math.PI * 2); g.fill() } }
      g.globalAlpha = 1
      for (const l of [0, 1, 2] as Layer[]) { const p = s.paint[l]!; lay(g, palette[l], i => { const k = Math.min(1, Math.max(0, (p[i]! - 0.05) / 0.4)); return k * k * (3 - 2 * k) }) }
      g.lineCap = 'round'; for (const d of s.drips) { g.globalAlpha = 0.9; g.strokeStyle = palette[d.layer]; g.lineWidth = PX * 0.3; g.beginPath(); g.moveTo(d.x * PX, d.y * PX); g.lineTo(d.x * PX, (d.y + d.len) * PX); g.stroke() }
      // the card: paper with the shape cut out of it, held up by a friend
      if (s.stencil) { const t = s.stencil; const of = `${t.shape}${t.x}${t.y}`
        // cut with a knife, not with squares: four steps to a cell, once a card
        if (cutOf !== of) { cutOf = of; const k = 4, q = card.getContext('2d')!; card.width = SPRAY_W * k; card.height = SPRAY_H * k; q.fillStyle = chalk; for (let y = 4 * k; y < (SPRAY_H - 4) * k; y++) for (let x = 4 * k; x < (SPRAY_W - 4) * k; x++) if (!stencilLets(t, (x + 0.5) / k - 0.5, (y + 0.5) / k - 0.5)) q.fillRect(x, y, 1, 1) }
        g.globalAlpha = 0.96; g.drawImage(card, 0, 0, c.width, c.height) }
      // a colour that is up: a ring of it sweeps out from the middle of the piece
      const k = (performance.now() - popT.current) / 500
      if (k >= 0 && k < 1 && !still) { g.globalAlpha = 1 - k; g.strokeStyle = palette[s.layer]; g.lineWidth = 10 * (1 - k) + 2; g.beginPath(); g.arc(c.width / 2, c.height / 2, 40 + k * c.width * 0.45, 0, Math.PI * 2); g.stroke() }
      g.globalAlpha = 1
    }
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000), s = st.current; prev = now
      if (back.current === null) {
        if (auto.current !== null) { const to = auto.current + Math.max(1, Math.round((dt / 1.5) * TAP_STEPS)), at = tapWalk(s, auto.current, to); aim.current = sprayPoint(at, SPRAY_W, SPRAY_H); feel(['hiss']); auto.current = to >= TAP_STEPS ? null : to; if (auto.current === null && s.landT < 0) { s.covered[s.layer] = true; feel(['covered']) } }
        else feel(sprayStep(s, {dt, at: finger.current, dist: HAND_DIST[s.layer]}))
        const go = auto.current === null ? sprayFlow(s, dt, !!finger.current) : null
        if (go && s.stencil) feel(liftStencil(s))
        if (go === 'next') { feel(nextCan(s)); finger.current = nozzle.current = null }
        if (go === 'done') { back.current = now; finger.current = null }
      } else if (!over && now - back.current > (still ? 700 : BACK_MS)) { over = true; told.current(sprayResult(s), decalOf(s)); return }
      // the piece is drawn again only when something on it moved, every other picture (a phone's budget)
      const busyNow = !!finger.current || auto.current !== null || performance.now() - popT.current < 520, sig = `${s.layer}${!!s.stencil}${s.covered}${back.current === null}${busyNow}`
      if (sig !== was || (busyNow && ++n % 2 === 0)) draw()
      const line = `${sig}${Math.round(s.can[s.layer]! * 40)}${s.shake < SPRAY.sputterBelow}${s.landT >= 0}`; if (line !== shown) { shown = line; setTick(t => (t + 1) % 1e6) }
      was = sig
      if (world) {
        const r = box.current?.getBoundingClientRect(), f = pad.current?.getBoundingClientRect(), busy = !!finger.current || auto.current !== null
        if (r && r.height > 0) view.current = {aspect: r.width / r.height, center: f && f.height > 40 ? {x: (f.left + f.width / 2 - r.left) / r.width, y: (f.top + f.height / 2 - r.top) / r.height} : {x: 0.5, y: 0.5}}
        const k = Math.min(1, (now - born.current) / 1400), off = back.current === null ? null : still ? 1 : Math.min(1, (now - back.current) / 1100)
        // he goes along the wall with his own paint, never in front of it
        const to = busy && aim.current ? aim.current.u - SPRAY3.side : stand.current, step = Math.max(-SPRAY3.walk * dt, Math.min(SPRAY3.walk * dt, to - stand.current)); stand.current += step; rattle.current = Math.max(0, rattle.current - dt * 2.4)
        const fr = sprayFrame({ink: palette[s.layer], stand: stand.current, speed: Math.abs(to - stand.current) > 0.12 ? 0.7 : 0, rattle: rattle.current, anchor: world.anchor, aspect: view.current.aspect, center: view.current.center, canvas: cv.current, aim: busy ? aim.current : null, hiss: busy, t: (now - born.current) / 1000, still, entry: off !== null || still || k >= 1 ? null : {k, from: world.from}})
        // two steps back and out of its way (a scarf is as wide as the wall), arms down, to see it whole
        world.frameRef.current = off === null || !fr.hero ? fr : {...fr, hero: {...fr.hero, at: {u: stand.current + (Math.min(stand.current - 0.3, design === 'scarf' ? -0.5 : 9) - stand.current) * off, y: 0, v: SPRAY3.near - 1.5 * off}, pose: {speed: off < 1 ? 0.8 : 0, mood: 'smile'}}}
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    // a real shake of the phone shakes the can
    const motion = (e: DeviceMotionEvent) => { const a = e.acceleration; if (a && Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) > 14) feel(shake(st.current, 0.12)) }
    window.addEventListener('devicemotion', motion)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('devicemotion', motion); if (world) world.frameRef.current = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette])

  const cell = (e: React.PointerEvent): {x: number; y: number} | null => {
    if (!world) { const r = cv.current!.getBoundingClientRect(); return {x: ((e.clientX - r.left) / r.width) * SPRAY_W, y: ((e.clientY - r.top) / r.height) * SPRAY_H} }
    // in the street: through his own lens onto the wall, then across the piece
    const r = box.current!.getBoundingClientRect(), {aspect, center} = view.current
    aim.current = touchOn(sprayLens(aspect, center), aspect, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, sprayPlane)
    return sprayCell(aim.current, SPRAY_W, SPRAY_H)
  }
  const s = st.current, can = s.can[s.layer]!, dry = s.shake < SPRAY.sputterBelow, busy = s.landT >= 0 || back.current !== null
  const line = busy ? '' : w(dry ? 'hood.spray.low' : `hood.spray.goal.${s.layer}`)
  const down = (e: React.PointerEvent) => { if (busy || auto.current !== null || finger.current) return; e.currentTarget.setPointerCapture(e.pointerId); nozzle.current = e.pointerId; finger.current = cell(e) }
  const up = (e: React.PointerEvent) => { if (e.pointerId === nozzle.current) finger.current = nozzle.current = null }
  const hands = {onPointerDown: down, onPointerMove: (e: React.PointerEvent) => { if (finger.current && e.pointerId === nozzle.current) finger.current = cell(e) ?? finger.current }, onPointerUp: up, onPointerCancel: up}
  const leave = () => { if (back.current === null) back.current = performance.now() - BACK_MS }
  return (
    <section ref={box} className={css.shell} data-solid={world ? undefined : 'true'} aria-label={w('hood.spray.kicker')} data-life="hood-spray" data-phase="play" data-layer={LAYERS[s.layer]} data-design={design} data-world={!!world}>
      <div className={css.field} {...(world ? hands : {})} role="application" aria-label={w('hood.spray.wall')} data-life="spray-street">
        {!world && <div className={css.board}><canvas ref={cv} width={SPRAY_W * PX} height={SPRAY_H * PX} className={css.near} style={{'--aspect': SPRAY_W / SPRAY_H} as CSSProperties} {...hands} /></div>}
        {world && <canvas ref={cv} width={SPRAY_W * PX} height={SPRAY_H * PX} className={w3.sprayPiece} aria-hidden="true" />}
      </div>
      <div className={css.play}>
        <header className={css.top}>
          <button type="button" className={css.icon + ' min-h-tap'} data-life="spray-done" onClick={leave} aria-label={w('story.act.leave')}><CloseIcon /></button>
          <div className={css.score} role="img" aria-label={`${s.layer + 1} / 3`}><span className={css.cans}>{palette.map((c, i) => <i key={i} data-now={i === s.layer && !busy} data-on={s.covered[i]} style={{background: c}} />)}</span></div>
          <span className={css.icon} style={{visibility: 'hidden'}} aria-hidden="true" />
        </header>
        <p className={css.coach} data-life="act-hint" data-on={!!line} data-hot={dry} key={line}>{line}</p>
        <div ref={pad} className={w3.sprayMid} aria-hidden="true" />
        <div className={css.hands}><div className={css.row}>
          <button type="button" className={css.icon + ' min-h-tap'} data-life="spray-tap" title={w('hood.spray.tap')} aria-label={w('hood.spray.tap')} disabled={busy} onClick={() => { if (auto.current === null) { feel(shake(s, 1)); auto.current = 0 } }}><HandIcon /></button>
          <button type="button" className={css.ctl + ' min-h-tap'} data-life="spray-shake" data-big="true" data-low={can < 0.25} disabled={busy} style={{'--v': can} as CSSProperties} onPointerDown={() => feel(shake(st.current, 0.34))} onClick={e => { /* a key or an assistive press: no finger came first */ if (e.detail === 0) feel(shake(st.current, 0.34)) }}>{w('hood.spray.shake')}</button>
        </div></div>
      </div>
    </section>
  )
}
