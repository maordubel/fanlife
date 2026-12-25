'use client'
/**
 * LIFE · CINEMA — plays the cuts of the cinema layer (lib/life/hood/cinema) over the game, the narrator's voice under
 * them, and the documentary inset in the corner. No video file: every picture is the live one (rule life-films-live).
 * Three channels so nothing queues behind a voice: MAIN (meet, chapter, act, road, stage, flash), VO (the narrator's
 * lower third) and HEAD (the inset). Nothing here takes the controls but the inset's close.
 * Rule: life-cinema-layer. Words: CINEMA_WORDS (hood words).
 */
import {useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef} from 'react'
import {GateTicket, KeepObject} from './KeepObject'
import {useHoldLane} from './card/bus'
import css from './cinema.module.css'
import {voicePlay, voiceStop} from '../voicePipe'
import {CUT_CUE, cutMs, GATE, GATE_BEATS, gateWords, VOICE_MANIFEST, voiceUrl, type CinemaCut} from '@/lib/life/hood/cinema'

export type CinemaHandle = {
  /** queue a cut (null is ignored) */
  push: (c: CinemaCut | null) => void
  /** play these cuts in order, then `then` (a beat the host waits on: the gate, the clock); with none, `then` at once */
  beat: (cuts: readonly CinemaCut[], then: () => void) => void
  /** drop everything (a new life, leaving the game) */
  clear: () => void
  /** a talk or a game is opening: the titles over it go, on the glass and waiting. A beat the host waits on stays */
  settle: () => void
  /** how long the title of an act still has the glass, in ms (0: none; one still waiting for its turn never ends by itself) */
  titled: () => number
  /** he opened a talk or a game himself under the act's title: the title and its voice give way */
  untitle: () => void
  /** stop the voice at once: the film narrator (useVoice) is about to speak, and one voice speaks at a time */
  hush: () => void
}
type Props = {
  w: (k: string, extra?: Record<string, string>) => string
  /** the person's name as the street says it */
  names: Readonly<Record<string, string>>
  /** a portrait of the person today (Flow or THE WORKER plate), or null */
  face: (who: string) => string | null
  /** sound: a cue by name, and whether sound is on */
  cue: (name: string) => void
  soundOn: () => boolean
  /** the voices switch in Settings (save.ts `voices`): off, the layer still shows its cuts but speaks nothing */
  voicesOn: () => boolean
  /** kept for callers: one voice at a time is now the voice pipeline's rule (voicePipe.ts), so this is not called */
  onSpeak?: () => void
  /** the score comes back up when the layer is cleared (a voice ducks it through the voice pipeline) */
  duck: (on: boolean) => void
  reduced: boolean
  /** the street's year: how the ticket at the gate was made */
  year?: number | null
}

type Shown = {cut: CinemaCut; ms: number}
const MAIN_KINDS = new Set(['meet', 'chapter', 'act', 'road', 'stage', 'flash', 'take', 'gate'])

