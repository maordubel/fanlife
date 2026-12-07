'use client'
/**
 * LIFE · the game — THE ACTS (`lib/life/hood/acts/acts.ts`): the book's activities played as the real thing on touch.
 * One card for all of them: the goal on top, the scene on a canvas his finger works on, a meter that shows what the sound
 * says, a TAP button that plays it with no steady hand, an in-scene hint after a stall, and Done when the act is over.
 * Over every act runs THE JUICE (`acts/juice.ts`): the touched element squashes, the key moment holds still for a
 * heartbeat, a slip gives a small shake (never under reduced motion), sparks fly, a streak counts, the last seconds
 * pulse, and the end lands as a stamp: clean, scrappy or missed. Anything but clean offers one more go, never a penalty.
 * Colours are the card's own tokens; the act's palette is read from them, never written here.
 */
import {useEffect, useRef, useState} from 'react'
import {HINT_AFTER_S, KICK, COINS, ECHO, RADIO, actDone, actInput, actLeft, actMeter, actResult, actStep, actTap, actTier, actWords, boardNow, drawerWindow, gapOf, lastLeft, newAct, onSill, beatOff, stickerX, DRAWER, type ActCue, type ActResult, type ActState, type Pt} from '@/lib/life/hood/acts/acts'
import {actSound, actStamp} from '@/lib/life/hood/acts/cue'
import {drawJuice, juiceCues, juiceEnd, juiceStep, juiceTouch, newJuice, shakeAt, squashed, type Juice} from '@/lib/life/hood/acts/juice'
import {extraDef, isExtra, type Fx} from '@/lib/life/hood/acts/registry'
import type {ActId} from '@/lib/life/hood/story/script/types'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
/** how many more goes an act offers after a scrappy or missed end */
export const ACT_AGAIN = 2

