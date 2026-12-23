'use client'
/**
 * LIFE · the hood — U14 THE TERRACE and U15 THE CONCOURSE, in the world (GOLD 20_SCREENS): no modal, the street goes on
 * behind. The terrace bar is the crowd below him in three sections, the drum between them, and three actions with the
 * bible's labels (Join chant / Keep beat / Switch section; Q/E/R on a keyboard, tap and swipe on a phone). The concourse
 * strip is the enamel sign, the clock as it is known, and Look / Meet / Enter stand. Logic: `lib/life/hood/terrace.ts`,
 * `lib/life/hood/concourse.ts`. No words in code.
 */
import type React from 'react'
import {useEffect, useRef, useState} from 'react'
import {beatPhase, joinChant, keepBeat, leaveTerrace, newTerrace, stepTerrace, switchSection, terraceSay, TERRACE, unity, type Terrace} from '@/lib/life/hood/terrace'
import type {ConcourseView} from '@/lib/life/hood/concourse'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {BeatLine, Key, kitPanel, SectionShare, UnityRing} from './kit/Kit'
import css from './stand.module.css'

type W = (k: string, v?: Record<string, string>) => string

export function TerraceBar({w, seed, assist, reduced, paused, onEnd, onCue, voice, onPulse}: {onPulse?: (section: number, level: number) => void; w: W; /** how together the end is singing now (0 when he has not joined): the crowd in the picture moves with it */ voice?: {current: number}; seed: number; assist: boolean; reduced: boolean; /** a sheet is up over the street: the drum waits (the bible: a challenge runs only while visible) */ paused: boolean; onEnd: (s: Terrace) => void; onCue?: (k: 'beat' | 'hit' | 'miss' | 'join') => void}) {
  const st = useRef<Terrace>(newTerrace({seed, assist})), [, tick] = useState(0), [flash, setFlash] = useState<'hit' | 'miss' | null>(null)
  const ended = useRef(false), end = useRef(onEnd); end.current = onEnd
  const press = useRef<{x: number} | null>(null)
  useEffect(() => {
    let raf = 0, prev = performance.now(), beats = st.current.beats
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now
      if (!paused) { stepTerrace(st.current, dt); if (st.current.beats !== beats) { beats = st.current.beats; onCue?.('beat') } tick(n => (n + 1) % 1e6) }
      if (voice) voice.current = st.current.joined && !st.current.done ? unity(st.current) : 0
      if (st.current.done === 'full' && !ended.current) { ended.current = true; end.current(st.current) }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [paused]) // eslint-disable-line react-hooks/exhaustive-deps
  // he walks off the walkway (the bar goes): a song started is kept as sung, one never started as nothing
  useEffect(() => { const t = st.current; return () => { if (voice) voice.current = 0; if (!ended.current) { ended.current = true; end.current(leaveTerrace(t)) } } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const join = () => { joinChant(st.current); onPulse?.(st.current.target, .75); onCue?.('join'); tick(n => n + 1) }
  const beat = () => { const r = keepBeat(st.current); if (r) { if (r === 'hit') onPulse?.(st.current.target, 1); setFlash(r); onCue?.(r); window.setTimeout(() => setFlash(null), 160) } }
  const turn = (d: 1 | -1) => { switchSection(st.current, d); tick(n => n + 1) }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (paused || e.repeat || e.target instanceof HTMLInputElement) return
      const k = e.key.toLowerCase()
      // once the song is on, E is the beat, not the street's Interact (captured before the street hears it)
      if (k === 'q') { e.preventDefault(); join() } else if (k === 'e' && st.current.joined && !st.current.done) { e.preventDefault(); e.stopImmediatePropagation(); beat() } else if (k === 'r' || k === 'arrowright') { e.preventDefault(); turn(1) } else if (k === 'arrowleft') { e.preventDefault(); turn(-1) }
    }
    window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const s = st.current, line = terraceSay(s)
  return (
    <section className={css.terrace} dir={langDir(screenLang())} aria-label={w('hood.terrace.title')} data-life="hood-terrace" data-joined={s.joined} hidden={paused} data-done={s.done ?? undefined} data-flash={flash ?? undefined}>
      {/* over the stand: what each section gives him. A tap or a swipe turns him to it */}
      <div className={css.shares} data-life="hood-terrace-shares" onPointerDown={e => { press.current = {x: e.clientX} }}
        onPointerUp={e => { const p = press.current; press.current = null; if (p && Math.abs(e.clientX - p.x) > 36) turn(e.clientX > p.x ? 1 : -1) }}>
        {s.sections.map((x, k) => <SectionShare key={k} name={w(`hood.terrace.side.${k}`)} share={x.coh} low={x.coh < 0.45} on={s.target === k}
          label={w('hood.terrace.section', {n: w(`hood.terrace.side.${k}`), pct: String(Math.round(x.coh * 100))})} onClick={() => { while (st.current.target !== k) switchSection(st.current, 1); tick(n => n + 1) }} />)}
      </div>
      {/* at his feet: the line somebody shouts, the drum's four beats, the three keys; the crowd as one at the end */}
      <div className={css.lead}>
        <p className={css.caption} aria-live="polite">{!s.joined ? w('hood.terrace.first') : line ? w(line) : s.free ? w('hood.terrace.free') : ''}</p>
        <BeatLine at={reduced ? (s.beats % 4 + .5) / 4 : ((s.beats % 4) + beatPhase(s) + .5) % 4 / 4} zone={2 * (assist ? TERRACE.tolAssist : TERRACE.tol) * s.bpm / 60} flash={flash} />
        <div className={css.acts}>
          <button type="button" className={kitPanel + ' ' + css.btn + ' min-h-tap'} data-life="hood-terrace-join" data-on={s.joined} data-next={!s.joined} onClick={join}><Key>{w('hood.terrace.key.join')}</Key>{w('hood.terrace.join')}</button>
          <button type="button" className={kitPanel + ' ' + css.btn + ' min-h-tap'} data-life="hood-terrace-beat" data-next={s.joined && !s.free} disabled={!s.joined || !!s.free || !!s.done} onPointerDown={e => { e.preventDefault(); beat() }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); beat() } }}><Key>{w('hood.terrace.key.beat')}</Key>{w('hood.terrace.beat')}</button>
          <button type="button" className={kitPanel + ' ' + css.btn + ' min-h-tap'} data-life="hood-terrace-switch" disabled={!!s.done} onClick={() => turn(1)}><Key>{w('hood.terrace.key.switch')}</Key>{w('hood.terrace.switch')}</button>
        </div>
      </div>
      <div className={css.one}><UnityRing share={unity(s)} low={unity(s) < 0.45} label={w('hood.terrace.one')} /></div>
    </section>
  )
}

