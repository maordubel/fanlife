'use client'
/**
 * LIFE · the game — THE ACTS (`lib/life/hood/acts/acts.ts`): the book's activities played as the real thing on touch.
 * One card for all of them: the goal on top, the scene on a canvas his finger works on, a meter that shows what the sound
 * says, a TAP button that plays it with no steady hand, an in-scene hint after a stall, and Done when the act is over.
 * Colours are the card's own tokens; the act's palette is read from them, never written here.
 */
import {useEffect, useRef, useState} from 'react'
import {HINT_AFTER_S, KICK, COINS, ECHO, RADIO, actDone, actInput, actMeter, actResult, actStep, actTap, actWords, gapOf, newAct, onSill, beatOff, DRAWER, type ActCue, type ActResult, type ActState, type Pt} from '@/lib/life/hood/acts/acts'
import {actSound} from '@/lib/life/hood/acts/cue'
import {extraDef, isExtra} from '@/lib/life/hood/acts/registry'
import type {ActId} from '@/lib/life/hood/story/script/types'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

export function ActCard({w, act, seed, mode, v, onDone}: {w: W; act: ActId; seed: number; mode?: 'pass' | 'shoot'; /** a card act's variant (`acts/card-ids.ts`) */ v?: string; onDone: (r: ActResult) => void}) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLElement>(null)
  const st = useRef<ActState>(newAct(act, {seed, mode, v})), idle = useRef(0)
  const [, setTick] = useState(0), [hint, setHint] = useState(false)
  const feel = (evs: ActCue[]) => { if (evs.length) { idle.current = 0; setHint(false); actSound(evs) } }

  useEffect(() => {
    let raf = 0, prev = performance.now()
    const tok = (n: string) => getComputedStyle(box.current!).getPropertyValue(n).trim()
    const ink = {bg: tok('--lg-navy'), b2: tok('--lg-navy-2'), b3: tok('--lg-navy-3'), cream: tok('--lg-cream'), dim: tok('--lg-cream-dim'), accent: tok('--lg-accent'), line: tok('--lg-line')}
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now
      feel(actStep(st.current, dt))
      idle.current += dt
      if (idle.current > HINT_AFTER_S) setHint(true)
      const c = cv.current
      if (c) draw(c.getContext('2d')!, c.width, c.height, st.current, ink, now / 1000)
      setTick(t => (t + 1) % 1e6)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const at = (e: React.PointerEvent): Pt => { const r = cv.current!.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height} }
  const s = st.current, words = actWords(s), done = actDone(s), meter = actMeter(s)
  return (
    <section ref={box} className={css.lgScreen + ' ' + css.lgSpray + ' ' + css.lgAct} data-solid="true" aria-label={w(`story.act.${act}.title`)} data-life="hood-act" data-act={act} data-done={done}>
      <div className={css.lgSprayTop}>
        <p className={css.lgKicker}>{w(`story.act.${act}.title`)}</p>
        <h1 className={css.lgSprayGoal}>{w(done ? 'story.act.done' : words.goal)}</h1>
        <p className={css.lgSprayHint} data-life="act-hint" aria-live="polite">{hint && !done ? w(words.hint) : w(`story.act.${act}.how`)}</p>
      </div>
      <canvas ref={cv} width={640} height={480} className={css.lgActScene} role="img" aria-label={w(`story.act.${act}.scene`)}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); feel(actInput(st.current, {k: 'down', p: at(e), t: e.timeStamp})) }}
        onPointerMove={e => { if (e.buttons) feel(actInput(st.current, {k: 'move', p: at(e), t: e.timeStamp})) }}
        onPointerUp={e => feel(actInput(st.current, {k: 'up', p: at(e), t: e.timeStamp}))} />
      <div className={css.lgSprayMeters} aria-hidden="true">
        <span className={css.lgSprayMeter}><i style={{inlineSize: `${Math.round(meter * 100)}%`}} />{w(`story.act.${act}.meter`)}</span>
        <span />
        <span />
      </div>
      <div className={css.lgSprayBtns}>
        <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="act-tap" disabled={done} onClick={() => feel(actTap(st.current))}>{w(`story.act.${act}.tap`)}</button>
        <button type="button" className={css.lgBtn + ' min-h-tap'} data-primary={done} data-life="act-done" onClick={() => onDone(actResult(st.current))}>{w(done ? 'story.act.carry-on' : 'story.act.leave')}</button>
      </div>
    </section>
  )
}

