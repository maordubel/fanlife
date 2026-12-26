'use client'
/**
 * LIFE · THE GLASS SHELL — the one frame of every act: played in the street (acts3d) or on a table, a stand, a road drawn
 * close up (ActCard). The picture is the whole screen and the hand plays on it: nothing covers the picture but a scoreboard at the top edge and, where an act needs one, a round button
 * under the thumb. One line of instruction, only while it teaches something. Whoever cannot draw or swipe turns on
 * "Play with buttons" in the pause card (kept on the device) and gets every control as a button; Assist plays the move.
 * The flow, the icons and the saved picture are in `ActShell.tsx`.
 */
import {useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode} from 'react'
import type {Cue} from '@/lib/life/hood/acts/touchGuide'
import {headKey, statKey} from '@/lib/life/hood/acts/heads'
import {countBeat, introGoalKey, starsOf, type ShellHud} from '@/lib/life/hood/acts/shell'
import type {ActId} from '@/lib/life/hood/story/script/types'
import type {ActStage} from '@/lib/life/hood/acts/stage'
import {sfx} from '@/lib/life/hood/sfx'
import {ArrowIcon, buzz, CloseIcon, HandIcon, Moment, PinIcon, PlayIcon, RetryIcon, StarIcon, type ShellOutcome, type useActFlow} from './ActShell'
import {thingOnCard} from '@/lib/life/hood/saidThing'
import {KeepObject} from '../KeepObject'
import {shownOnCard} from '../lately'
import css from './GlassShell.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type GlassControl = {id: string; label: string; hold?: boolean; value: number | null; /** on the glass for everyone, not only when he plays with buttons */ thumb?: boolean; keys?: string}
/** these games are played on the thing itself, large, from their first card */
const IS_THE_THING: ReadonlySet<string> = new Set(['drum-tempo', 'coin-count'])
const BUTTONS_KEY = 'fanlife.life.acts.buttons.v1'