export function ActCard({w, act, seed, mode, v, level = 0, reduced = false, onDone}: {w: W; act: ActId; seed: number; mode?: 'pass' | 'shoot'; /** a card act's variant (`acts/card-ids.ts`) */ v?: string; /** 0..2: the light curve across this life's repeats (`actLevel`) */ level?: number; /** the game's Reduced motion setting (the system's is read as well) */ reduced?: boolean; onDone: (r: ActResult) => void}) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLElement>(null)
  const st = useRef<ActState>(newAct(act, {seed, mode, v, level})), idle = useRef(0), juice = useRef<Juice>(newJuice()), still = useRef(reduced)
  const [, setTick] = useState(0), [hint, setHint] = useState(false), [goes, setGoes] = useState(0)
  const feel = (evs: ActCue[], src: 'touch' | 'step', at: Pt | null = null) => { if (evs.length) { idle.current = 0; setHint(false); actSound(evs); juiceCues(juice.current, evs, src, at) } }

  useEffect(() => {
    let raf = 0, prev = performance.now()
    still.current = reduced || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    const tok = (n: string) => getComputedStyle(box.current!).getPropertyValue(n).trim()
    const ink = {bg: tok('--lg-navy'), b2: tok('--lg-navy-2'), b3: tok('--lg-navy-3'), cream: tok('--lg-cream'), dim: tok('--lg-cream-dim'), accent: tok('--lg-accent'), line: tok('--lg-line')}
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now
      const s = st.current, j = juice.current, wasDone = actDone(s)
      const {frozen, tick} = juiceStep(j, dt, actLeft(s), wasDone)
      // the hit-stop: on the key moment the act's own clock stands still for a heartbeat
      if (!frozen) feel(actStep(s, dt), 'step')
      if (tick) actSound(['tick'])
      if (actDone(s) && !j.stamp) { const t = actTier(s); juiceEnd(j, t); actStamp(t) }
      idle.current += dt
      if (idle.current > HINT_AFTER_S) setHint(true)
      const c = cv.current
      if (c) {
        const g = c.getContext('2d')!, sh = shakeAt(j, now / 1000, still.current)
        g.save(); g.translate(sh.x, sh.y)
        draw(g, c.width, c.height, s, ink, now / 1000, {pop: j.pop, at: j.at, reduced: still.current})
        g.restore()
        drawJuice(g, c.width, c.height, j, ink, {left: actLeft(s), reduced: still.current, now: now / 1000})
      }
      setTick(t => (t + 1) % 1e6)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const at = (e: React.PointerEvent): Pt => { const r = cv.current!.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height} }
  /** one more go: the same act on the next seed of this life (never the same table twice), the juice fresh */
  const again = () => { st.current = newAct(act, {seed: seed + goes + 1, mode, v, level}); juice.current = newJuice(); idle.current = 0; setHint(false); setGoes(goes + 1) }
  const s = st.current, words = actWords(s), done = actDone(s), meter = actMeter(s), tier = done ? actTier(s) : null
  const canAgain = done && tier !== 'clean' && goes < ACT_AGAIN
  return (
    <section ref={box} className={css.lgScreen + ' ' + css.lgSpray + ' ' + css.lgAct} data-solid="true" aria-label={w(`story.act.${act}.title`)} data-life="hood-act" data-act={act} data-done={done} data-tier={tier ?? undefined}>
      <div className={css.lgSprayTop}>
        <p className={css.lgKicker}>{w(`story.act.${act}.title`)}</p>
        <h1 className={css.lgSprayGoal} aria-live="polite">{w(tier ? `story.act.tier.${tier}` : words.goal)}</h1>
        <p className={css.lgSprayHint} data-life="act-hint" aria-live="polite">{tier ? w(`story.act.tier.${tier}.line`) : hint ? w(words.hint) : w(`story.act.${act}.how`)}</p>
      </div>
      <canvas ref={cv} width={640} height={480} className={css.lgActScene} role="img" aria-label={w(`story.act.${act}.scene`)}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); juiceTouch(juice.current, p); feel(actInput(st.current, {k: 'down', p, t: e.timeStamp}), 'touch', p) }}
        onPointerMove={e => { if (e.buttons) { const p = at(e); feel(actInput(st.current, {k: 'move', p, t: e.timeStamp}), 'touch', p) } }}
        onPointerUp={e => { const p = at(e); feel(actInput(st.current, {k: 'up', p, t: e.timeStamp}), 'touch', p) }} />
      <div className={css.lgSprayMeters} aria-hidden="true">
        <span className={css.lgSprayMeter}><i style={{inlineSize: `${Math.round(meter * 100)}%`}} />{w(`story.act.${act}.meter`)}</span>
        <span />
        <span />
      </div>
      <div className={css.lgSprayBtns}>
        {canAgain
          ? <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="act-again" onClick={again}>{w('story.act.again')}</button>
          : <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="act-tap" disabled={done} onClick={() => { juiceTouch(juice.current, {x: 0.5, y: 0.5}); feel(actTap(st.current), 'touch', null) }}>{w(`story.act.${act}.tap`)}</button>}
        <button type="button" className={css.lgBtn + ' min-h-tap'} data-primary={done} data-life="act-done" onClick={() => onDone(actResult(st.current))}>{w(done ? 'story.act.carry-on' : 'story.act.leave')}</button>
      </div>
    </section>
  )
}

