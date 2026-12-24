'use client'
/**
 * LIFE · the game — THE ACT SHELL (round 4): one frame for every act, the canvas ones (`ActCard`) and the in-world ones.
 *   intro   the playfield full-bleed, playing itself under a ghost hand, the act's name big and one goal line; Play.
 *   count   3 · 2 · 1 · GO over the playfield, a sound and a buzz on each beat.
 *   play    the HUD sits outside the playfield: a timer ring, a counter or a progress bar, the streak.
 *   result  one to three stars stamped, the verdict, the one number that mattered, how the story changes; Retry · Continue.
 * Phone first (the playfield on top, everything else under the thumb); on a wide screen the playfield grows and the
 * words and the HUD move into a side panel. Reduced motion: no stamp drop, no pulse, the numbers simply change.
 * The pure half (timings, stars, stat, story line) is `lib/life/hood/acts/shell.ts`; words come in through `w`.
 */
import {useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode} from 'react'
import {COUNT, countBeat, introGoalKey, starsOf, type ShellHud, type ShellPhase} from '@/lib/life/hood/acts/shell'
import type {Tier} from '@/lib/life/hood/acts/juice'
import {sfx} from '@/lib/life/hood/sfx'
import type {Cue} from '@/lib/life/hood/acts/touchGuide'
import type {ActStage} from '@/lib/life/hood/acts/stage'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {CrewButton,CrewReveal} from './Crew'
import css from './ActShell.module.css'

type W = (k: string, extra?: Record<string, string>) => string
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* no buzz here */ } }