/** two thoughts in one line are two lines when they do not fit: the point between them never hangs at a line's edge */
const lined = (t: string, max: number) => (t.length > max && t.includes(' · ') ? t.split(' · ').map(x => <span key={x}>{x}</span>) : t)
export function GlassShell({w, act, stage, flow, hud, cue, teach, onCommand, band, streak = 0, outcome, canRetry, reduced = false, playfield, tapLabel, onTap, onRetry, onContinue, onLeave, hint, line, controls, onControl, gesture = false, keyOf = k => k, hintKey, arriving = false, into = false}: {
  w: W; act: ActId; stage?: ActStage; flow: ReturnType<typeof useActFlow>; hud: ShellHud; cue: Cue
  /** the line is worth reading now (the first ball, his turn, a choice); else the picture is left alone */
  teach: boolean
  onCommand: (n: number) => void; band?: [number, number]; streak?: number; outcome: ShellOutcome | null; canRetry: boolean; reduced?: boolean
  playfield: ReactNode; tapLabel: string; onTap: () => void; onRetry: () => void; onContinue: () => void; onLeave: () => void; hint?: string | null
  /** the key of the hint, for the pause card's own thing */ hintKey?: string | null
  /** the key a word is really said under here (a variant has its own): what it names is drawn beside it */ keyOf?: (k: string) => string
  /** the entry film's words: one short line on each cut, never read out and never twice */
  line?: string | null
  /** his hand on the picture is the whole game (ActCard): its buttons come only with "Play with buttons" */
  gesture?: boolean
  /** the lens is still on its way into the act (entry.ts): the picture is alone, the card comes with the place */ arriving?: boolean
  /** a close-up opens out of the thing the street's lens has just gone into */ into?: boolean
  controls: readonly GlassControl[]; onControl: (id: string, on: boolean, cancelled?: boolean) => void
}) {
  /** he touched the glass while the lens was still on its way: the count begins when it is there, never over the street */
  const [hurried, setHurried] = useState(false), begin = useRef(flow.start); begin.current = flow.start
  useEffect(() => { if (hurried && !arriving) { setHurried(false); begin.current() } }, [hurried, arriving])
  const {phase} = flow, beat = phase === 'count' ? countBeat(flow.countT) : null
  const [buttons, setButtons] = useState(false), help = useRef<HTMLButtonElement>(null)
  useEffect(() => { try { setButtons(localStorage.getItem(BUTTONS_KEY) === '1') } catch { /* a private window: the glass way */ } }, [])
  const flip = () => { setButtons(!buttons); try { localStorage.setItem(BUTTONS_KEY, buttons ? '0' : '1') } catch { /* kept for this round only */ } }
  useEffect(() => {
    if (!flow.paused) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); flow.setPaused(false) } }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [flow.paused, flow.setPaused]) // eslint-disable-line react-hooks/exhaustive-deps
  const title = w(`story.act.${act}.title`), stars = outcome && !outcome.none ? outcome.stars ?? starsOf(outcome.tier) : 0, stat = outcome ? (outcome.stat ? w(statKey({key: keyOf(outcome.stat.key), vars: outcome.stat.vars}), outcome.stat.vars) : /* how much of the way is said to who did not get there: "109% of the way" over three stars said nothing (26.12.2026) */ outcome.tier === 'missed' && outcome.progress < 0.99 ? w('story.act.shell.progress', {n: String(Math.round(Math.max(0, Math.min(1, outcome.progress)) * 100))}) : '') : ''
  const head = outcome ? w(headKey(act, stars, {story: outcome.story, again: canRetry})) : ''
  // looked up when the card changes, never while it stands there; a game that is itself the thing (the drum, the coins) draws it once
  const named = useMemo(() => phase === 'intro' ? (IS_THE_THING.has(act) ? undefined : thingOnCard(null, keyOf(introGoalKey(act)), keyOf(`story.act.${act}.title`), ...[1, 2, 3].map(n => keyOf(`story.act.${act}.cut.${n}`)))) : phase === 'result' ? thingOnCard(null, outcome?.story && keyOf(outcome.story), /* its own count, not its parent's: a letter's end had the sticker album beside it (26.12.2026) */ outcome?.stat && keyOf(outcome.stat.key)) : flow.paused ? thingOnCard(null, keyOf(`story.act.${act}.detail`), hintKey) : undefined, [phase, act, outcome?.story, outcome?.stat?.key, flow.paused, hintKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (named) shownOnCard([named]) }, [named])
  const thing = named && <KeepObject key={named.id} art={named.art} id={named.id} size="m" className={css.thing} />
  const live = phase === 'play', shown = controls.filter(c => c.thumb || buttons)
  const moves = cue.actions && (buttons || (!gesture && cue.actions.length === 1)) ? cue.actions : null
  // a held button that is taken off the glass under his finger gets no release of its own: the hold is cancelled, never left on
  const down = useRef(new Set<string>()), ids = shown.map(c => c.id).join(' ')
  useEffect(() => { const here = ids.split(' '); for (const id of down.current) if (!here.includes(id)) { down.current.delete(id); onControl(id, false, true) } }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className={css.shell} data-read={phase === 'intro' || phase === 'result' ? '' : undefined} data-life="hood-act" data-glass="true" data-paused={flow.paused} data-act={act} data-phase={phase} data-done={phase === 'result'} data-tier={outcome?.tier} data-reduced={reduced} data-buttons={buttons} data-arriving={arriving || undefined} data-into={(into && !reduced && phase === 'intro') || undefined} aria-label={title}>
      <div className={css.field} data-life="act-field">
        {playfield}
      </div>
      {(phase === 'intro' || phase === 'result') && <div className={css.veil} aria-hidden="true" />}
      {beat && <div className={css.count} aria-live="assertive" key={beat} data-beat={beat}><span>{beat === 'go' ? w('story.act.shell.go') : beat}</span></div>}

      {(phase === 'count' || live) && (
        <div className={css.play} aria-hidden={flow.paused} ref={el => { if (el) el.inert = flow.paused }}>
          <header className={css.top}>
            <button type="button" className={css.icon + ' min-h-tap'} data-life="act-done" onClick={onLeave} aria-label={w('story.act.leave')}><CloseIcon /></button>
            <Score w={w} hud={hud} streak={streak} reduced={reduced} />
            <button ref={help} type="button" className={css.icon + ' min-h-tap'} data-life="act-help" aria-label={w('story.act.shell.help-aria')} disabled={!live} onClick={() => flow.setPaused(true)}><b aria-hidden="true">?</b></button>
          </header>
          <p className={css.coach} data-life="act-hint" data-on={live && !!cue.line && (teach || buttons)} data-hot={!!cue.hot} key={cue.line}>{lined(cue.line, 24)}</p>
          <div className={css.hands} data-buttons={buttons}>
            {cue.value !== undefined && band && <div className={css.track} aria-hidden="true"><span style={{left: band[0] * 100 + '%', width: (band[1] - band[0]) * 100 + '%'}} /><b style={{left: Math.min(99, Math.max(1, cue.value * 100)) + '%'}} /></div>}
            {moves && <div className={css.moves} data-one={moves.length === 1} data-life="act-actions">{moves.map((a, i) => <button type="button" key={a} data-life={'act-move-' + i} data-hot={!!cue.hot} disabled={!live || cue.locked} onClick={() => onCommand(i)}>{a}</button>)}</div>}
            <div className={css.row}>
              <button type="button" className={css.icon + ' min-h-tap'} data-life="act-tap" title={tapLabel} aria-label={w('story.act.shell.assist-aria', {what: tapLabel})} disabled={!live} onClick={onTap}><HandIcon /></button>
              {shown.map(c => (
                <button key={c.id} type="button" className={css.ctl + ' min-h-tap'} data-life={`act-ctl-${c.id}`} data-big={!!c.hold} disabled={!live}
                  style={c.value === null ? undefined : {'--v': Math.min(1, Math.abs(c.value))} as CSSProperties} data-low={c.value !== null && c.value < 0.25}
                  {...(c.hold ? {onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); down.current.add(c.id); onControl(c.id, true) }, onPointerUp: () => { down.current.delete(c.id); onControl(c.id, false) }, onPointerCancel: () => { down.current.delete(c.id); onControl(c.id, false, true) }, onContextMenu: (e: React.MouseEvent) => e.preventDefault()} : {onClick: () => onControl(c.id, true)})}><span>{c.label}</span></button>))}
            </div>
          </div>
        </div>
      )}

      {phase === 'intro' && (<>
          {/* the way in is the film, never a card with a button on it (rule life-one-yes): it goes by itself, and a touch anywhere hurries it */}
          <button type="button" className={css.hurry} data-life="act-play" onClick={() => { if (arriving) setHurried(true); else flow.start() }} aria-label={w('story.act.shell.play')} autoFocus />
          <button type="button" className={css.icon + ' ' + css.early + ' min-h-tap'} data-life="act-done" onClick={onLeave} aria-label={w('story.act.leave')}><CloseIcon /></button>
        <div className={css.intro} data-lead="">
          <div className={css.cut} data-life="act-cut" aria-hidden="true">{line && <span key={line}>{line}</span>}</div>
          {stage && <p className={css.where} data-life="act-where" data-set={stage.set}><PinIcon />{w(stage.label)}</p>}
          <div className={css.told}>{thing}<p className={css.goal}>{w(introGoalKey(act))}</p></div>
        </div></>
      )}
      {phase === 'result' && outcome && !reduced && <GoesOn key={outcome.story} onDone={onContinue} />}
      {phase === 'result' && outcome && (
        <div className={css.result} data-read="" data-tier={outcome.tier} role="status">
          <div className={css.stars} aria-label={w('story.act.shell.stars', {n: String(stars)})}>{[1, 2, 3].map(i => <span key={i} data-on={i <= stars} style={{'--i': i} as CSSProperties}><StarIcon /><i aria-hidden="true"><StarIcon /></i></span>)}</div>
          <Headline words={head} stars={stars} reduced={reduced} />
          {stat && <p className={css.stat} data-life="act-stat">{lined(stat, 26)}</p>}
          <div className={css.told}>{thing}<p className={css.story} data-life="act-story">{w(outcome.story)}</p></div>
          <div className={css.ends}>
            {canRetry && <button type="button" className={css.go + ' min-h-tap'} data-life="act-again" onClick={onRetry} autoFocus><RetryIcon /><span>{w('story.act.shell.retry')}</span></button>}
            <button type="button" className={css.go + ' min-h-tap'} data-second={canRetry} data-life="act-continue" onClick={onContinue}><span>{w('story.act.carry-on')}</span><ArrowIcon /></button>
          </div>
          <Moment w={w} act={act} plate={stage?.plate ?? null} title={title} stars={stars} verdict={head} stat={stat} className={css.quiet!} />
        </div>
      )}
      {flow.paused && <div className={css.pause + ' z-[80]'} role="dialog" aria-modal="true" aria-label={w('story.act.shell.how')} data-life="act-paused">
        <div data-read="">
          <h2>{title}</h2>{cue.line && <strong>{cue.line}</strong>}<div className={css.told}>{thing}<p>{w(`story.act.${act}.detail`)}</p></div>
          {hint && hint !== cue.line && <p>{hint}</p>}
          <button type="button" className={css.go + ' min-h-tap'} autoFocus data-life="act-resume" onClick={() => { flow.setPaused(false); requestAnimationFrame(() => help.current?.focus()) }}><PlayIcon /><span>{w('story.act.shell.resume')}</span></button>
          <button type="button" className={css.flip + ' min-h-tap'} role="switch" aria-checked={buttons} data-life="act-buttons" onClick={flip}><span>{w('story.act.shell.buttons')}</span><i aria-hidden="true" /></button>
          <p className={css.auto}><HandIcon />{tapLabel}</p>
        </div>
      </div>}
    </section>
  )
}