type Ink = {bg: string; b2: string; b3: string; cream: string; dim: string; accent: string; line: string}
/** the scene of each act, drawn from the state (shapes only, no letters except the timetable's own times) */
function draw(g: CanvasRenderingContext2D, W: number, H: number, s: ActState, ink: Ink, now: number) {
  g.globalAlpha = 1; g.fillStyle = ink.bg; g.fillRect(0, 0, W, H)
  // an act registered in its own file draws itself (acts/registry.ts)
  if (isExtra(s)) { extraDef(s.act)?.draw(g, W, H, s, ink, now); return }
  const X = (x: number) => x * W, Y = (y: number) => y * H
  const dot = (p: Pt, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2); g.fill() }
  switch (s.act) {
    case 'radio-dial': {
      // the aerial (up to its height), the set, the dial band with its needle, and the hiss as snow that thins with the signal
      const top = RADIO.dialBand * (1 - s.aerial)
      g.strokeStyle = s.mumHolds ? ink.accent : ink.cream; g.lineWidth = 6; g.beginPath(); g.moveTo(X(0.5), Y(RADIO.dialBand)); g.lineTo(X(0.62), Y(Math.max(0.04, top))); g.stroke()
      g.fillStyle = ink.b2; g.fillRect(X(0.08), Y(RADIO.dialBand), X(0.84), Y(0.3))
      g.fillStyle = ink.b3; g.fillRect(X(0.12), Y(RADIO.dialBand + 0.08), X(0.76), Y(0.12))
      for (let i = 0; i <= 20; i++) { g.fillStyle = ink.dim; g.fillRect(X(0.12 + i * 0.038), Y(RADIO.dialBand + 0.08), 2, Y(i % 5 ? 0.03 : 0.06)) }
      g.fillStyle = ink.accent; g.fillRect(X(0.12 + s.dial * 0.76) - 2, Y(RADIO.dialBand + 0.06), 4, Y(0.16))
      g.globalAlpha = Math.max(0, 0.7 - s.signal)
      for (let i = 0; i < 160; i++) { const k = (i * 7919 + Math.floor(now * 30) * 104729) % 9973; dot({x: (k % 997) / 997, y: ((k * 31) % 991) / 991 * RADIO.dialBand}, 1.5, ink.dim) }
      g.globalAlpha = 1
      // the steady glow when the station holds (the visual twin of the voice coming through)
      if (s.signal >= RADIO.clearAt) { g.globalAlpha = 0.35; dot({x: 0.5, y: RADIO.dialBand + 0.15}, 60 + 20 * Math.sin(now * 6), ink.accent); g.globalAlpha = 1 }
      break
    }
    case 'first-touch': {
      g.fillStyle = ink.b2; g.fillRect(0, 0, W, H)
      g.strokeStyle = ink.line; g.lineWidth = 2; g.beginPath(); g.moveTo(0, Y(KICK.line)); g.lineTo(W, Y(KICK.line)); g.stroke()
      for (const p of KICK.posts) { g.fillStyle = ink.dim; g.fillRect(X(p) - 10, Y(KICK.line) - 6, 20, 12) }
      if (s.mode === 'shoot') dot({x: s.keeper, y: KICK.line + 0.04}, 14, ink.cream)
      else dot(s.runner, 14, ink.accent)
      dot(s.ball, 9, ink.cream)
      if (s.last) { g.globalAlpha = 0.5; dot({x: 0.5, y: 0.5}, 30 + 8 * Math.sin(now * 8), s.last === 'miss' ? ink.dim : ink.accent); g.globalAlpha = 1 }
      for (let i = 0; i < KICK.tries; i++) dot({x: 0.06 + i * 0.05, y: 0.95}, 6, i < s.tries ? ink.accent : ink.line)
      break
    }
    case 'drawer-pull': {
      // the count: a pulse on two; the drawer comes out as it gives
      const on = beatOff(s.t, DRAWER.beatS) <= DRAWER.window
      g.fillStyle = ink.b2; g.fillRect(X(0.1), Y(0.2), X(0.8), Y(0.5))
      g.fillStyle = ink.b3; g.fillRect(X(0.18), Y(0.35 + (1 - s.stuck) * 0.25), X(0.64), Y(0.22))
      g.fillStyle = ink.cream; g.fillRect(X(0.45), Y(0.43 + (1 - s.stuck) * 0.25), X(0.1), Y(0.03))
      g.globalAlpha = on ? 0.9 : 0.25; dot({x: 0.5, y: 0.1}, on ? 18 : 10, ink.accent); g.globalAlpha = 1
      if (s.done) { g.globalAlpha = 0.5 + 0.2 * Math.sin(now * 4); dot({x: 0.5, y: 0.75}, 22, ink.cream); g.globalAlpha = 1 }
      break
    }
    case 'coin-count': {
      g.fillStyle = ink.b3; g.fillRect(0, Y(COINS.sillY), W, Y(0.28))
      // the price card: six marks; the coins on the sill fill them; the gap stays open
      for (let i = 0; i < s.price; i++) { g.strokeStyle = ink.cream; g.lineWidth = 2; g.strokeRect(X(0.6 + i * 0.06), Y(0.06), X(0.05), Y(0.06)); if (i < onSill(s)) { g.fillStyle = ink.accent; g.fillRect(X(0.6 + i * 0.06) + 3, Y(0.06) + 3, X(0.05) - 6, Y(0.06) - 6) } }
      for (const c of s.coins) dot(c.p, c.v === 2 ? 20 : 15, c.onSill ? ink.cream : ink.dim)
      if (s.done && gapOf(s) > 0) { g.globalAlpha = 0.6 + 0.3 * Math.sin(now * 5); for (let i = onSill(s); i < s.price; i++) { g.fillStyle = ink.dim; g.fillRect(X(0.6 + i * 0.06) + 3, Y(0.06) + 3, X(0.05) - 6, Y(0.06) - 6) } g.globalAlpha = 1 }
      break
    }
    case 'packet-open': {
      if (!s.open) {
        g.fillStyle = ink.b2; g.fillRect(X(0.2), Y(0.25), X(0.6), Y(0.45))
        g.strokeStyle = ink.dim; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(X(0.2), Y(0.32)); g.lineTo(X(0.8), Y(0.32)); g.stroke(); g.setLineDash([])
        g.fillStyle = s.torn ? ink.dim : ink.accent; g.fillRect(X(0.2), Y(0.3), X(0.6 * s.seam), 4)
      } else {
        g.fillStyle = ink.b3; g.fillRect(0, Y(0.75), X(0.3), Y(0.2)); g.fillRect(X(0.7), Y(0.75), X(0.3), Y(0.2))
        s.stickers.forEach((k, j) => {
          const x = k.sorted === 'doubles' ? 0.08 + j * 0.05 : k.sorted === 'page' ? 0.75 + j * 0.05 : 0.2 + j * 0.2, y = k.sorted ? 0.85 : 0.45
          g.fillStyle = k.turned ? (k.double ? ink.dim : ink.cream) : ink.b2; g.fillRect(X(x) - 28, Y(y) - 38, 56, 76); g.strokeStyle = ink.cream; g.lineWidth = 2; g.strokeRect(X(x) - 28, Y(y) - 38, 56, 76)
          if (k.turned && !k.double) { g.fillStyle = ink.accent; g.fillRect(X(x) - 20, Y(y) - 30, 40, 12) }
        })
      }
      break
    }
    case 'terrace-echo': {
      // the end's banner pulses on each clap of the call; his own claps light the answer row
      const callLit = s.phase === 'call' && s.pattern.some(b => Math.abs(s.phaseT - b * ECHO.beatS) < 0.1)
      g.fillStyle = callLit ? ink.accent : ink.b2; g.fillRect(X(0.06), Y(0.12), X(0.88), Y(0.22))
      s.pattern.forEach(b => dot({x: 0.15 + (b / 3) * 0.7, y: 0.6}, 10, ink.line))
      s.answers.forEach(a => dot({x: 0.15 + (a / ECHO.beatS / 3) * 0.7, y: 0.6}, 7, ink.cream))
      for (let i = 0; i < ECHO.rounds; i++) dot({x: 0.06 + i * 0.05, y: 0.95}, 6, i < s.inTime ? ink.accent : ink.line)
      if (s.phase === 'answer') { g.globalAlpha = 0.3; dot({x: 0.5, y: 0.6}, 50, ink.cream); g.globalAlpha = 1 }
      break
    }
    case 'last-bus': {
      const n = s.rows.length, rowH = 0.75 / n
      g.fillStyle = ink.b2; g.fillRect(X(0.15), Y(0.12), X(0.7), Y(0.8))
      g.font = `${Math.round(H * rowH * 0.5)}px monospace`; g.textBaseline = 'middle'
      s.rows.forEach((m, i) => {
        const y = 0.15 + i * rowH + rowH / 2
        if (s.finger === i) { g.fillStyle = ink.b3; g.fillRect(X(0.15), Y(y - rowH / 2), X(0.7), Y(rowH)) }
        g.fillStyle = m < s.now ? ink.dim : ink.cream
        g.fillText(`${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, X(0.22), Y(y))
      })
      // now: a line across the board
      const nowRow = s.rows.findIndex(m => m > s.now)
      g.fillStyle = ink.accent; g.fillRect(X(0.15), Y(0.15 + nowRow * rowH) - 2, X(0.7), 4)
      break
    }
  }
}