/** the flow of one act: intro → count → play → result, and Retry straight back into the count */
export function useActFlow(o: {reduced?: boolean; onGo?: () => void} = {}) {
  const [phase, setPhase] = useState<ShellPhase>('intro')
  const [paused, setPaused] = useState(false)
  const [countT, setCountT] = useState(0)
  const go = useRef(o.onGo); go.current = o.onGo
  useEffect(() => {
    if (phase !== 'count') return
    const t0 = performance.now(); let last = -1, raf = 0
    const loop = (now: number) => {
      const t = (now - t0) / 1000, beat = Math.floor(t / COUNT.beatS)
      if (beat !== last && beat < COUNT.beats.length) { last = beat; const b = COUNT.beats[beat]; if (b === 'go') { sfx('whistle'); buzz([20, 30, 40]) } else { sfx('tick'); buzz(14) } }
      setCountT(t)
      if (beat >= COUNT.beats.length) { setPhase('play'); go.current?.(); return }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase])
  const start = useCallback(() => { setCountT(0); setPhase('count') }, [])
  const finish = useCallback(() => setPhase('result'), [])
  return {phase, paused, setPaused, countT, start, finish, retry: start}
}

export type ShellOutcome = {tier: Tier; stat: {key: string; vars: Record<string, string>} | null; story: string; progress: number; /** nothing earned at all (found at the gate) */ none?: boolean}

export function ActShell({beforeStart,w, act, stage, flow, hud, cue, onCommand, band, streak = 0, outcome, canRetry, reduced = false, aspect, playfield, tapLabel, onTap, onRetry, onContinue, onLeave, hint, controls = [], onControl}: {
  /** the act's own controls (U35, U36): labels already in words, held or tapped, with a fill when they carry a value */
  controls?: readonly {id: string; label: string; hold?: boolean; value: number | null}[]
  onControl?: (id: string, on: boolean, cancelled?: boolean) => void
  beforeStart?:()=>void
  w: W
  act: ActId
  /** where it is played (`acts/stage.ts`): the room behind the playfield and the line that says where he is */
  stage?: ActStage
  cue: Cue
  onCommand: (n:number)=>void
  band?: [number,number]
  flow: ReturnType<typeof useActFlow>
  hud: ShellHud
  streak?: number
  outcome: ShellOutcome | null
  canRetry: boolean
  reduced?: boolean
  /** the playfield's width over its height */
  aspect: number
  playfield: ReactNode
  /** the TAP way's button (kept for everyone who cannot drag) */
  tapLabel: string
  onTap: () => void
  onRetry: () => void
  onContinue: () => void
  onLeave: () => void
  /** the in-scene hint after a stall (a line in the panel, never over the playfield) */
  hint?: string | null
}) {
  const {phase} = flow, beat = phase === 'count' ? countBeat(flow.countT) : null
  const title = w(`story.act.${act}.title`), goal = w(introGoalKey(act))
  const verb = w(`story.act.${act}.verb`), first = w(`story.act.${act}.touch`), details = w(`story.act.${act}.detail`)
  const helpButton=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(!flow.paused)return
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();flow.setPaused(false)}}
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[flow.paused,flow.setPaused])
  const stars = outcome && !outcome.none ? starsOf(outcome.tier) : 0
  // the room he is in, behind the playfield (a club's own picture, or none: the set is then drawn in its colours)
  const style = {'--act-aspect': String(aspect), ...(stage?.plate ? {'--location': `url('${stage.plate}')`} : {})} as CSSProperties
  return (
    <section className={css.shell} style={style} data-life="hood-act" data-paused={flow.paused} data-act={act} data-phase={phase} data-done={phase === 'result'} data-tier={outcome?.tier} data-reduced={reduced} data-set={stage?.set} data-plate={stage ? (stage.plate ? 'on' : 'drawn') : undefined} data-live={stage?.live || undefined} aria-label={title}>
      <div className={css.stage}>
        {phase === 'play' && <Hud w={w} hud={hud} streak={streak} reduced={reduced} where="top" />}
        <div className={css.field} data-life="act-field">
          {playfield}
          {phase==='result' && outcome?.tier==='clean' && <CrewReveal act={act} still={reduced}/>} 
          {phase === 'intro' && <div className={css.introVeil} aria-hidden="true"><span className={css.demoTag}>{w('story.act.shell.watch')}</span></div>}
          {beat && <div className={css.count} aria-live="assertive" key={beat} data-beat={beat}><span>{beat === 'go' ? w('story.act.shell.go') : beat}</span></div>}
          {phase === 'result' && outcome && <div className={css.resultVeil} aria-hidden="true" />}
        </div>
      </div>

      <div className={css.panel}>
        {phase === 'intro' && (
          <div className={css.intro} data-read="">
            <CrewButton still={reduced} where={stage?w(stage.label):title}/>
            {stage && <p className={css.where} data-life="act-where" data-set={stage.set}><PinIcon />{w(stage.label)}</p>}
            <h1 className={css.title}>{title}</h1>
            <p className={css.goal}>{first}</p>
            <button type="button" className={'min-h-tap ' + css.play} data-life="act-play" onClick={()=>{beforeStart?.();flow.start()}} autoFocus><PlayIcon /><span>{w('story.act.shell.play')} · {verb}</span></button>
            <button type="button" className={'min-h-tap ' + css.quiet} data-life="act-done" onClick={onLeave}>{w('story.act.leave')}</button>
          </div>
        )}
        {(phase === 'count' || phase === 'play') && (
          <div className={css.playing} aria-hidden={flow.paused} ref={el=>{if(el)el.inert=flow.paused}}>
            <div className={css.sideHead}><p className={css.kicker}>{title}</p><p className={css.goalSmall}>{goal}</p></div>
            {phase === 'play' && <Hud w={w} hud={hud} streak={streak} reduced={reduced} where="side" />}
            <div className={css.coach} data-hot={!!cue.hot} data-life="act-hint">
              <strong>{cue.line}</strong>
              {cue.value!==undefined&&<div className={css.track} aria-hidden="true">
                {band?<><span style={{left:band[0]*100+'%',width:(band[1]-band[0])*100+'%'}}/><b style={{left:Math.min(99,Math.max(1,cue.value*100))+'%'}}/></>:<i style={{width:Math.min(100,Math.max(0,cue.value*100))+'%'}}/>}
              </div>}
            </div>
            {cue.actions&&<div className={css.actions} data-life="act-actions" style={{gridTemplateColumns:'repeat('+Math.min(5,cue.actions.length)+', minmax(0,1fr))'}}>
              {cue.actions.map((a,i)=><button type="button" key={a} data-life={'act-move-'+i} disabled={phase!=='play'||cue.locked} onClick={()=>onCommand(i)}>{a}</button>)}
            </div>}
            {controls.length > 0 && <div className={css.ctls} data-n={controls.length}>{controls.map(c => (
              <button key={c.id} type="button" className={css.ctl + ' min-h-tap'} data-life={`act-ctl-${c.id}`} data-big={!!c.hold} disabled={phase !== 'play'}
                style={c.value === null ? undefined : {'--v': Math.abs(c.value) <= 1 ? Math.abs(c.value) : 1} as CSSProperties}
                {...(c.hold ? {onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); onControl?.(c.id, true) }, onPointerUp: () => onControl?.(c.id, false), onPointerCancel: () => onControl?.(c.id, false, true), onContextMenu: (e: React.MouseEvent)=>e.preventDefault()} : {onClick: () => onControl?.(c.id, true)})}>{c.label}</button>))}</div>}

            <div className={css.row}>
              <button ref={helpButton} type="button" className={css.help} data-life="act-help" aria-label={w('story.act.shell.help-aria')} onClick={()=>flow.setPaused(true)} disabled={phase!=='play'}>?</button>
              <button type="button" className={css.assist} data-life="act-tap" title={tapLabel} aria-label={w('story.act.shell.assist-aria', {what: tapLabel})} disabled={phase !== 'play'} onClick={onTap}><HandIcon /><span>{w('story.act.shell.assist')}</span></button>
              <button type="button" className={css.leave} data-life="act-done" onClick={onLeave} aria-label={w('story.act.leave')}><CloseIcon /></button>
            </div>
          </div>
        )}
        {phase === 'result' && outcome && (
          <div className={css.result} data-read="" data-tier={outcome.tier} role="status">
            <div className={css.stars} aria-label={w('story.act.shell.stars', {n: String(stars)})}>
              {[1, 2, 3].map(i => <span key={i} className={css.star} data-on={i <= stars} style={{'--i': i} as CSSProperties}><StarIcon /></span>)}
            </div>
            <p className={css.verdict}>{w(`story.act.tier.${outcome.tier}`)}</p>
            <p className={css.verdictLine}>{w(`story.act.verdict.${outcome.tier}`)}</p>
            <p className={css.stat} data-life="act-stat">{outcome.stat ? w(outcome.stat.key, outcome.stat.vars) : w('story.act.shell.progress', {n: String(Math.round(outcome.progress * 100))})}</p>
            <p className={css.story} data-life="act-story"><StoryIcon />{w(outcome.story)}</p>
            <div className={css.row}>
              {canRetry && <button type="button" className={css.retry} data-life="act-again" onClick={onRetry} autoFocus><RetryIcon /><span>{w('story.act.shell.retry')}</span></button>}
              <button type="button" className={css.cont} data-primary={!canRetry} data-life="act-continue" onClick={onContinue}><span>{w('story.act.carry-on')}</span><ArrowIcon /></button>
            </div>
            <Moment w={w} act={act} plate={stage?.plate ?? null} title={title} stars={stars} verdict={w(`story.act.tier.${outcome.tier}`)} stat={outcome.stat ? w(outcome.stat.key, outcome.stat.vars) : w('story.act.shell.progress', {n: String(Math.round(outcome.progress * 100))})} />

          </div>
        )}
      </div>
      {flow.paused&&<div className={css.pause + ' z-[80]'} role="dialog" aria-modal="true" aria-label={w('story.act.shell.how')} data-life="act-paused">
        <div><small>{w('story.act.shell.paused')}</small><h2>{title}</h2>
          <strong>{cue.line}</strong>
          <p>{act==='first-touch'&&cue.line===w('story.act.cue.kick-pass')?w('story.act.first-touch.lead'):details}</p>
          {hint&&hint!==goal&&hint!==cue.line&&<p>{hint}</p>}
          <p className={css.auto}>{w('story.act.shell.assist-aria', {what: tapLabel})}</p>
          <button type="button" autoFocus data-life="act-resume" onClick={()=>{flow.setPaused(false);requestAnimationFrame(()=>helpButton.current?.focus())}}>{w('story.act.shell.resume')}</button>
        </div>
      </div>}
    </section>
  )
}

