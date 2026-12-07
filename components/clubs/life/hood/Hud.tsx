'use client'
/**
 * LIFE · the game — the HUD over the street (docs/life/ui-language.md). Four corners and an empty middle:
 *   top-left the masthead (clock · chapter · the job), top-right the map and the pause, bottom-left his ticket (his name,
 *   heart, breath, his own things), bottom-right the action bar (stamped round buttons with a ring and a key).
 * What moves every frame (breath, a knock's wait, who is in reach) is written straight onto the elements by the host
 * through `paintActions`, so nothing here re-renders while he plays. States and their rules: lib/life/hood/hud.ts.
 */
import {useEffect, useRef} from 'react'
import type {CSSProperties, KeyboardEvent as RKE, MouseEvent as RME, MutableRefObject, PointerEvent as RPE} from 'react'
import {Icon, type IconName} from './Icons'
import type {FeelHud} from '@/lib/life/hood/story/feel/session'
import {actionView, BREATH_LOW, becameReady, DESK_ACTIONS, haptic, HOTKEYS, PHONE_ACTIONS, pressOutcome, ringDeg, type ActionId, type ActionInput, type ActionState, type HudHand} from '@/lib/life/hood/hud'
import {Spin} from './Spin'
import css from './hood.module.css'
import ui from './hud.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type Banner = {id: number; kind: 'major' | 'minor'; title: string; sub?: string}
export type HudRefs = {arrow: MutableRefObject<HTMLElement | null>; dist: MutableRefObject<HTMLElement | null>; map: MutableRefObject<HTMLCanvasElement | null>; ring: MutableRefObject<SVGCircleElement | null>; clock: MutableRefObject<HTMLElement | null>; /** the HUD's root: the host paints the action bar and the breath through it */ acts?: MutableRefObject<HTMLDivElement | null>}
export const RING_R = 47, RING_LEN = 2 * Math.PI * RING_R