/** U15 · the concourse under the stand: look, meet whoever came with him, go up to the walkway. Which stand it is was
 *  settled in the street, at the gate he walked through (standRoute.ts, rule life-stand-gates): nothing here chooses it. */
export function ConcourseBar({w, view, companion, onMeet, onEnter, looked, onLook}: {w: W; view: ConcourseView; /** the companion's name as the life calls them */ companion: string | null; looked: boolean; onLook: () => void; onMeet: () => void; onEnter: () => void}) {
  return (
    <section className={css.conc} aria-label={w('hood.concourse.title')} data-life="hood-concourse">
      <div className={css.sign} data-open={looked} data-phase={view.phase}>
        <span className={css.arrow} aria-hidden="true" />
        <b>{w(view.sign)}</b>
        <small>{w(view.time.key, view.time.vars)}</small>
        {looked && <em>{w(view.enter.key)}</em>}
      </div>
      <div className={css.acts}>
        <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-concourse-look" aria-pressed={looked} onClick={onLook}>{w('hood.concourse.look')}</button>
        <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-concourse-meet" disabled={view.meet.can !== 'here'} onClick={onMeet} title={w(view.meet.key, {who: companion ?? ''})}>{w('hood.concourse.meet')}</button>
        <button type="button" className={css.btn + ' ' + css.main + ' min-h-tap'} data-life="hood-concourse-enter" disabled={!view.enter.can} onClick={onEnter}>{w('hood.concourse.enter')}</button>
      </div>
      {view.meet.can !== 'here' && <p className={css.caption}>{w(view.meet.key, {who: companion ?? ''})}</p>}
    </section>
  )
}

/** U16 · the local pitch (to two, courtGame.ts): Pass (a give-and-go, once a chance), Shoot, and the stick that moves him */
export function PitchBar({w, onPass, onShoot, canPass}: {w: W; canPass: boolean; onPass: () => void; onShoot: () => void}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (!e.repeat && e.key.toLowerCase() === 'q') { e.preventDefault(); onPass() } }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [onPass])
  return (
    <section className={css.pitch} aria-label={w('hood.pitch.title')} data-life="hood-pitch">
      <p className={css.move} data-life="hood-pitch-move"><span aria-hidden="true" className={css.stick} />{w('hood.pitch.move')}<small>{w('hood.pitch.move.how')}</small></p>
      <p className={css.caption} data-life="hood-pitch-first">{w('hood.pitch.first')}</p>
      <div className={css.acts} data-two="true">
        <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-pitch-pass" disabled={!canPass} onClick={onPass}><Key>{w('hood.terrace.key.join')}</Key>{w('hood.pitch.pass')}</button>
        <button type="button" className={css.btn + ' ' + css.main + ' min-h-tap'} data-life="hood-pitch-shoot" onClick={onShoot}><Key>{w('hood.terrace.key.beat')}</Key>{w('hood.pitch.shoot')}</button>
      </div>
    </section>
  )
}