type Ink = {bg: string; b2: string; b3: string; cream: string; dim: string; accent: string; line: string}
/** the scene of each act, drawn from the state (shapes only, no letters except the timetable's own times) */
function draw(g: CanvasRenderingContext2D, W: number, H: number, s: ActState, ink: Ink, now: number, fx: Fx) {
  g.globalAlpha = 1; g.fillStyle = ink.bg; g.fillRect(-20, -20, W + 40, H + 40)
  // an act registered in its own file draws itself (acts/registry.ts)
  if (isExtra(s)) { extraDef(s.act)?.draw(g, W, H, s, ink, now, fx); return }
  const X = (x: number) => x * W, Y = (y: number) => y * H
  const dot = (p: Pt, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2); g.fill() }
  const sq = (p: Pt, fn: () => void) => squashed(g, X(p.x), Y(p.y), fx.at && Math.hypot(fx.at.x - p.x, fx.at.y - p.y) < 0.2 ? fx.pop : 0, fx.reduced, fn)
  switch (s.act) {
    case 'radio-dial': {
      // the aerial (up to its height), the set, the dial band with its needle, and the hiss as snow that thins with the signal
      const top = RADIO.dialBand * (1 - s.aerial)
      g.strokeStyle = s.mumHolds ? ink.accent : ink.cream; g.lineWidth = 6; g.beginPath(); g.moveTo(X(0.5), Y(RADIO.dialBand)); g.lineTo(X(0.62), Y(Math.max(0.04, top))); g.stroke()
      dot({x: 0.62, y: Math.max(0.04, top)}, 7, s.mumHolds ? ink.accent : ink.cream)
      g.fillStyle = ink.b2; g.fillRect(X(0.08), Y(RADIO.dialBand), X(0.84), Y(0.3))
      g.fillStyle = ink.b3; g.fillRect(X(0.12), Y(RADIO.dialBand + 0.08), X(0.76), Y(0.12))
      for (let i = 0; i <= 20; i++) { g.fillStyle = ink.dim; g.fillRect(X(0.12 + i * 0.038), Y(RADIO.dialBand + 0.08), 2, Y(i % 5 ? 0.03 : 0.06)) }
      const needle = {x: 0.12 + s.dial * 0.76, y: RADIO.dialBand + 0.14}
      sq(needle, () => { g.fillStyle = ink.accent; g.fillRect(X(needle.x) - 3, Y(RADIO.dialBand + 0.06), 6, Y(0.16)) })
      g.globalAlpha = Math.max(0, 0.75 - s.signal)
      for (let i = 0; i < 180; i++) { const k = (i * 7919 + Math.floor(now * 30) * 104729) % 9973; dot({x: (k % 997) / 997, y: ((k * 31) % 991) / 991 * RADIO.dialBand}, 1.6, ink.dim) }
      g.globalAlpha = 1
      // the voice: a wave across the top that steadies as the signal clears; the hold fills a ring (two beats)
      g.strokeStyle = ink.cream; g.lineWidth = 3; g.globalAlpha = 0.3 + 0.7 * s.signal; g.beginPath()
      for (let i = 0; i <= 40; i++) { const x = 0.06 + i * 0.022, n = Math.sin(i * 1.7 + now * 23) * (1 - s.signal) * 0.05, v = Math.sin(i * 0.6 + now * 9) * s.signal * 0.04; g[i ? 'lineTo' : 'moveTo'](X(x), Y(0.08 + n + v)) }
      g.stroke(); g.globalAlpha = 1
      if (s.signal >= RADIO.clearAt) { g.globalAlpha = 0.35; dot({x: 0.5, y: RADIO.dialBand + 0.15}, 60 + 20 * Math.sin(now * 6), ink.accent); g.globalAlpha = 1 }
      if (s.held > 0) { g.strokeStyle = ink.accent; g.lineWidth = 8; g.beginPath(); g.arc(X(0.85), Y(0.3), 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, s.held / RADIO.holdS)); g.stroke() }
      break
    }
    case 'first-touch': {
      g.fillStyle = ink.b2; g.fillRect(0, 0, W, H)
      g.strokeStyle = ink.line; g.lineWidth = 2; g.beginPath(); g.moveTo(0, Y(KICK.line)); g.lineTo(W, Y(KICK.line)); g.stroke()
      for (const p of KICK.posts) { g.fillStyle = ink.dim; g.fillRect(X(p) - 10, Y(KICK.line) - 6, 20, 12) }
      if (s.mode === 'shoot') dot({x: s.keeper, y: KICK.line + 0.04}, 14 + 2 * s.hits, ink.cream)
      else { g.globalAlpha = 0.35; dot({x: 0.5 + Math.sin(s.phase + 0.35) * 0.32, y: KICK.runnerY}, 8, ink.accent); g.globalAlpha = 1; dot(s.runner, 14, ink.accent) }
      // the ball stretches along its flight and leaves a short trail; at rest it squashes under the finger
      const sp = Math.hypot(s.vel.x, s.vel.y)
      if (s.moving) { for (let k = 1; k <= 4; k++) { g.globalAlpha = 0.18 * (5 - k); dot({x: s.ball.x - s.vel.x * 0.03 * k, y: s.ball.y - s.vel.y * 0.03 * k}, 9 - k, ink.cream) } g.globalAlpha = 1 }
      g.save(); g.translate(X(s.ball.x), Y(s.ball.y)); g.rotate(Math.atan2(s.vel.y, s.vel.x)); const k = fx.reduced ? 1 : 1 + Math.min(0.5, sp * 0.25); g.scale(k, 1 / k)
      const p = s.moving ? 0 : fx.pop; g.scale(1 + 0.3 * p, 1 - 0.25 * p)
      g.fillStyle = ink.cream; g.beginPath(); g.arc(0, 0, 10, 0, Math.PI * 2); g.fill(); g.restore()
      if (s.last && s.t - s.lastAt < 1.2) { const a = 1 - (s.t - s.lastAt) / 1.2; g.globalAlpha = 0.6 * a; dot({x: 0.5, y: 0.5}, 30 + 60 * (1 - a), s.last === 'miss' ? ink.dim : ink.accent); g.globalAlpha = 1 }
      for (let i = 0; i < KICK.tries; i++) dot({x: 0.06 + i * 0.05, y: 0.95}, 6, i < s.hits ? ink.accent : i < s.tries ? ink.dim : ink.line)
      break
    }
    case 'drawer-pull': {
      // the count: a pulse on two (its window narrows on a life that pulls clean); the drawer comes out as it gives
      const off = beatOff(s.t, DRAWER.beatS), on = off <= drawerWindow(s)
      g.fillStyle = ink.b2; g.fillRect(X(0.1), Y(0.2), X(0.8), Y(0.5))
      const out = (1 - s.stuck) * 0.25, handle = {x: 0.5, y: 0.445 + out}
      g.fillStyle = ink.b3; g.fillRect(X(0.18), Y(0.35 + out), X(0.64), Y(0.22))
      sq(handle, () => { g.fillStyle = ink.cream; g.fillRect(X(0.45), Y(0.43 + out), X(0.1), Y(0.03)) })
      g.globalAlpha = on ? 0.9 : 0.25; dot({x: 0.5, y: 0.1}, on ? 18 + 4 * Math.min(3, s.combo) : 10, ink.accent); g.globalAlpha = 1
      // the count's lead-in: a ring that closes onto the beat (anticipation)
      g.strokeStyle = ink.cream; g.lineWidth = 2; g.globalAlpha = 0.6; g.beginPath(); g.arc(X(0.5), Y(0.1), 18 + off * 90, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1
      for (let i = 0; i < Math.min(3, s.combo); i++) dot({x: 0.62 + i * 0.04, y: 0.1}, 5, ink.accent)
      if (s.done) { g.globalAlpha = 0.5 + 0.2 * Math.sin(now * 4); dot({x: 0.5, y: 0.75}, 22, ink.cream); g.globalAlpha = 1 }
      break
    }
    case 'coin-count': {
      g.fillStyle = ink.b3; g.fillRect(0, Y(COINS.sillY), W, Y(0.28))
      // the price card: six marks; the coins on the sill fill them; the gap stays open
      for (let i = 0; i < s.price; i++) { g.strokeStyle = ink.cream; g.lineWidth = 2; g.strokeRect(X(0.6 + i * 0.06), Y(0.06), X(0.05), Y(0.06)); if (i < onSill(s)) { g.fillStyle = ink.accent; g.fillRect(X(0.6 + i * 0.06) + 3, Y(0.06) + 3, X(0.05) - 6, Y(0.06) - 6) } }
      for (const c of s.coins) {
        const r = c.v === 2 ? 20 : c.washer ? 17 : 15, land = c.at !== undefined ? Math.max(0, 1 - (s.t - c.at) * 4) : 0
        const draw1 = () => { dot(c.p, r * (1 + 0.3 * land), c.onSill ? ink.cream : ink.dim); if (c.washer) dot(c.p, 6, ink.bg); else { g.strokeStyle = ink.b3; g.lineWidth = 2; g.beginPath(); g.arc(X(c.p.x), Y(c.p.y), r * 0.7, 0, Math.PI * 2); g.stroke() } }
        sq(c.p, draw1)
        // what it adds, floating up as it lands
        if (land > 0) { g.globalAlpha = land; g.fillStyle = ink.accent; g.font = `700 ${Math.round(H * 0.06)}px monospace`; g.textAlign = 'center'; g.fillText(String(c.v), X(c.p.x), Y(c.p.y - 0.1 - (1 - land) * 0.08)); g.globalAlpha = 1; g.textAlign = 'start' }
      }
      if (s.done && gapOf(s) > 0) { g.globalAlpha = 0.6 + 0.3 * Math.sin(now * 5); for (let i = onSill(s); i < s.price; i++) { g.fillStyle = ink.dim; g.fillRect(X(0.6 + i * 0.06) + 3, Y(0.06) + 3, X(0.05) - 6, Y(0.06) - 6) } g.globalAlpha = 1 }
      break
    }
    case 'packet-open': {
      if (!s.open) {
        g.fillStyle = ink.b2; g.fillRect(X(0.2), Y(0.25), X(0.6), Y(0.45))
        g.strokeStyle = ink.dim; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(X(0.2), Y(0.32)); g.lineTo(X(0.8), Y(0.32)); g.stroke(); g.setLineDash([])
        g.fillStyle = s.torn ? ink.dim : ink.accent; g.fillRect(X(0.2), Y(0.3), X(0.6 * s.seam), 4)
        // the flap lifts as the seam gives
        g.fillStyle = ink.b3; g.beginPath(); g.moveTo(X(0.2), Y(0.32)); g.lineTo(X(0.2 + 0.6 * s.seam), Y(0.32)); g.lineTo(X(0.2 + 0.6 * s.seam), Y(0.32 - 0.08 * s.seam)); g.closePath(); g.fill()
      } else {
        g.fillStyle = ink.b3; g.fillRect(0, Y(0.75), X(0.3), Y(0.2)); g.fillRect(X(0.7), Y(0.75), X(0.3), Y(0.2))
        const n = s.stickers.length
        s.stickers.forEach((k, j) => {
          const x = k.sorted === 'doubles' ? 0.08 + j * 0.04 : k.sorted === 'page' ? 0.75 + j * 0.04 : stickerX(j, n), y = k.sorted ? 0.85 : 0.45
          // a turn: the card flips edge-on and back (its width follows a cosine)
          const flip = k.at !== undefined ? Math.abs(Math.cos(Math.min(1, (s.t - k.at) * 3) * Math.PI)) : 1, wdt = 56 * (fx.reduced ? 1 : flip)
          sq({x, y}, () => {
            g.fillStyle = k.turned ? (k.double ? ink.dim : ink.cream) : ink.b2; g.fillRect(X(x) - wdt / 2, Y(y) - 38, wdt, 76); g.strokeStyle = ink.cream; g.lineWidth = 2; g.strokeRect(X(x) - wdt / 2, Y(y) - 38, wdt, 76)
            if (k.turned && !k.double) { g.fillStyle = ink.accent; g.fillRect(X(x) - wdt * 0.36, Y(y) - 30, wdt * 0.72, 12) }
          })
        })
      }
      break
    }
    case 'terrace-echo': {
      // the end's banner pulses on each clap of the call; his own claps light the answer row (ring on the beat, dim off it)
      const callLit = s.phase === 'call' && s.pattern.some(b => Math.abs(s.phaseT - b * ECHO.beatS) < 0.1)
      g.fillStyle = callLit ? ink.accent : ink.b2; g.fillRect(X(0.06), Y(0.12), X(0.88), Y(0.22))
      const span = Math.max(3, s.pattern[s.pattern.length - 1]! + 1)
      // the answer's playhead: a line that walks across the gap, so his clap can be read as early or late
      if (s.phase === 'answer') { g.fillStyle = ink.cream; g.globalAlpha = 0.6; g.fillRect(X(0.15 + (s.phaseT / ECHO.beatS / span) * 0.7) - 1, Y(0.5), 3, Y(0.2)); g.globalAlpha = 1 }
      s.pattern.forEach(b => dot({x: 0.15 + (b / span) * 0.7, y: 0.6}, 10, ink.line))
      s.answers.forEach(a => { const on = s.pattern.some(b => Math.abs(a - b * ECHO.beatS) <= ECHO.window); dot({x: 0.15 + (a / ECHO.beatS / span) * 0.7, y: 0.6}, on ? 9 : 6, on ? ink.accent : ink.dim) })
      for (let i = 0; i < s.rounds; i++) dot({x: 0.06 + i * 0.05, y: 0.95}, 6, i < s.inTime ? ink.accent : i < s.round ? ink.dim : ink.line)
      if (s.phase === 'answer') { g.globalAlpha = 0.3; dot({x: 0.5, y: 0.6}, 50, ink.cream); g.globalAlpha = 1 }
      break
    }
    case 'last-bus': {
      const n = s.rows.length, rowH = 0.75 / n, now0 = boardNow(s)
      g.fillStyle = ink.b2; g.fillRect(X(0.15), Y(0.12), X(0.7), Y(0.8))
      g.font = `${Math.round(H * rowH * 0.5)}px monospace`; g.textBaseline = 'middle'
      const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      s.rows.forEach((m, i) => {
        const y = 0.15 + i * rowH + rowH / 2
        if (s.finger === i) { g.fillStyle = ink.b3; g.fillRect(X(0.15), Y(y - rowH / 2), X(0.7), Y(rowH)) }
        g.fillStyle = m < now0 || s.cancelled === i ? ink.dim : ink.cream
        g.fillText(hhmm(m), X(0.22), Y(y))
        if (s.cancelled === i) { g.fillStyle = ink.accent; g.fillRect(X(0.2), Y(y) - 2, X(0.5), 4) }
      })
      // now: a line across the board, and the station clock in the corner, walking on
      const nowRow = s.rows.findIndex(m => m > now0)
      g.fillStyle = ink.accent; g.fillRect(X(0.15), Y(0.15 + Math.max(0, nowRow) * rowH) - 2, X(0.7), 4)
      g.font = `700 ${Math.round(H * 0.045)}px monospace`; g.fillStyle = ink.accent; g.fillText(hhmm(now0), X(0.62), Y(0.07))
      // the bus pulls in when he reads it right
      if (s.doneAt !== null && s.picked === lastLeft(s)) { const k = Math.min(1, (s.t - s.doneAt) * 1.2); g.fillStyle = ink.accent; g.fillRect(X(-0.4 + 0.9 * k), Y(0.86), X(0.36), Y(0.1)); dot({x: -0.33 + 0.9 * k, y: 0.97}, 8, ink.cream); dot({x: -0.1 + 0.9 * k, y: 0.97}, 8, ink.cream) }
      break
    }
  }
}