export type HudProps = {
  w: W; refs: HudRefs; hidden: boolean; touch: boolean; cam: 'chase' | 'eyes'; sprintOn: boolean; ghost: boolean; onCoachOk: () => void
  kicker: string; objective: string; free: boolean; hasTarget: boolean
  place: string | null; banner: Banner | null; near: string | null; cash: number
  /** the objective is the notebook's door */ onNotebook?: () => void
  /** the album's page of the season he is living: how many of its men he has (the hunt, said on the glass) */ album?: {season: string; n: number; all: number; whole: boolean} | null; onAlbum?: () => void
  stickAt: {x: number; y: number; dx: number; dy: number} | null
  onMap: () => void; onPause: () => void; onBag: () => void; onCam: () => void; onTalk: () => void; /** the kitchen table, while a big night is ahead (TableCard) */ onTable?: () => void; onSprint: (on: boolean) => void
  stick: {down: (e: RPE<HTMLDivElement>) => void; move: (e: RPE<HTMLDivElement>) => void; up: (e: RPE<HTMLDivElement>) => void}
  /** the feel pass: the open mission's clock and its reason, the promises, the watcher, carrying, a find's warmth */
  feel?: FeelHud | null
  /** his inner voice, one line at a time over the street */
  voice?: {id: number; text: string} | null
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
  /** a play glass is up: the ticket steps back */
  quiet?: boolean
  reduced?: boolean
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const ICON: Record<ActionId, IconName> = {talk: 'talk', sprint: 'sprint', cam: 'eye', map: 'map', bag: 'bag'}

/* ───────────── the host's brush: what moves, written onto the elements ───────────── */

/** paint the action bar and the breath meter from the sim; flashes a button the moment it comes back */
export function paintActions(root: HTMLElement | null, input: ActionInput, label: (id: ActionId, s: ActionState) => string): void {
  if (!root) return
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
  const quietAct = (id: ActionId) => w(`hud.act.${id}`)
  // the phone stacks the ticket under the masthead: measure the masthead (its height and width) and where the stack ends
  const mast = useRef<HTMLDivElement | null>(null), ticket = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const r = root(), m = mast.current, t = ticket.current
    if (!r || !m || typeof ResizeObserver === 'undefined') return
    const host = r.parentElement ?? r // the root: the story's chips and stamps (outside the HUD) read where the stack ends too
    const put = () => { const a = m.getBoundingClientRect(), b = t?.getBoundingClientRect(), top = r.getBoundingClientRect().top; host.style.setProperty('--mast-h', `${Math.round(a.height)}px`); host.style.setProperty('--mast-w', `${Math.round(a.width)}px`); host.style.setProperty('--stack-b', `${Math.round(Math.max(a.bottom, b && b.top < a.bottom + 40 ? b.bottom : 0) - top)}px`) }
    const ro = new ResizeObserver(put); ro.observe(m); if (t) ro.observe(t); put()
    return () => ro.disconnect()
  }, [p.touch]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={refs.acts} className={ui.hud} data-hidden={p.hidden} data-touch={p.touch} data-hand={p.hand ?? 'right'} data-quiet={!!p.quiet} data-life="hood-hud">
      {/* ── top-left: the masthead ── */}
      <div className={ui.corner + ' ' + ui.tl}>
        <div ref={mast} className={ui.glass + ' ' + ui.mast} aria-live="polite" data-life="hood-job">
          <p className={ui.mastTop}><span className={ui.mastDot} aria-hidden="true" /><b ref={refs.clock} aria-label={w('hood.hud.time')}>17:40</b><span>{p.kicker}</span>{p.opening && <Spin w={w} size="sm" />}</p>
          {p.onNotebook
            ? <button type="button" className={ui.job + ' min-h-tap'} data-free={p.free} onClick={p.onNotebook} aria-label={w('hood.note.open')} data-life="hood-notebook-door"><b>{p.objective}</b></button>
            : <div className={ui.job} data-free={p.free}><b>{p.objective}</b></div>}
          <span className={ui.way}><i ref={refs.arrow} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l8 19-8-5-8 5z" /></svg></i><bdi ref={refs.dist} /></span>
          {p.feel && (p.feel.clock || p.feel.promises.length > 0 || p.feel.watch || p.feel.carry || p.feel.find) && (
            <div className={ui.tick} role="status" data-hot={!!p.feel.clock?.hot} data-life="hood-tick">
              {p.feel.clock && <b>{p.feel.clock.late ? w('feel.clock.late') : w(p.feel.clock.key, {left: mmss(p.feel.clock.left)})}</b>}
              {p.feel.promises.map(x => <span key={x.who}>{w(x.kept === null ? 'feel.promise' : x.kept ? 'feel.promise.kept' : 'feel.promise.broke', {who: w(`feel.bond.${x.who}`), left: mmss(x.left)})}</span>)}
              {p.feel.watch && <span>{w('feel.watch.on')}</span>}
              {p.feel.carry && <span>{w('feel.carry.on')}</span>}
              {p.feel.find && <span>{w(`feel.find.${p.feel.find}`)}</span>}
            </div>
          )}
        </div>
      </div>

      {/* ── top-right: the map, the pause ── */}
      <div className={ui.corner + ' ' + ui.tr}>
        <button type="button" className={ui.mapBtn + ' min-h-tap'} aria-label={w('hood.hud.map')} onClick={p.onMap}>
          <canvas ref={refs.map} width={224} height={224} aria-hidden="true" />
          <svg className={ui.ring} viewBox="0 0 100 100" aria-hidden="true"><circle className={ui.ringBg} cx="50" cy="50" r={RING_R} /><circle ref={refs.ring} className={ui.ringFg} cx="50" cy="50" r={RING_R} strokeDasharray={RING_LEN} strokeDashoffset={RING_LEN} /></svg>
        </button>
        <div className={ui.trRow}>
          <button type="button" className={ui.glass + ' ' + ui.iconBtn + ' min-h-tap'} aria-label={w('hood.hud.pause')} onClick={p.onPause}><Icon n="pause" /><kbd aria-hidden="true">{w('hud.key.esc')}</kbd></button>
          {p.onTable && <button type="button" className={ui.glass + ' ' + ui.iconBtn + ' min-h-tap'} aria-label={w('story.heist.table.hud')} data-life="hood-table-btn" onClick={p.onTable}><Icon n="ticket" /></button>}
        </div>
      </div>

      {/* ── bottom-left: his ticket ── */}
      <div className={ui.corner + ' ' + ui.bl}>
        <div ref={ticket} className={ui.glass + ' ' + ui.ticket} data-life="hood-ticket">
          <p className={ui.hello}><b>{p.hello ?? w('hud.hello.anon')}</b><small>{w('hud.you')}</small></p>
          <div className={ui.meters}>
            {typeof p.heart === 'number' && <span className={ui.meter} aria-label={w('feel.heart.label')} title={w('feel.heart.label')}><span>{w('hud.heart')}</span><i aria-hidden="true"><u style={{'--v': Math.max(0.04, p.heart / 100)} as CSSProperties} /></i><b>{p.heart}</b></span>}
            <span className={ui.meter} data-meter="breath" data-low="false" aria-hidden="true"><span>{w('hud.breath')}</span><i><u /></i><b /></span>
          </div>
          <div className={ui.things}>
            <button type="button" className={ui.thing + ' min-h-tap'} aria-label={w('hood.hud.bag')} onClick={p.onBag} data-life="hood-bag-chip" data-word="true"><Icon n="bag" /><span>{w('hud.bag')}</span></button>
            {p.album && p.onAlbum && <button type="button" className={ui.thing + ' min-h-tap'} data-whole={p.album.whole} aria-label={w('hood.album.chip', {season: p.album.season, n: String(p.album.n), all: String(p.album.all)})} onClick={p.onAlbum} data-life="hood-album-chip"><Icon n="album" /><b>{p.album.n}</b>/{p.album.all}</button>}
            <span className={ui.thing} aria-label={w('hood.hud.cash')}><Icon n="coin" /><b>{p.cash}</b></span>
            {typeof p.people === 'number' && p.people > 0 && <span className={ui.thing} aria-label={w('hud.people.label', {n: String(p.people)})} title={w('hud.people.label', {n: String(p.people)})}><Icon n="people" /><b>{p.people}</b></span>}
          </div>
        </div>
      </div>

      {/* ── bottom-right: the action bar ── */}
      <div className={ui.corner + ' ' + ui.br}>
        {p.near && <div className={ui.glass + ' ' + ui.reach} role="status">{p.touch ? <i aria-hidden="true"><Icon n="talk" /></i> : <kbd>{HOTKEYS.talk}</kbd>}<span>{p.near}</span></div>}
        <div className={ui.acts + (p.touch ? '' : ' ' + ui.glass)} data-touch={p.touch} role="toolbar" aria-label={w('hud.keys.title')}>
          {acts.map(id => (
            <button key={id} type="button" className={ui.act + ' min-h-tap'} data-act={id} data-id={id} data-state={id === 'cam' && p.cam === 'eyes' ? 'on' : id === 'talk' && !p.near ? 'locked' : id === 'sprint' && p.sprintOn ? 'on' : 'ready'}
              aria-label={quietAct(id)} aria-pressed={id === 'cam' ? p.cam === 'eyes' : id === 'sprint' ? p.sprintOn : undefined} data-life={`hood-act-${id}`}
              onPointerDown={id === 'talk' || id === 'sprint' ? e => press(id, e) : undefined}
              onClick={id === 'talk' || id === 'sprint' ? (e => { if (e.detail === 0) press(id) }) : () => press(id)}
              {...(id === 'sprint' ? {onPointerUp: () => p.onSprint(false), onPointerLeave: () => p.onSprint(false), onPointerCancel: () => p.onSprint(false), onContextMenu: (e: RME) => e.preventDefault(), onKeyUp: (e: RKE) => { if (e.key === ' ' || e.key === 'Enter') p.onSprint(false) }} : {})}>
              <i className={ui.gauge} aria-hidden="true" />
              <i className={ui.veil} aria-hidden="true" />
              <Icon n={ICON[id]} />
              <span aria-hidden="true">{quietAct(id)}</span>
              <kbd aria-hidden="true">{HOTKEYS[id]}</kbd>
              <i className={ui.badge} aria-hidden="true"><Icon n="lock" /></i>
            </button>
          ))}
        </div>
      </div>

      {/* ── the transient lines: under the masthead or at the foot, never in the middle ── */}
      {(p.banner || p.place) && <div className={ui.top}>
        {p.banner && <div className={ui.banner} key={p.banner.id} role="status" data-kind={p.banner.kind}><b>{p.banner.title}</b>{p.banner.sub && <span>{p.banner.sub}</span>}</div>}
        {!p.banner && p.place && <div className={ui.glass + ' ' + ui.place} key={p.place} data-life="hood-place"><small>{w('hood.hud.you')}</small><b>{p.place}</b></div>}
      </div>}
      {p.voice && <p className={ui.glass + ' ' + ui.voice} key={p.voice.id} role="status">{p.voice.text}</p>}

      {p.touch && (
        <>
          {p.ghost && <div className={css.lgStickGhost} aria-hidden="true" data-hand={p.hand ?? 'right'}><i /></div>}
          {p.ghost && <div className={ui.glass + ' ' + ui.coach} role="status"><p>{w('hood.coach')}</p><button type="button" className="min-h-tap" onClick={p.onCoachOk}>{w('hood.coach.ok')}</button></div>}
          <div className={ui.stickZone} onPointerDown={p.stick.down} onPointerMove={p.stick.move} onPointerUp={p.stick.up} onPointerCancel={p.stick.up} />
          {p.stickAt && <div className={css.lgStick} style={{insetBlockStart: p.stickAt.y, insetInlineStart: p.stickAt.x}}><i style={{transform: `translate(${p.stickAt.dx}px, ${p.stickAt.dy}px)`}} /></div>}
        </>
      )}
    </div>
  )
}