export const CinemaLayer = forwardRef<CinemaHandle, Props>(function CinemaLayer({w, names, face, cue, soundOn, voicesOn, duck, reduced, year}, ref) {
  const [main, setMain] = useState<Shown | null>(null), [vo, setVo] = useState<Shown | null>(null), [head, setHead] = useState<Shown | null>(null)
  const q = useRef<CinemaCut[]>([]), busy = useRef(false), timers = useRef<number[]>([])
  const voiceMan = useRef<Record<string, number> | null>(null)
  const ext = useRef<'webm' | 'm4a'>('m4a')
  /** what runs when a cut is over (`beat`), and the gate beat's press: pressed once, by him or by the steward */
  const thenOf = useRef(new Map<string, () => void>()), [pressed, setPressed] = useState<string | null>(null), pressedRef = useRef<string | null>(null)

  useEffect(() => {
    try { ext.current = document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'm4a' } catch { /* m4a */ }
    const get = (u: string) => fetch(u, {cache: 'force-cache'}).then(r => (r.ok ? r.json() : null)).catch(() => null)
    void get(VOICE_MANIFEST).then(m => { voiceMan.current = m ?? {} })
    const ts = timers.current
    return () => { ts.forEach(t => window.clearTimeout(t)); voiceStop('line') }
  }, [])

  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(fn, ms); timers.current.push(t) }
  /** the voice of a line, if it was made: its length in seconds, and it starts playing */
  const speak = useCallback((id: string | null): number | null => {
    if (!id || !soundOn() || !voicesOn()) return null
    const sec = voiceMan.current?.[id]
    if (!sec) return null
    // one voice at a time (voicePipe.ts): a line cuts a line, waits a moment behind the narrator, ducks the score itself
    const d = voicePlay({id: `cinema:${id}`, kind: 'line', url: voiceUrl(id, ext.current), volume: 1})
    return d === 'drop' ? null : sec
  }, [soundOn, voicesOn])

  const next = useCallback(() => {
    const c = q.current.shift()
    shown.current = c ?? null
    if (!c) { busy.current = false; setMain(null); return }
    busy.current = true
    // the gate: one verb, the press lands in the frame after it; unpressed, the steward does it at `autoAt` (never a wait)
    if (c.k === 'gate') {
      const b = GATE_BEATS[c.phase], ms = reduced ? GATE.reducedMs : GATE.ms
      let over = false
      const end = () => { if (over) return; over = true; const f = thenOf.current.get(c.id); thenOf.current.delete(c.id); next(); f?.() }
      const press = () => { if (pressedRef.current === c.id) return; pressedRef.current = c.id; setPressed(c.id); b.press.forEach(([at, name], i) => later(() => cue(c.cry && i === b.press.length - 1 ? c.cry : name), at)); later(end, GATE.hold) }
      pressRef.current = press; pressedRef.current = null; setPressed(null); cue(b.bed)
      setMain({cut: c, ms}); later(press, Math.round(ms * GATE.autoAt)); later(end, ms)
      return
    }
    const voiceSec = c.k === 'stage' ? speak(c.voice) : null
    if (c.k === 'act') cue(CUT_CUE[c.family][c.dir])
    if (c.k === 'meet' || c.k === 'flash') cue('flash')
    if (c.k === 'chapter' || c.k === 'road' || c.k === 'take') cue('page')
    const ms = reduced ? Math.max(1800, cutMs(c, voiceSec)) : cutMs(c, voiceSec)
    setMain({cut: c, ms}); titleEnd.current = performance.now() + ms
    // (a title that was settled away has no clock left: it must not end the one after it)
    later(() => { if (shown.current?.id !== c.id) return; const f = thenOf.current.get(c.id); thenOf.current.delete(c.id); next(); f?.() }, ms)
  }, [cue, reduced, speak])
  const pressRef = useRef<(() => void) | null>(null)
  const shown = useRef<CinemaCut | null>(null), titleEnd = useRef(0)

  const push = useCallback((c: CinemaCut | null) => {
    if (!c) return
    if (c.k === 'vo') {
      const sec = speak(c.voice), ms = cutMs(c, sec)
      setVo({cut: c, ms}); later(() => setVo(v => (v?.cut.id === c.id ? null : v)), ms); return
    }
    if (c.k === 'head') {
      const sec = speak(c.voice), ms = cutMs(c, sec)
      setVo(null); setHead({cut: c, ms}); later(() => setHead(v => (v?.cut.id === c.id ? null : v)), ms); return
    }
    if (!MAIN_KINDS.has(c.k)) return
    // an act's cut is the moment itself: it never waits behind a title
    if (c.k === 'act') q.current.unshift(c); else q.current.push(c)
    if (!busy.current) next()
  }, [next, speak])

  /** a beat the host waits on: its cuts in order, then `then` (the last cut carries it) */
  const beat = useCallback((cuts: readonly CinemaCut[], then: () => void) => {
    const main = cuts.filter(c => MAIN_KINDS.has(c.k))
    if (!main.length) { then(); return }
    thenOf.current.set(main[main.length - 1]!.id, then)
    q.current.push(...main)
    if (!busy.current) next()
  }, [next])

  const settle = useCallback(() => {
    const held = (c: CinemaCut) => c.k === 'gate' || c.k === 'stage' || thenOf.current.has(c.id)
    q.current = q.current.filter(held)
    if (shown.current && !held(shown.current)) next()
  }, [next])

  const titled = useCallback(() => q.current.some(c => c.k === 'stage') ? Infinity : shown.current?.k === 'stage' ? Math.max(0, titleEnd.current - performance.now()) : 0, [])
  const untitle = useCallback(() => {
    const was = shown.current?.k === 'stage'
    q.current = q.current.filter(c => c.k !== 'stage')
    if (was) { voiceStop('line'); next() }
  }, [next])

  useImperativeHandle(ref, () => ({push, beat, clear: () => { q.current = []; thenOf.current.clear(); busy.current = false; shown.current = null; setMain(null); setVo(null); setHead(null); voiceStop('line'); duck(false) }, settle, titled, untitle, hush: () => voiceStop('line')}), [push, beat, settle, titled, untitle, duck])

  const style = (ms: number) => ({['--cn-ms' as string]: `${ms}ms`})
  const m = main?.cut
  // what he is given at the gate is shown when the gate's own beat has gone (the banner lay half dark under it)
  useHoldLane(m?.k === 'gate')
  return (
    <div className={css.cnLayer} data-life="hood-cinema" aria-live="polite">
      {m?.k === 'meet' && main && (<>
        <div className={css.cnFreeze} style={style(main.ms)} />
        <p className={css.cnMeet} style={style(main.ms)} data-life="cinema-meet"><b>{names[m.who] ?? w(`hood.who.${m.who}`)}</b><span>{w(`cinema.meet.${m.who}`)}</span><small>{w('cinema.meet.later')}</small></p>
      </>)}
      {m?.k === 'chapter' && main && (
        <div className={css.cnBars} style={{...style(main.ms), position: 'absolute', inset: 0}}>
          <p className={css.cnChapter} style={style(main.ms)} data-life="cinema-chapter"><small>{w('cinema.chapter', {n: String(m.n)})}</small><i>{w('cinema.chapter.story')}</i><b>{w(`story.m.${m.mission}.title`)}</b></p>
        </div>
      )}
      {m?.k === 'act' && main && <div className={css.cnAct} data-family={m.family} style={style(main.ms)} data-life="cinema-act"><b>{w(`cinema.family.${m.family}.${m.dir}`)}</b></div>}
      {m?.k === 'take' && main && <p className={css.cnTake} style={style(main.ms)} data-life="cinema-take"><small>{m.kicker ?? w('cinema.take')}</small><b>{w(`story.m.${m.mission}.title`)}</b></p>}
      {m?.k === 'gate' && main && (() => { const gw = gateWords(m.phase, m.half, m.gate), gv = m.gate ? {gate: m.gate} : undefined, done = pressed === m.id
        return (
          <div className={css.cnGate} data-phase={m.phase} data-done={done ? '' : undefined} style={style(main.ms)} data-life="cinema-gate">
            <small>{w(gw.kicker, gv)}</small>
            {m.phase === 'in' || m.phase === 'late' ? <div aria-hidden="true"><GateTicket key={String(done)} torn={done} late={m.phase === 'late'} year={year} /></div> : <div className={css.cnGateThing} aria-hidden="true"><i /><i /></div>}
            <p>{w(done ? gw.done : gw.line, gv)}</p>
            {!done && <button type="button" className="min-h-tap" data-verb={GATE_BEATS[m.phase].verb} onClick={() => pressRef.current?.()}>{w(gw.verb)}</button>}
          </div>
        ) })()}
      {m?.k === 'road' && main && <p className={css.cnRoad} data-thing={m.thing ? 'true' : undefined} style={style(main.ms)} data-life="cinema-road">{m.thing && <KeepObject art={m.thing.art} id={m.thing.id} size="s" />}<span><small>{w('cinema.road')}</small><b>{m.road}</b></span></p>}
      {m?.k === 'stage' && main && (
        <div className={css.cnBars} style={{...style(main.ms), position: 'absolute', inset: 0}}>
          <div className={css.cnStage} style={style(main.ms)} data-life="cinema-stage"><small>{w('cinema.act.n', {n: String(m.n)})}</small><b>{w(`cinema.stage.${m.stage}.title`)}</b><p>{m.text}</p></div>
        </div>
      )}
      {m?.k === 'flash' && main && (
        <div className={css.cnFlash} style={style(main.ms)} data-life="cinema-flash" onClick={() => { q.current = q.current.filter(x => x.k !== 'flash'); setMain(null); busy.current = false; next() }}>
          {[0, 1, 2, 3, 4, 5].map(i => <span key={i} style={{animationDelay: `${0.15 + i * 0.52}s`}}>{w(`cinema.flash.${i}`)}</span>)}
          <p style={{animationDelay: '3.3s'}}>{w(m.set === 'cold' ? 'cinema.flash.vo' : 'cinema.flash.back')}</p>
        </div>
      )}
      {vo && vo.cut.k === 'vo' && !vo.cut.quiet && <p key={vo.cut.id} className={css.cnVo} style={style(vo.ms)} data-life="cinema-vo"><small>{w('cinema.vo')}</small>{vo.cut.text}</p>}
      {head && head.cut.k === 'head' && (() => { const h = head.cut as Extract<CinemaCut, {k: 'head'}>, pic = face(h.who), name = names[h.who] ?? w(`hood.who.${h.who}`)
        return (
          <figure key={h.id} className={css.cnHead} style={style(head.ms)} data-life="cinema-head">
            <HeadFace src={pic} initial={name.slice(0, 1)} />
            <figcaption><small>{w('cinema.today')}</small><em>{w(`cinema.where.${h.who}`, {who: name})}</em><q>{h.text}</q></figcaption>
            <button type="button" className="min-h-tap min-w-tap" aria-label={w('cinema.skip')} onClick={() => { setHead(null); voiceStop('line') }}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
          </figure>
        ) })()}
    </div>
  )
})

/** the person filmed today: their portrait, or a plain frame when there is none or it does not load */
function HeadFace({src, initial}: {src?: string | null; initial: string}) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <span className={css.cnFace} aria-hidden="true">{initial}</span>
  return <img src={src} alt="" decoding="async" onError={() => setBad(true)} />
}
