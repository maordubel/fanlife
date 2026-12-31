'use client'
/**
 * LIFE · the game — the HUD over the street, round 4 "the floodlit programme" (docs/life/ui-critique-r4.md).
 * What he READS is one compact cluster at the top: the masthead (clock, chapter, the job and its way, the mission's
 * clock) with the ticket stub under it (heart, album, cash, the people who remember him), the map beside it as an
 * enamel badge with the pause under it. What his THUMB does is one arc at the bottom (sprint, talk, eyes, bag).
 * The middle 60% of the screen is the street's. Toasts, the place, banners and stamps go through the card queue
 * (card/bus.ts); the voice is a film subtitle at the foot. Landscape phones and desks have their own layouts (CSS).
 * What moves every frame (breath, a knock's wait, who is in reach) is written straight onto the elements by the host
 * through `paintActions`, so nothing here re-renders while he plays. States and their rules: lib/life/hood/hud.ts.
 */
import {useEffect, useRef} from 'react'
import type {KeyboardEvent as RKE, MouseEvent as RME, MutableRefObject, PointerEvent as RPE} from 'react'
import {Icon, type IconName} from './Icons'
import type {FeelHud} from '@/lib/life/hood/story/feel/session'
import {actionView, BREATH_LOW, becameReady, DESK_ACTIONS, haptic, HOTKEYS, PHONE_ACTIONS, pressOutcome, ringDeg, type ActionId, type ActionInput, type ActionState, type HudHand} from '@/lib/life/hood/hud'
import {Spin} from './Spin'
import type {Art} from '@/lib/life/hood/keepArt'
import {cardBus} from './card/bus'
import {KeepObject} from './KeepObject'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {Wordmark} from './Screens'
import css from './hood.module.css'
import ui from './hud.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type Banner = {id: number; kind: 'major' | 'minor'; title: string; sub?: string; /** the thing it is about, drawn */ thing?: {id: string; art: Art; year?: number | null}}
export type HudRefs = {arrow: MutableRefObject<HTMLElement | null>; dist: MutableRefObject<HTMLElement | null>; map: MutableRefObject<HTMLCanvasElement | null>; ring: MutableRefObject<SVGCircleElement | null>; clock: MutableRefObject<HTMLElement | null>; /** the prompt beside the thing in reach: the host puts it there every frame */ use?: MutableRefObject<HTMLDivElement | null>; /** the HUD's root: the host paints the action bar and the breath through it */ acts?: MutableRefObject<HTMLDivElement | null>}
export const RING_R = 47, RING_LEN = 2 * Math.PI * RING_R