/** the HUD: the clock as a ring with its seconds, the goal as a counter or a bar, the streak when it runs */
function Hud({w, hud, streak, reduced, where}: {w: W; hud: ShellHud; streak: number; reduced: boolean; where: 'top' | 'side'}) {
  const R = 20, C = 2 * Math.PI * R, last = hud.secs !== null && hud.secs <= 5
  return (
    <div className={css.hud} data-where={where} data-life={where === 'top' ? 'act-hud' : undefined} aria-hidden={where === 'side' ? true : undefined}>
      <div className={css.ring} data-last={last && !reduced} aria-label={hud.secs === null ? (hud.left == null ? undefined : w('story.act.shell.balls', {n: String(hud.left)})) : w('story.act.shell.secs', {n: String(hud.secs)})}>
        <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r={R} className={css.ringBack} /><circle cx="24" cy="24" r={R} className={css.ringFront} style={{strokeDasharray: C, strokeDashoffset: C * (1 - (hud.clock ?? 1))}} /></svg>
        <b>{hud.secs ?? hud.left ?? ''}</b>
      </div>
      <div className={css.goalBox}>
        {hud.count
          ? <div className={css.pips} aria-label={w('story.act.shell.count', {n: String(hud.count.n), of: String(hud.count.of)})}>{Array.from({length: Math.min(12, hud.count.of)}, (_, i) => <i key={i} data-on={i < hud.count!.n} />)}<b>{hud.count.n}<small>/{hud.count.of}</small></b></div>
          : <div className={css.bar} aria-label={w('story.act.shell.progress', {n: String(Math.round(hud.progress * 100))})}><i style={{inlineSize: `${Math.round(hud.progress * 100)}%`}} /></div>}
      </div>
      <div className={css.streak} data-on={streak >= 2} key={streak >= 2 ? streak : 0}>{streak >= 2 ? w('story.act.shell.streak', {n: String(streak)}) : null}</div>
    </div>
  )
}