/** the end of a game is a breath, never a stop: left alone it goes on by itself. A touch anywhere means he is reading, or wants another go */
const REST_MS = 7000
function GoesOn({onDone}: {onDone: () => void}) {
  const done = useRef(onDone); done.current = onDone
  useEffect(() => {
    const t = window.setTimeout(() => done.current(), REST_MS), stay = () => window.clearTimeout(t)
    window.addEventListener('pointerdown', stay); window.addEventListener('keydown', stay)
    return () => { stay(); window.removeEventListener('pointerdown', stay); window.removeEventListener('keydown', stay) }
  }, [])
  return null
}

/** when the stars are full, in ms: one after the other, then the words */
const STAR_MS = 340, FIRST_MS = 260
/** the headline comes in letter by letter once the last star is full, and how it comes is the stars' own: three rise like a stand, two come off the post, one drops and straightens up */
function Headline({words, stars, reduced}: {words: string; stars: number; reduced: boolean}) {
  useEffect(() => {
    if (reduced) return
    const t = [1, 2, 3].filter(i => i <= stars).map(i => window.setTimeout(() => { sfx('tick'); buzz(12 + 6 * i) }, FIRST_MS + (i - 1) * STAR_MS + 300))
    if (stars === 3) t.push(window.setTimeout(() => sfx('crowd-swell'), FIRST_MS + 3 * STAR_MS + 120))
    return () => t.forEach(clearTimeout)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  let n = 0
  return <p className={css.verdict} data-life="act-head" data-stars={stars} data-long={words.length > 9} role="img" aria-label={words} style={{'--from': `${FIRST_MS + stars * STAR_MS + 120}ms`} as CSSProperties}>
    {words.split(' ').map((word, k) => <span key={k} aria-hidden="true">{[...word].map((c, j) => <b key={j} style={{'--n': n++} as CSSProperties}>{c}</b>)}</span>)}
  </p>
}

/** the scoreboard: a row of balls as each one ended, the road to the bus, or the clock with a counter */
function Score({w, hud, streak, reduced}: {w: W; hud: ShellHud; streak: number; reduced: boolean}) {
  const last = hud.secs !== null && hud.secs <= 5 && !reduced, run = streak >= 2 && <em key={streak}>{w('story.act.shell.streak', {n: String(streak)})}</em>
  if (hud.marks) return (
    <div className={css.score} data-life="act-hud" data-kind="balls" role="img" aria-label={w('story.act.shell.balls', {n: String(hud.left ?? 0)})}>
      <strong key={hud.count?.n}>{hud.count?.n ?? 0}</strong>
      <span className={css.balls}>{hud.marks.map((m, i) => <i key={i} data-m={m} data-now={m === 'left' && hud.marks![i - 1] !== 'left'} />)}</span>
      {run}
    </div>)
  if (hud.versus) return (
    <div className={css.score} data-life="act-hud" data-kind="versus" role="img" aria-label={w('story.act.shell.versus', {n: String(hud.versus[0]), of: String(hud.versus[1])})}>
      <strong data-who="me" key={'m' + hud.versus[0]}>{hud.versus[0]}</strong><i aria-hidden="true" /><strong data-who="him" key={'h' + hud.versus[1]}>{hud.versus[1]}</strong>
    </div>)
  if (hud.road) return (
    <div className={css.score} data-life="act-hud" data-kind="road" role="img" aria-label={w('story.act.shell.progress', {n: String(Math.round(hud.progress * 100))})}>
      <span className={css.road} style={{'--me': hud.road.me, '--mate': hud.road.mate ?? 0} as CSSProperties}>{hud.road.mate !== null && <i data-who="mate" />}<i data-who="me" />{hud.road.bus ? <BusIcon /> : <FlagIcon />}</span>
    </div>)
  return (
    <div className={css.score} data-life="act-hud" data-kind="clock">
      {hud.secs !== null && <strong data-last={last} aria-label={w('story.act.shell.secs', {n: String(hud.secs)})}>{hud.secs}</strong>}
      {hud.count ? <span className={css.pips} aria-label={w('story.act.shell.count', {n: String(hud.count.n), of: String(hud.count.of)})}>{Array.from({length: Math.min(12, hud.count.of)}, (_, i) => <i key={i} data-on={i < hud.count!.n} />)}</span>
        : <span className={css.road} style={{'--me': hud.progress} as CSSProperties} aria-label={w('story.act.shell.progress', {n: String(Math.round(hud.progress * 100))})} />}
      {run}
    </div>)
}
const FlagIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h2v18H5zM8 4h11l-3 4 3 4H8z" fill="currentColor" /></svg>
const BusIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v11h-2.2a2.3 2.3 0 0 1-4.6 0H9.8a2.3 2.3 0 0 1-4.6 0H3V6a2 2 0 0 1 2-2zm0 2.5V11h5.8V6.5zm8.2 0V11H19V6.5z" fill="currentColor" /></svg>
