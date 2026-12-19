'use client'
/**
 * LIFE · CINEMA — plays the cuts of the cinema layer (lib/life/hood/cinema) over the game, the narrator's voice under
 * them, the documentary inset in the corner, and the reels (the video chat's transition films) when their files exist.
 * Three channels so nothing queues behind a voice: MAIN (meet, chapter, act, road, stage, flash), VO (the narrator's
 * lower third) and HEAD (the inset). Nothing here takes the controls but the inset's close and a reel's skip.
 * Rule: life-cinema-layer. Words: CINEMA_WORDS (hood words).
 */
import {useCallback, useEffect, useImperativeHandle, useRef, useState, forwardRef} from 'react'
import css from './cinema.module.css'
import {CUT_CUE, cutMs, GATE, GATE_BEATS, gateWords, reelReady, reelSrc, REEL_MANIFEST, REEL_SKIP_AFTER_MS, VOICE_MANIFEST, voiceUrl, type CinemaCut, type ReelManifest, type ReelSlot} from '@/lib/life/hood/cinema'

export type CinemaHandle = {
  /** queue a cut (null is ignored) */
  push: (c: CinemaCut | null) => void
  /** play a reel if its file exists; `then` runs when it ends, is skipped, or at once when there is no file */
  reel: (slot: ReelSlot | null, then: () => void) => void
  /** play these cuts in order, then `then` (a beat the host waits on: the gate, the clock); with none, `then` at once */
  beat: (cuts: readonly CinemaCut[], then: () => void) => void
  /** whether a reel is listed (the host can choose another way when it is not) */
  hasReel: (slot: ReelSlot | null) => boolean
  /** drop everything (a new life, leaving the game) */
  clear: () => void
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
  /** called when this layer starts a voice, so the other player stops (one voice at a time) */
  onSpeak?: () => void
  /** the score ducks under the voice */
  duck: (on: boolean) => void
  reduced: boolean
}

type Shown = {cut: CinemaCut; ms: number}
const MAIN_KINDS = new Set(['meet', 'chapter', 'act', 'road', 'stage', 'flash', 'take', 'gate'])