export const PlayIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>
export const HandIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.4 6.5-6 6.5-2.6 0-4-1.2-5.3-3.2L4.4 14a1.5 1.5 0 0 1 2.5-1.6L9 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const CloseIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
export const StarIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 6.1 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.8 3.3 1.4-6.6-5-4.5 6.6-.7z" fill="currentColor" /></svg>
export const RetryIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const ArrowIcon = () => <svg data-arrow="" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const PinIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="12" cy="10" r="2.3" fill="currentColor" /></svg>
const StoryIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h10l4 4v12H5z M15 4v4h4 M8 12h8M8 16h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>


/** Print the player's result locally. No account data, upload or automatic sharing. */
export function Moment({w, act, plate, title, stars, verdict, stat, className}: {className?: string; w: W; act: string; plate: string | null; title: string; stars: number; verdict: string; stat: string}) {
  const [label, setLabel] = useState(() => w('story.act.shell.save'))
  async function save(button: HTMLButtonElement) {
    if (label === w('story.act.shell.saving')) return
    setLabel(w('story.act.shell.saving'))
    try {
      const field = button.closest('[data-life="hood-act"]')
      const frame = field?.querySelector('canvas')
      const poster = document.createElement('canvas')
      poster.width = 1080; poster.height = 1920
      const g = poster.getContext('2d')!
      g.direction = langDir(screenLang())
      const token = (key: string) => getComputedStyle(button).getPropertyValue(key).trim()
      const paper = token('--lg-cream'), ink = token('--lg-navy'), accent = token('--lg-accent')
      const face = token('--lg-head') || 'Impact, sans-serif'
      const photo = document.createElement('canvas')
      photo.width = 972; photo.height = 1215
      const p = photo.getContext('2d')!
      function fill(src: CanvasImageSource, w: number, h: number) {
        const scale = Math.max(972 / w, 1215 / h)
        p.drawImage(src, (972 - w * scale) / 2, (1215 - h * scale) / 2, w * scale, h * scale)
      }
      if (frame && frame.width && frame.height) {
        if (frame.width / frame.height > 0.9) {
          p.save(); p.filter = 'blur(30px) brightness(0.55)'; fill(frame, frame.width, frame.height); p.restore()
          const height = 972 * frame.height / frame.width
          p.drawImage(frame, 0, (1215 - height) / 2, 972, height)
        } else fill(frame, frame.width, frame.height)
      } else {
        // A 3D result uses the venue art. Never capture other canvases or the surrounding page.
        const scene = new Image()
        // the room he played it in (stage.ts), never another club's stand; else a neutral yard every club may show
        scene.src = plate ?? '/life/worker/universal/schoolyard.webp'
        await scene.decode()
        fill(scene, scene.naturalWidth, scene.naturalHeight)
      }
      await document.fonts.ready
      g.fillStyle = paper; g.fillRect(0, 0, 1080, 1920)
      g.fillStyle = accent; g.fillRect(54, 100, 54, 12)
      g.fillStyle = ink; g.font = '58px ' + face; g.fillText('FAN LIFE', 54, 185)
      g.font = 'bold 25px monospace'; g.textAlign = 'right'; g.fillText(w('story.act.shell.poster').toUpperCase(), 1026, 178)
      g.drawImage(photo, 54, 220)
      const grad = g.createLinearGradient(0, 1095, 0, 1435)
      grad.addColorStop(0, 'transparent'); grad.addColorStop(1, ink)
      g.fillStyle = grad; g.fillRect(54, 1095, 972, 340)
      g.fillStyle = paper; g.textAlign = 'left'; g.font = '126px ' + face; g.fillText(title.toUpperCase(), 90, 1382, 890)
      g.fillStyle = ink; g.font = '79px ' + face; g.fillText(verdict.toUpperCase(), 54, 1563, 644)
      for (let j = 0; j < 3; j++) {
        g.beginPath()
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? 19 : 43, t = k * Math.PI / 5
          g.lineTo(779 + 99 * j + r * Math.sin(t), 1526 - r * Math.cos(t))
        }
        g.closePath(); g.strokeStyle = ink; g.lineWidth = 3
        if (j < stars) { g.fillStyle = accent; g.fill() } else g.stroke()
      }
      g.font = 'bold 42px sans-serif'; g.fillStyle = ink; g.fillText(stat, 54, 1650, 955)
      g.setLineDash([12, 9]); g.lineWidth = 2; g.strokeStyle = ink
      g.beginPath(); g.moveTo(54, 1712); g.lineTo(1026, 1712); g.stroke()
      g.font = 'bold 27px monospace'; g.fillText('FANLIFE.DUBELTEAM.COM', 54, 1780)
      for (let k = 0; k < 48; k++) g.fillRect(704 + k * 6.7, 1743, 1 + (k * 17 % 5), 46)
      const link = document.createElement('a')
      link.download = 'FanLife-' + act + '.png'
      link.href = poster.toDataURL('image/png'); link.click()
      setLabel(w('story.act.shell.saved'))
    } catch { setLabel(w('story.act.shell.save-again')) }
  }
  return <button type="button" className={className ?? css.moment} data-life="save-story" onClick={e => void save(e.currentTarget)}>{label} ↓</button>
}