export type HudProps = {
  w: W; refs: HudRefs; hidden: boolean; touch: boolean; cam: 'chase' | 'eyes'; sprintOn: boolean; /** the child's bicycle (and later the scooter): one tap swaps how he gets about */ ride?: {mode: string; onNext: () => void; /** why he is on foot here although he rides (riding.ts) */ no?: string | null}; /** the first steps: the resting stick shows the thumb how (entry.ts → firstHint 'walk') */ learn?: boolean
  /** the mission's name (or where he is): the card's title */ title?: string
  /** how far through the open mission: the marks beside the line */ steps?: {n: number; of: number} | null
  kicker: string; objective: string; free: boolean; hasTarget: boolean
  place: string | null; banner: Banner | null; near: string | null; /** what is in reach is a thing, not a person: the press does, it does not talk */ nearIsThing?: boolean; /** what the way on is about, drawn in the button's own place for an icon */ nearThing?: {id: string; art: Art; year?: number | null}; cash: number
  /** the objective is the notebook's door */ onNotebook?: () => void
  /** the album's page of the season he is living: how many of its men he has (the hunt, said on the glass) */ album?: {season: string; n: number; all: number; whole: boolean; /** found and not stuck in yet */ hand?: number} | null; onAlbum?: () => void
  stickAt: {x: number; y: number; dx: number; dy: number} | null
  onMap: () => void; onPause: () => void; onBag: () => void; onCam: () => void; onTalk: () => void; /** the kitchen table, while a big night is ahead (TableCard) */ onTable?: () => void; onSprint: (on: boolean) => void
  stick: {down: (e: RPE<HTMLDivElement>) => void; move: (e: RPE<HTMLDivElement>) => void; up: (e: RPE<HTMLDivElement>) => void}
  /** the other hand (or the mouse) drags the view round him: the whole screen behind the buttons and the stick */
  look?: {down: (e: RPE<HTMLDivElement>) => void; move: (e: RPE<HTMLDivElement>) => void; up: (e: RPE<HTMLDivElement>) => void}
  /** the feel pass: the open mission's clock and its reason, the promises, the watcher, carrying, a find's warmth */
  feel?: FeelHud | null
  /** his inner voice, one line at a time over the street */
  voice?: {id: number; text: string; /** who says it: the name stands first on the strip; none = his own voice */ who?: string; /** what the line names, drawn beside it (saidThing.ts) */ thing?: {id: string; art: Art; year?: number | null}} | null
  /** how much the club is his, 0–100 (never popped, only shown) */
  heart?: number
  /** a mission is opening: the loading mark sits in the objective pill (accept.ts) */
  opening?: boolean
  /** the corner's greeting, his name in it (hud.ts greetingKey) */
  hello?: string
  /** how many people on this street remember him (bonds above nothing) */
  people?: number
  /** his layout: which thumb the action bar is under */
  hand?: HudHand
  /** his first steps: only the stick, Dad and the way to him; the rest of the glass comes in once he has talked */
  first?: boolean
  /** a play glass is up: the ticket steps back */
  quiet?: boolean
  reduced?: boolean
  /** the road ahead is long: one tap cuts to a few strides short of it (cut.ts) */
  onCut?: () => void
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const ICON: Record<ActionId, IconName> = {talk: 'talk', sprint: 'sprint', cam: 'eye', map: 'map', bag: 'bag'}

/* ───────────── the host's brush: what moves, written onto the elements ───────────── */

/** ms of walking on before the HUD goes quiet */
const CALM_AFTER = 2600
let wayFrom = 0
/** paint the action bar and the breath meter from the sim; flashes a button the moment it comes back */
export function paintActions(root: HTMLElement | null, input: ActionInput, label: (id: ActionId, s: ActionState) => string, /** he is on his way: after a few steps the buttons he is not using step back and the street has the screen */ onWay = false): void {
  if (!root) return
  const now = performance.now(); if (!onWay) wayFrom = now
  const calm = String(now - wayFrom > CALM_AFTER); if (root.dataset.calm !== calm) root.dataset.calm = calm
  root.querySelectorAll<HTMLElement>('[data-act]').forEach(el => {
    const id = el.dataset.act as ActionId, v = actionView(id, input), was = el.dataset.state as ActionState | undefined
    if (was !== v.state) {
      el.dataset.state = v.state
      el.setAttribute('aria-label', label(id, v.state))
      if (becameReady(was, v.state)) flash(el, 'flash', 440)
    }
    el.style.setProperty('--ring', ringDeg(v.ring))
    if (v.gauge !== null) el.style.setProperty('--gauge', v.gauge.toFixed(3))
  })
  const m = root.querySelector<HTMLElement>('[data-meter="breath"]')
  if (m) { m.style.setProperty('--v', Math.max(0, Math.min(1, input.stamina)).toFixed(3)); const low = String(input.stamina < BREATH_LOW); if (m.dataset.low !== low) m.dataset.low = low }
}
function flash(el: HTMLElement, attr: 'flash' | 'deny', ms: number) {
  el.dataset[attr] = 'false'; void el.offsetWidth; el.dataset[attr] = 'true'
  window.setTimeout(() => { el.dataset[attr] = 'false' }, ms)
}
/** a press that cannot be done: the button shakes and turns, the phone ticks once. Answers whether it was refused. */
export function pressAct(root: HTMLElement | null, id: ActionId, can: {touch: boolean; reduced: boolean}): boolean {
  const el = root?.querySelector<HTMLElement>(`[data-act="${id}"]`)
  const st = (el?.dataset.state ?? 'ready') as ActionState
  if (pressOutcome(st) === 'fire') return false
  if (el) flash(el, 'deny', 340)
  haptic('deny', {...can, vibrate: typeof navigator !== 'undefined' && 'vibrate' in navigator ? (p: number | number[]) => navigator.vibrate(p) : undefined})
  return true
}

export function Hud(p: HudProps) {
  const {w, refs} = p
  const can = {touch: p.touch, reduced: !!p.reduced}
  const root = () => refs.acts?.current ?? null
  const acts = p.touch ? PHONE_ACTIONS : DESK_ACTIONS
  const press = (id: ActionId, e?: RPE<HTMLButtonElement>) => {
    e?.preventDefault()
    const el = e?.currentTarget; if (el) { el.dataset.press = 'true'; window.setTimeout(() => { el.dataset.press = 'false' }, 90) }
    if (pressAct(root(), id, can)) return
    if (id === 'talk') p.onTalk(); else if (id === 'sprint') p.onSprint(true); else if (id === 'cam') p.onCam(); else if (id === 'map') p.onMap(); else p.onBag()
  }
  const quietAct = (id: ActionId) => id === 'sprint' && p.ride && p.ride.mode !== 'walk' && !p.ride.no ? w('hood.ride.fast') : w(id === 'talk' && p.near && p.nearIsThing ? 'hud.act.use' : `hud.act.${id}`)
  // the banner and the place go through the one card queue (never piled on the toasts)
  useEffect(() => { if (p.banner) cardBus.say({id: `banner:${p.banner.id}`, same: `${p.banner.title}|${p.banner.sub ?? ''}`, kind: p.banner.kind === 'major' ? 'popup' : 'toast', view: {t: 'banner', title: p.banner.title, sub: p.banner.sub, thing: p.banner.thing, major: p.banner.kind === 'major'}}) }, [p.banner?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const placeN = useRef(0)
  useEffect(() => { if (p.place) cardBus.say({id: `place:${p.place}:${++placeN.current}`, kind: 'toast', view: {t: 'place', kicker: w('hood.hud.you'), title: p.place}}) }, [p.place]) // eslint-disable-line react-hooks/exhaustive-deps
  // where the reading cluster ends: the lane, the story's chips and stamps (outside the HUD) start under it
  const top = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const r = root(), t = top.current
    if (!r || !t || typeof ResizeObserver === 'undefined') return
    const host = r.parentElement ?? r
    const put = () => { const a = t.getBoundingClientRect(), o = r.getBoundingClientRect().top; host.style.setProperty('--mast-h', `${Math.round(a.height)}px`); host.style.setProperty('--mast-w', `${Math.round(a.width)}px`); host.style.setProperty('--stack-b', `${Math.round(a.bottom - o)}px`) }
    const ro = new ResizeObserver(put); ro.observe(t); put()
    return () => ro.disconnect()
  }, [p.touch]) // eslint-disable-line react-hooks/exhaustive-deps
  const tick = p.feel && (p.feel.clock || p.feel.promises.length > 0 || p.feel.watch || p.feel.carry || p.feel.find)
  const steps = p.steps && p.steps.of > 1 ? <span className={ui.steps} role="img" aria-label={w('hood.hud.objective', {n: String(p.steps.n), m: String(p.steps.of)})}>{Array.from({length: Math.min(8, p.steps.of)}, (_, i) => <i key={i} data-on={i + 1 < p.steps!.n ? 'done' : i + 1 === p.steps!.n ? 'now' : undefined} />)}</span> : null
  // under a mission the way stands by its name; on a free day the line says where he is, so the way goes down to the thing to do
  const way = <span className={ui.way}><i ref={refs.arrow} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l8 19-8-5-8 5z" /></svg></i><bdi ref={refs.dist} /></span>
  return (
    <div ref={refs.acts} className={ui.hud} data-near={!!p.near} data-hidden={p.hidden} data-touch={p.touch} data-hand={p.hand ?? 'right'} data-quiet={!!p.quiet} data-first={!!p.first} data-life="hood-hud">
      <i className={ui.atmos} aria-hidden="true" />
      {p.look && !p.hidden && <div className={ui.lookZone} aria-hidden="true" data-life="hood-look" onPointerDown={p.look.down} onPointerMove={p.look.move} onPointerUp={p.look.up} onPointerCancel={p.look.up} />}
      {/* the stick's ground lies under every button too: drawn after them it took the talk button's tap (owner, 23.12.2026) */}
      {p.touch && <div className={ui.stickZone} data-life="hood-stick" onPointerDown={p.stick.down} onPointerMove={p.stick.move} onPointerUp={p.stick.up} onPointerCancel={p.stick.up} />}

      {/* ── the reading cluster: masthead + stub, the map badge beside it ── */}
      <div ref={top} className={ui.top}>
        <div className={ui.glass + ' ' + ui.mast} dir={langDir(screenLang())} aria-live="polite" data-line={p.title ? 'mission' : 'free'} data-life="hood-job">
          {/* the title: LIFE's mark (a desk), the clock's tag, the mission's name, the way to it */}
          <div className={ui.head}>
            <Wordmark className={ui.mark} />
            <b className={ui.clock} ref={refs.clock} aria-label={w('hood.hud.time')}>17:40</b>
            <div className={ui.titles}><p className={ui.title} data-long={!p.title}>{p.title ?? p.kicker}</p>{p.title && p.kicker && <p className={ui.sub}>{p.kicker}</p>}</div>
            {p.title && way}
            {p.onCut && <button type="button" className={ui.cut + ' min-h-tap'} onClick={p.onCut} aria-label={w('hood.hud.cut.label')} data-life="hood-cut"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l7 7-7 7M12 5l7 7-7 7" /></svg><span>{w('hood.hud.cut')}</span></button>}
          </div>
          {/* the one thing to do now; the notebook opens from it */}
          {p.onNotebook
            ? <button type="button" className={ui.job + ' min-h-tap'} data-free={p.free} onClick={p.onNotebook} aria-label={`${p.objective} · ${w('hood.note.open')}`} data-life="hood-notebook-door"><b key={p.objective} data-long={p.objective.length > 14}>{p.objective}</b>{steps}{!p.title && way}<Icon n="chevron" /></button>
            : <div className={ui.job} data-free={p.free}><b key={p.objective} data-long={p.objective.length > 14}>{p.objective}</b>{steps}{!p.title && way}</div>}
          {tick && (
            <div className={ui.tick} role="status" data-hot={!!p.feel!.clock?.hot} data-life="hood-tick">
              {p.feel!.clock && <b>{p.feel!.clock.late ? w('feel.clock.late') : w(p.feel!.clock.key, {left: mmss(p.feel!.clock.left)})}</b>}
              {p.feel!.promises.map(x => <span key={x.who}>{w(x.kept === null ? 'feel.promise' : x.kept ? 'feel.promise.kept' : 'feel.promise.broke', {who: w(`feel.bond.${x.who}`), left: mmss(x.left)})}</span>)}
              {p.feel!.watch && <span>{w('feel.watch.on')}</span>}
              {p.feel!.carry && <span>{w('feel.carry.on')}</span>}
              {p.feel!.find && <span>{w(`feel.find.${p.feel!.find}`)}</span>}
            </div>
          )}
          {/* the thin status row: what he carries, as icons with counts */}
          <div className={ui.stub} data-life="hood-ticket">
            {p.opening && <Spin w={w} size="sm" />}
            {p.hello && <span className={ui.hello}>{p.hello}</span>}
            {typeof p.heart === 'number' && <span className={ui.thing} data-heart="true" aria-label={w('feel.heart.label')} title={w('feel.heart.label')}><Icon n="heart" /><b>{p.heart}</b></span>}
            {p.album && p.onAlbum && <button type="button" className={ui.thing + ' min-h-tap'} data-whole={p.album.whole} aria-label={w('hood.album.chip', {season: p.album.season, n: String(p.album.n), all: String(p.album.all)}) + (p.album.hand ? ` · ${w('hood.album.chip.hand', {n: String(p.album.hand)})}` : '')} onClick={p.onAlbum} data-life="hood-album-chip"><Icon n="album" /><bdi><b>{p.album.n}</b><small>/{p.album.all}</small></bdi>{!!p.album.hand && <em key={p.album.hand} className={ui.inHand} title={w('hood.album.chip.hand', {n: String(p.album.hand)})}>+{p.album.hand}</em>}</button>}
            <span className={ui.thing} aria-label={w('hood.hud.cash')}><Icon n="coin" /><b>{p.cash}</b></span>
            {typeof p.people === 'number' && p.people > 0 && <span className={ui.thing} aria-label={w('hud.people.label', {n: String(p.people)})} title={w('hud.people.label', {n: String(p.people)})}><Icon n="people" /><b>{p.people}</b></span>}
            <span className={ui.breath} data-meter="breath" data-low="false" aria-hidden="true"><i><u /></i></span>
          </div>
        </div>
        <div className={ui.side}>
          <button type="button" className={ui.mapBtn + ' min-h-tap'} aria-label={w('hood.hud.map')} onClick={p.onMap}>
            <canvas ref={refs.map} width={224} height={224} aria-hidden="true" />
            <svg className={ui.ring} viewBox="0 0 100 100" aria-hidden="true"><circle className={ui.ringBg} cx="50" cy="50" r={RING_R} /><circle ref={refs.ring} className={ui.ringFg} cx="50" cy="50" r={RING_R} strokeDasharray={RING_LEN} strokeDashoffset={RING_LEN} /></svg>
            <kbd aria-hidden="true">{HOTKEYS.map}</kbd>
          </button>
          <button type="button" className={ui.pause + ' min-h-tap'} aria-label={w('hood.hud.pause')} onClick={p.onPause}><Icon n="pause" /><kbd aria-hidden="true">{w('hud.key.esc')}</kbd></button>
          {p.onTable && <button type="button" className={ui.glass + ' ' + ui.iconBtn + ' min-h-tap'} aria-label={w('story.heist.table.hud')} data-life="hood-table-btn" onClick={p.onTable}><Icon n="ticket" /></button>}
        </div>
      </div>

      {/* ── the thumb arc ── */}
      <div className={ui.thumbs}>
        {p.ride && <button type="button" className={ui.glass + ' ' + ui.iconBtn + ' ' + ui.ride + ' min-h-tap'} data-life="hood-ride" data-mode={p.ride.mode} data-no={p.ride.no || undefined} aria-pressed={p.ride.mode !== 'walk'} aria-label={w('hood.ride.hud', {mode: w(`hood.ride.${p.ride.mode}`)}) + (p.ride.no ? `. ${w('hood.ride.off')}. ${w(`hood.ride.no.${p.ride.no}`)}` : '')} onClick={p.ride.onNext}><Icon n={p.ride.mode === 'walk' ? 'walk' : p.ride.mode === 'run' ? 'sprint' : 'bike'} /><span aria-hidden="true">{w(p.ride.no ? 'hood.ride.off' : `hood.ride.${p.ride.mode}`)}</span></button>}
        <div className={ui.glass + ' ' + ui.acts} data-touch={p.touch} role="toolbar" aria-label={w('hud.keys.title')}>
          {acts.map(id => (
            <button key={id} type="button" className={ui.act + ' min-h-tap'} data-act={id} data-id={id} data-state={id === 'cam' && p.cam === 'eyes' ? 'on' : id === 'talk' && !p.near ? 'locked' : id === 'sprint' && p.sprintOn ? 'on' : 'ready'}
              aria-label={quietAct(id) + (id === 'bag' && p.album?.hand ? ` · ${w('hood.album.chip.hand', {n: String(p.album.hand)})}` : '')} aria-pressed={id === 'cam' ? p.cam === 'eyes' : id === 'sprint' ? p.sprintOn : undefined} data-life={`hood-act-${id}`}
              onPointerDown={id === 'talk' || id === 'sprint' ? e => press(id, e) : undefined}
              onClick={id === 'talk' || id === 'sprint' ? (e => { if (e.detail === 0) press(id) }) : () => press(id)}
              {...(id === 'sprint' ? {onPointerUp: () => p.onSprint(false), onPointerLeave: () => p.onSprint(false), onPointerCancel: () => p.onSprint(false), onContextMenu: (e: RME) => e.preventDefault(), onKeyUp: (e: RKE) => { if (e.key === ' ' || e.key === 'Enter') p.onSprint(false) }} : {})}>
              <i className={ui.gauge} aria-hidden="true" />
              <i className={ui.veil} aria-hidden="true" />
              <Icon n={id === 'talk' && p.near && p.nearIsThing ? 'touch' : ICON[id]} />
              <span aria-hidden="true">{quietAct(id)}</span>
              <kbd aria-hidden="true">{HOTKEYS[id]}</kbd>
              {id === 'bag' && !!p.album?.hand && <em key={p.album.hand} className={ui.inHand + ' ' + ui.onBag} aria-hidden="true">+{p.album.hand}</em>}
            </button>
          ))}
        </div>
      </div>

      {/* the thing in reach says so beside itself (the host moves it there); a tap does it */}
      {p.near && <div ref={refs.use} className={ui.use} data-at="rest" data-life="hood-use"><button type="button" className="min-h-tap" dir={langDir(screenLang())} onClick={p.onTalk}>{p.nearThing ? <KeepObject art={p.nearThing.art} id={p.nearThing.id} year={p.nearThing.year} size="s" /> : <i aria-hidden="true"><Icon n={p.nearIsThing ? 'touch' : 'talk'} /></i>}<kbd aria-hidden="true">{HOTKEYS.talk}</kbd><span role="status">{p.near}</span></button></div>}

      {/* speech, and his inner voice: one strip low in the middle, the speaker first */}
      {p.voice && <p className={ui.voice} data-thing={p.voice.thing ? 'true' : undefined} dir={langDir(screenLang())} key={p.voice.id} role="status">{p.voice.thing && <KeepObject art={p.voice.thing.art} id={p.voice.thing.id} year={p.voice.thing.year} size="s" />}<span>{p.voice.who && <b>{p.voice.who}</b>}{p.voice.text}</span></p>}

      {p.touch && (
        <>
          {/* the stick at rest is always there, where the thumb falls (owner, 18.12.2026); it teaches itself until he has walked */}
          {!p.stickAt && <div className={css.lgStickGhost} aria-hidden="true" data-hand={p.hand ?? 'right'} data-learn={p.learn ? 'true' : undefined}><i /><b /></div>}
          {p.stickAt && <div className={css.lgStick} style={{insetBlockStart: p.stickAt.y, insetInlineStart: p.stickAt.x}}><i style={{transform: `translate(${p.stickAt.dx}px, ${p.stickAt.dy}px)`}} /></div>}
        </>
      )}
    </div>
  )
}