export const CinemaLayer = forwardRef<CinemaHandle, Props>(function CinemaLayer({w, names, face, cue, soundOn, voicesOn, onSpeak, duck, reduced}, ref) {
  const [main, setMain] = useState<Shown | null>(null), [vo, setVo] = useState<Shown | null>(null), [head, setHead] = useState<Shown | null>(null)
  const [reel, setReel] = useState<{slot: ReelSlot; src: string; poster: string; ms: number; canSkip: boolean} | null>(null)
  const q = useRef<CinemaCut[]>([]), busy = useRef(false), timers = useRef<number[]>([])
  const voiceMan = useRef<Record<string, number> | null>(null), reelMan = useRef<ReelManifest | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null), reelThen = useRef<(() => void) | null>(null)
  const ext = useRef<'webm' | 'm4a'>('m4a')
  /** what runs when a cut is over (`beat`), and the gate beat's press: pressed once, by him or by the steward */
  const thenOf = useRef(new Map<string, () => void>()), [pressed, setPressed] = useState<string | null>(null), pressedRef = useRef<string | null>(null)

  useEffect(() => {
    try { ext.current = document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'm4a' } catch { /* m4a */ }
    const get = (u: string) => fetch(u, {cache: 'force-cache'}).then(r => (r.ok ? r.json() : null)).catch(() => null)
    void get(VOICE_MANIFEST).then(m => { voiceMan.current = m ?? {} })
    void get(REEL_MANIFEST).then(m => { reelMan.current = m ?? {} })
    const ts = timers.current, au = audio
    return () => { ts.forEach(t => window.clearTimeout(t)); au.current?.pause() }
  }, [])

  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(fn, ms); timers.current.push(t) }
  /** the voice of a line, if it was made: its length in seconds, and it starts playing */
  const speak = useCallback((id: string | null): number | null => {
    if (!id || !soundOn() || !voicesOn()) return null
    const sec = voiceMan.current?.[id]
    if (!sec) return null
    try {
      audio.current?.pause(); onSpeak?.()
      const a = new Audio(voiceUrl(id, ext.current)); a.volume = 1; audio.current = a
      duck(true); a.addEventListener('ended', () => duck(false), {once: true}); a.addEventListener('error', () => duck(false), {once: true})
      void a.play().catch(() => duck(false))
    } catch { return null }
    return sec
  }, [duck, soundOn, voicesOn, onSpeak])

  const next = useCallback(() => {
    const c = q.current.shift()
    if (!c) { busy.current = false; setMain(null); return }
    busy.current = true
    // the gate: one verb, the press lands in the frame after it; unpressed, the steward does it at `autoAt` (never a wait)
    if (c.k === 'gate') {
      const b = GATE_BEATS[c.phase], ms = reduced ? GATE.reducedMs : GATE.ms
      let over = false
      const end = () => { if (over) return; over = true; const f = thenOf.current.get(c.id); thenOf.current.delete(c.id); next(); f?.() }
      const press = () => { if (pressedRef.current === c.id) return; pressedRef.current = c.id; setPressed(c.id); b.press.forEach(([at, name]) => later(() => cue(name), at)); later(end, GATE.hold) }
      pressRef.current = press; pressedRef.current = null; setPressed(null); cue(b.bed)
      setMain({cut: c, ms}); later(press, Math.round(ms * GATE.autoAt)); later(end, ms)
      return
    }
    const voiceSec = c.k === 'stage' ? speak(c.voice) : null
    if (c.k === 'act') cue(CUT_CUE[c.family][c.dir])
    if (c.k === 'meet' || c.k === 'flash') cue('flash')
    if (c.k === 'chapter' || c.k === 'road' || c.k === 'take') cue('page')
    const ms = reduced ? Math.max(1800, cutMs(c, voiceSec)) : cutMs(c, voiceSec)
    setMain({cut: c, ms})
    later(() => { const f = thenOf.current.get(c.id); thenOf.current.delete(c.id); next(); f?.() }, ms)
  }, [cue, reduced, speak])
  const pressRef = useRef<(() => void) | null>(null)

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

  const endReel = useCallback(() => { setReel(null); duck(false); const t = reelThen.current; reelThen.current = null; t?.() }, [duck])
  const hasReel = useCallback((slot: ReelSlot | null) => !!reelReady(reelMan.current, slot), [])
  const playReel = useCallback((slot: ReelSlot | null, then: () => void) => {
    const e = reelReady(reelMan.current, slot)
    if (!e || !slot || reduced) { then(); return }
    let webm = false
    try { webm = !!document.createElement('video').canPlayType('video/webm; codecs="vp9"') } catch { /* mp4 */ }
    const tall = window.innerHeight > window.innerWidth, f = reelSrc(slot, e, tall, webm)
    if (!f) { then(); return }
    reelThen.current = then; duck(true)
    setReel({slot, src: f.src, poster: f.poster, ms: e.ms, canSkip: false})
    later(() => setReel(r => (r && r.slot === slot ? {...r, canSkip: true} : r)), REEL_SKIP_AFTER_MS)
    later(() => { if (reelThen.current === then) endReel() }, e.ms + 1500)
  }, [duck, endReel, reduced])

  useImperativeHandle(ref, () => ({push, beat, reel: playReel, hasReel, clear: () => { q.current = []; thenOf.current.clear(); busy.current = false; setMain(null); setVo(null); setHead(null); audio.current?.pause(); duck(false) }, hush: () => { if (audio.current && !audio.current.paused) { audio.current.pause(); duck(false) } }}), [push, beat, playReel, hasReel, duck])

  const style = (ms: number) => ({['--cn-ms' as string]: `${ms}ms`})
  const m = main?.cut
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
      {m?.k === 'gate' && main && (() => { const gw = gateWords(m.phase, m.half), done = pressed === m.id
        return (
          <div className={css.cnGate} data-phase={m.phase} data-done={done ? '' : undefined} style={style(main.ms)} data-life="cinema-gate">
            <small>{w(gw.kicker)}</small>
            <div className={css.cnGateThing} aria-hidden="true"><i /><i /></div>
            <p>{w(done ? gw.done : gw.line)}</p>
            {!done && <button type="button" className="min-h-tap" data-verb={GATE_BEATS[m.phase].verb} onClick={() => pressRef.current?.()}>{w(gw.verb)}</button>}
          </div>
        ) })()}
      {m?.k === 'road' && main && <p className={css.cnRoad} style={style(main.ms)} data-life="cinema-road"><small>{w('cinema.road')}</small><b>{m.road}</b></p>}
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
            <button type="button" className="min-h-tap min-w-tap" aria-label={w('cinema.skip')} onClick={() => { setHead(null); audio.current?.pause(); duck(false) }}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
          </figure>
        ) })()}
      {reel && (
        <div className={css.cnReel} style={style(reel.ms + 400)} data-life="cinema-reel">
          <video src={reel.src} poster={reel.poster} autoPlay muted={!soundOn()} playsInline onEnded={endReel} onError={endReel} />
          {reel.canSkip && <button type="button" className="min-h-tap" onClick={endReel}>{w('cinema.skip')}</button>}
        </div>
      )}
    </div>
  )
})

/** the person filmed today: their portrait, or a plain frame when there is none or it does not load */
function HeadFace({src, initial}: {src?: string | null; initial: string}) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <span className={css.cnFace} aria-hidden="true">{initial}</span>
  return <img src={src} alt="" decoding="async" onError={() => setBad(true)} />
}
