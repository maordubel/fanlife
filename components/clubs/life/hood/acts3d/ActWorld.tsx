'use client'
/**
 * LIFE · the game — THE ACT IN THE STREET (`lib/life/hood/acts3d`): the physical acts played with his own body where he
 * stands, framed by the ACT SHELL every act shares (`acts/ActShell.tsx`: intro, 3 · 2 · 1 · GO, the HUD, the stars).
 * The shell's playfield here is the street itself: the glass over it is see-through, and this component feeds his finger
 * to the act (projected through the act's lens onto the wall, the paving, the goal mouth), steps the act, and hands the
 * frame to the stage (`frameRef` → View.arena), which glides the camera to the act's framing, poses him and draws the
 * props. Under the intro the act plays itself (its tap way), so a stranger sees what happens before he plays. When it
 * is over the frame goes null and the street's own camera takes him back, with nothing loaded.
 *
 * Over it runs the acts' JUICE (`acts/juice.ts`): the hit-stop holds the act still for a heartbeat, the lens shakes a
 * little on a slip (never under reduced motion), chalk, sparks and dust fly in the street, a sound and a buzz.
 */
import {useCallback, useEffect, useRef, useState, type CSSProperties} from 'react'
import {def3d, endsAt, frameOf, lensNow, newAct3d, placeSaid, shaped, type Act3dState, type Anchor, type ArenaFrame, type L3} from '@/lib/life/hood/acts3d'
import type {ActCall, ArenaCam} from '@/lib/life/hood/acts3d/types'
import {carryTilt, type CarryS} from '@/lib/life/hood/acts3d/carry'
import {liveCue} from '@/lib/life/hood/acts/touchGuide'
import {dive,KICK3, type KickS} from '@/lib/life/hood/acts3d/kick'
import {friskDots, type FriskS} from '@/lib/life/hood/acts3d/frisk'
import {ghostHand, type ChantS} from '@/lib/life/hood/acts3d/chant'
import {RUN, type RunS} from '@/lib/life/hood/acts3d/run'
import {glassOf, touchOn} from '@/lib/life/hood/acts3d/project'
import {sneakPins, type SneakS} from '@/lib/life/hood/acts3d/sneak'
import type {ConvoyS} from '@/lib/life/hood/acts3d/convoy'
import type {MarchS} from '@/lib/life/hood/acts3d/march'
import {clockOf, type WakeS} from '@/lib/life/hood/acts3d/wake'
import {release, type CapoS} from '@/lib/life/hood/acts3d/capo'
import type {ClothS} from '@/lib/life/hood/acts3d/cloth'
import {mosaicGhost, type MosaicS} from '@/lib/life/hood/acts3d/mosaic'
import type {PressS} from '@/lib/life/hood/acts3d/press'
import type {StallS} from '@/lib/life/hood/acts3d/stall'
import type {SwapS} from '@/lib/life/hood/acts3d/swap'
import type {RallyS} from '@/lib/life/hood/acts3d/rally'
import type {CapsS} from '@/lib/life/hood/acts3d/caps'
import type {MovesS} from '@/lib/life/hood/acts3d/moves'
import type {TossS} from '@/lib/life/hood/acts3d/ballback'
import type {PawS} from '@/lib/life/hood/acts3d/shelter'
import type {HandS} from '@/lib/life/hood/acts3d/hand'
import {drop, type CabS} from '@/lib/life/hood/acts3d/cab'
import type {MarkS} from '@/lib/life/hood/acts3d/mark'
import type {UpS} from '@/lib/life/hood/acts3d/shoulders'
import type {RideS} from '@/lib/life/hood/acts3d/drive'
import type {BusS} from '@/lib/life/hood/acts3d/bus'
import type {RoofS} from '@/lib/life/hood/acts3d/roof'
import {takenHome, type Went} from '@/lib/life/hood/acts3d/plug'
import {plugOf} from '@/lib/life/hood/acts3d/plugs'
import {hud3d, stat3d, story3d, streak3d, wordOf} from '@/lib/life/hood/acts3d/shell3d'
import {actSound, actStamp} from '@/lib/life/hood/acts/cue'
import {airOf, entryFilm as entryFilmOf, exitOf, filmCam, filmLength} from '@/lib/life/hood/acts3d/film'
import {sfx} from '@/lib/life/hood/sfx'
import {juiceCues, juiceStep, juiceTouch, newJuice} from '@/lib/life/hood/acts/juice'
import {DEMO, introGoalKey, starsWon} from '@/lib/life/hood/acts/shell'
import type {ActCue, ActResult} from '@/lib/life/hood/acts/acts'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {useActFlow} from '../acts/ActShell'
import {GlassShell} from '../acts/GlassShell'
import {thingOnCard} from '@/lib/life/hood/saidThing'
import {KeepObject} from '../KeepObject'
import css from './acts3d.module.css'
import {actControl, controlValue, controlsNow, controlsOf} from '@/lib/life/hood/acts/controls'
import {keyDown, keyUp} from '@/lib/life/hood/acts3d/keys'
import type {ActStage} from '@/lib/life/hood/acts/stage'

type W = (k: string, extra?: Record<string, string>) => string
/** seconds he takes to walk to his mark while the lens glides to the act's framing */
export const ENTRY_S = 1.4
/** the last touch is seen from where he played it, then the film takes the picture */
const EXIT_WAIT = 0.7
/** how many more goes an act offers after a result short of three stars */
export const WORLD_AGAIN = 2
/** how often the intro's demo presses the tap way (the act plays itself under the title) */
const DEMO_TAP: Partial<Record<Act3dState['kind'], number>> = {kick: 1.5, carry: 0.7, run: 0.5, rope: 0.9, chant: 0.4, spray: 1, /** the place is his to find: the title never plays it for him */ frisk: 1e9, sneak: 1.4, convoy: 1, march: 1, wake: 1, cloth: 0.8, mosaic: 0.35, press: 0.5, capo: 0.7, stall: 0.8, swap: 0.9, toss: 1.2, paw: 0.7, hand: 0.6, cab: 1.1, mark: 0.35, up: 0.9, ride: 1, bus: 1.7, rally: 0.12, caps: 1.6, moves: 0.9, roof: 0.45}

/** an act that comes back as another job has that job's own name and line */
const VARIANT: Readonly<Record<string, string>> = {'sneak.pyro': 'pyro', 'sneak.friend': 'friend', 'convoy.market': 'market', 'march.dad': 'dad'}

/** the shot the ghost finger shows, drawn as far as `k` (0..1; past 1 it holds) */
function ghostLine(s: KickS, lens: ArenaCam, aspect: number, k: number): {x: number; y: number}[] {
  const a = glassOf(lens, aspect, s.ball.p), z = glassOf(lens, aspect, {u: -0.95, y: 0.9, v: KICK3.goalV})
  const n = Math.max(2, Math.round(24 * Math.min(1, k)))
  return Array.from({length: n}, (_, i) => { const q = i / 23; return {x: a.x + (z.x - a.x) * q + 0.13 * Math.sin(Math.PI * q) * Math.sign(a.x - z.x), y: a.y + (z.y - a.y) * q} })
}

export function ActWorld({w, act, seed, mode, v, coast, tall, level = 0, reduced = false, times, best, stage, anchor, from, frameRef, onDone}: {
  w: W; act: ActId; seed: number; mode?: string; v?: string; level?: number; reduced?: boolean
  /** how often he has done this job, and the best he ever did at it (a plug's `record`) */
  times?: number; best?: number
  /** the sea is a run away in this town (`city/index.ts → seaClose`) */
  coast?: boolean
  /** how tall he is today, in metres: what he says stands over his own head at six and at sixty */
  tall?: number
  /** where it is played (`acts/stage.ts`): the street itself is the set; the intro says where he is */
  stage?: ActStage
  /** where the act is played (`anchorFor`), and where he stood when it opened (he walks from there to his mark) */
  anchor: Anchor; from: L3
  /** the stage reads the act's frame from here every picture (null: the street's own camera) */
  frameRef: {current: ArenaFrame | null}
  onDone: (r: ActResult, end: {x: number; z: number} | null) => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const make = useCallback((sd: number, again?: {best?: number}) => shaped(newAct3d(act, {seed: sd, level, mode, v, coast, times, best: again?.best ?? best, ...(again ? {again: true} : {}), still: reduced}), typeof window === 'undefined' ? 0 : window.innerWidth / window.innerHeight), [act, level, mode, v, coast, times, best, reduced])
  const [st] = useState(()=>({current:make(seed)})), [demo] = useState(()=>({current:make(DEMO.seed)})), demoT = useRef(0), demoEnd = useRef(0)
  /** nobody stands in the picture yet (stage.ts): the film and the act wait, five seconds at the very most */
  const hold = useRef({on: true}), held = useRef(0)
  const [juice] = useState(()=>({current:newJuice()})), still = useRef(reduced), life = useRef(0), stamped = useRef(false)
  // the act's film (film.ts): its entry under the title, its exit after the last touch
  const entryFilm = useRef(entryFilmOf(act, demo.current, tall)), exitFilm = useRef<ReturnType<typeof exitOf> | null>(null), exitT = useRef(0), shotOn = useRef(-1)
  const view = useRef({aspect: 0.5, center: {x: 0.5, y: 0.5}})
  const [, setTick] = useState(0), [goes, setGoes] = useState(0), [finger, setFinger] = useState<{x: number; y: number} | null>(null)
  const flow = useActFlow({reduced, calm: !!plugOf(def3d(act).kind)?.calm})
  const paused=useRef(false);paused.current=flow.paused
  const phase = useRef(flow.phase); phase.current = flow.phase
  const finish = useRef(flow.finish); finish.current = flow.finish
  const begin = useRef(flow.start); begin.current = flow.start
  const d = def3d(act), own1 = plugOf(d.kind)
  const feel = (evs: ActCue[], src: 'touch' | 'step', at: {x: number; y: number} | null = null) => { if (evs.length) { actSound(evs); juiceCues(juice.current, evs, src, at) } }

  useEffect(() => {
    let raf = 0, prev = performance.now()
    still.current = reduced || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    const loop = (now: number) => {
      const gone = Math.min(0.05, (now - prev) / 1000), wait = hold.current.on && held.current < 5, dt = wait ? 0 : gone; prev = now
      if (wait) held.current += gone
      life.current += dt
      // the part of the glass the street is seen through (the shell's stub covers the rest): the act is framed in its middle
      const box = wrap.current, field = box?.querySelector('[data-life="act-field"]')
      if (box) { const r = box.getBoundingClientRect(), f = field?.getBoundingClientRect(); if (r.height > 0) { view.current = {aspect: r.width / r.height, center: f && f.height > 40 ? {x: (f.left + f.width / 2 - r.left) / r.width, y: (f.top + f.height / 2 - r.top) / r.height} : {x: 0.5, y: 0.5}}; shaped(st.current, view.current.aspect) } }
      if(paused.current||document.hidden){if(st.current.kind==='kick')(st.current as KickS).charge=null;raf=requestAnimationFrame(loop);return}
      const ph = phase.current, j = juice.current
      let s = st.current
      if (wait) { if (ph === 'intro') s = demo.current }
      else if (ph === 'intro') {
        // the film leads in and the act begins in its last frame: nobody presses anything (rule life-one-yes). With motion turned down he reads the goal, and it begins
        if (life.current > (still.current ? 2 : Math.max(ENTRY_S, filmLength(entryFilm.current)) + 0.1)) begin.current()
        // (until then the act plays itself, its tap way, silent)
        s = demo.current
        if (life.current > Math.max(ENTRY_S, still.current ? 0 : filmLength(entryFilm.current)) && !s.done) { demoT.current += dt; if (demoT.current >= (plugOf(s.kind)?.demo ?? DEMO_TAP[s.kind] ?? 1)) { demoT.current = 0; d.tap(s) } d.step(s, dt) }
        if (s.done && (demoEnd.current += dt) > 1.5) { demo.current = make(DEMO.seed); demoT.current = 0; demoEnd.current = 0 }
      } else {
        const {frozen} = juiceStep(j, dt, null, s.done)
        // a goal is seen twice as long as it takes: the world slows for a breath as the net takes it
        const big = (s as unknown as {call?: ActCall | null}).call, slow = !still.current && s.kind === 'kick' && big?.good && s.t - big.at < 0.3 ? 0.32 : 1
        // the hit-stop: on a hit the act stands still for a heartbeat (60–90 ms); the street goes on
        if (ph === 'play' && !frozen && !s.done) feel(d.step(s, dt * slow), 'step')
        if (ph === 'play' && s.done && !stamped.current) { stamped.current = true; actStamp(d.result(s).tier ?? 'missed'); window.setTimeout(() => finish.current(), still.current ? 0 : 1250) }
      }
      const sh = still.current || j.shake <= 0 || ph === 'intro' ? {u: 0, y: 0} : {u: Math.sin(now * 0.091) * 0.07 * j.shake, y: Math.cos(now * 0.077) * 0.05 * j.shake}
      const k = Math.min(1, life.current / ENTRY_S)
      let film: ReturnType<typeof filmCam> = null
      if (!still.current) {
        if (ph === 'intro') film = filmCam(entryFilm.current, life.current)
        else if (s.done && (ph === 'play' || ph === 'result')) {
          exitT.current += dt
          if (exitT.current > EXIT_WAIT) film = filmCam(exitFilm.current ??= exitOf(s, d.hero(s).at, (d.stars(s) ?? 0) >= 2), exitT.current - EXIT_WAIT, true)
        }
      }
      if (!film && ph === 'intro') shotOn.current = -1
      if (film && ph === 'intro' && film.i !== shotOn.current) { shotOn.current = film.i; const c = entryFilm.current[film.i]?.cue; if (c) sfx(c) }
      frameRef.current = frameOf(s, anchor, {aspect: view.current.aspect, center: view.current.center, still: still.current, entry: k < 1 ? {k: still.current ? 1 : k, from} : null, shake: sh, film: film?.cam ?? null, ...(ph === 'intro' ? {filmT: life.current} : {}), air: airOf(s, ph), hold: hold.current})
      setTick(t => (t + 1) % 1e6)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    // the phone tilted carries the stack as well as the finger does
    const tilt = (e: DeviceOrientationEvent) => { if (!paused.current && st.current.kind === 'carry' && phase.current === 'play' && e.gamma !== null) carryTilt(st.current as CarryS, e.gamma) }
    window.addEventListener('deviceorientation', tilt)
    // the QA stand (software GL runs at a few frames a second): read the act, and play its clock forward in one go
    const qa = window as unknown as {__hoodShell?: unknown; __act3d?: unknown}
    if (qa.__hoodShell) qa.__act3d = {act: () => act, state: () => st.current, phase: () => phase.current, frame: () => frameRef.current, film: (t: number, exit = false) => { if (exit) exitT.current = t; else life.current = t },
      ff: (secs: number, tapEvery = 0) => { const s = st.current; let k = 0; for (let t = 0; t < secs && !s.done; t += 1 / 60) { if (tapEvery && (k += 1 / 60) >= tapEvery) { k = 0; d.tap(s) } d.step(s, 1 / 60) } return s.done }}
    return () => { cancelAnimationFrame(raf); window.removeEventListener('deviceorientation', tilt); frameRef.current = null; if (qa.__act3d) delete qa.__act3d }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // U35 on a keyboard: arrows or A step the aim, Space is held for the power and let go to strike
  useEffect(() => {
    const ctl = controlsOf(act); if (!ctl.length) return
    // (two of an act's buttons may share a key: the one on the glass now is the one that is meant)
    const find = (k: string) => { const all = ctl.filter(c => c.keys.includes(k) || c.keys.includes(k.toLowerCase())), now = all.length > 1 ? controlsNow(st.current).map(c => c.id) : []; return all.find(c => now.includes(c.id)) ?? all[0] }
    const down = (e: KeyboardEvent) => { const k = st.current as KickS; if (k.kind === 'kick' && k.his && flow.phase === 'play' && !flow.paused && /^Arrow(Left|Right|Down)$/.test(e.key)) { e.preventDefault(); feel(dive(k, e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0), 'touch', null); return }
      const c = find(e.key), on = keyDown({phase: flow.phase, paused: flow.paused, done: st.current.done, known: !!c, repeat: e.repeat, presses: e.key === ' ' || e.key === 'Enter', /* one touch is one press: a key held down does not play the wall */ once: !!c?.hold || st.current.kind === 'rally' || !!plugOf(st.current.kind)})
      if (on !== 'page') e.preventDefault(); if (c && on === 'game') feel(actControl(st.current as never, c.id, true), 'touch', null) }
    const up = (e: KeyboardEvent) => { const c = find(e.key); if (keyUp({phase: flow.phase, paused: flow.paused, done: st.current.done, held: !!c?.hold}) !== 'game') return; e.preventDefault(); feel(actControl(st.current as never, c!.id, false), 'touch', null) }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const s = st.current, playing = !flow.paused && flow.phase === 'play' && !s.done, {aspect, center} = view.current
  /** a finger on the glass, 0..1 of the whole glass (the 3D picture is the whole glass, whatever covers part of it) */
  const pt = (e: React.PointerEvent) => { const r = wrap.current!.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height} }
  const lens = lensNow(s, aspect, center, still.current)
  /** where the finger meets the act's aim plane, through the act's own (unshaken) lens */
  const aimOf = (p: {x: number; y: number}) => { const pl = d.plane(s); return pl ? touchOn(lens, aspect, p.x, p.y, pl) : null }
  const touch = (k: 'down' | 'move' | 'up', e: React.PointerEvent) => {
    // two thumbs only where the game has two things to hit (the drum and the horn)
    if (!playing || (!e.isPrimary && s.kind !== 'wake')) return
    const p = pt(e)
    if (k === 'down') { e.currentTarget.setPointerCapture(e.pointerId); juiceTouch(juice.current, p) }
    if (k === 'move' && !e.buttons && e.pointerType !== 'touch') return
    setFinger(k === 'up' ? null : p)
    feel(d.input(s, {k, p, t: e.timeStamp, aim: aimOf(p), aspect, id: e.pointerId}), 'touch', p)
  }
  const thumb=(i:number)=>{
    if(!playing)return
    const a={x:.5,y:.48},b=s.kind==='rope'?{x:.5,y:.82}:s.kind==='run'?[{x:.12,y:.48},{x:.5,y:.1},{x:.88,y:.48}][i]!:s.kind==='kick'?[{x:.12,y:.48},a,{x:.88,y:.48}][i]!:a
    const t=performance.now()
    for(const k of ['down','up'] as const)feel(d.input(s,{k,p:k==='down'?a:b,t,aim:null}),'touch',b)
  }
  /** the finger is gone (the glass took it, or the game stands still): nothing is held, and nothing is shot */
  const letGo=()=>{setFinger(null)
    const own=plugOf(s.kind);if(own){own.cancel(s);return}
    // the keys and the buttons held on the glass, and a call in the middle of the breath
    if(s.kind==='run')(s as RunS).held=false;else if(s.kind==='frisk')(s as FriskS).hold=false;else if(s.kind==='sneak')(s as SneakS).keys=[];else if(s.kind==='convoy')(s as ConvoyS).keys=[];else if(s.kind==='march')(s as MarchS).key=false;else if(s.kind==='capo')(s as CapoS).callT=null
    if(shot){shot.swipe=null;shot.power=null;shot.aim=null;shot.draw=null}else if(s.kind==='rally')(s as RallyS).draw=null;else if(s.kind==='caps'){const x=s as CapsS;x.pull=null;x.aim=null;x.charge=null}else if(s.kind==='moves')(s as MovesS).draw=null;else if(s.kind==='chant')(s as ChantS).hand=null;else if(s.kind==='run')(s as RunS).swipe=null;else if(s.kind==='carry'){const c=s as CarryS;c.walking=false;c.hands=0;c.grab=null}else if(s.kind==='sneak'){const q=s as SneakS;q.press=null;q.pull=null}else if(s.kind==='convoy')(s as ConvoyS).hand=null;else if(s.kind==='march')(s as MarchS).press=null;else if(s.kind==='wake')(s as WakeS).press={};else if(s.kind==='hand')(s as HandS).finger=null;else if(s.kind==='cab')drop(s as CabS,null);else if(s.kind==='mark')(s as MarkS).draw=null;else if(s.kind==='up'){(s as UpS).point=null;(s as UpS).hold=false}else if(s.kind==='ride'){(s as RideS).touch=null;(s as RideS).foot=0}else if(s.kind==='bus')(s as BusS).draw=null;else if(s.kind==='roof'){const r=s as RoofS;r.from=null;r.held=false;r.thumb=null}else if(s.kind==='stall')(s as StallS).grab=null;else if(s.kind==='swap'){const p=s as SwapS;p.touch=null;p.swipe=[];p.pull=0}else if(s.kind==='toss'){const p=s as TossS;p.draw=null;p.pull=null}else if(s.kind==='paw'){const p=s as PawS;p.finger=null;p.stroke=null}else if(s.kind==='cloth')(s as ClothS).aim=null;else if(s.kind==='mosaic')(s as MosaicS).hand=null;else if(s.kind==='press'){const p=s as PressS;p.grab=null;p.ang=null}else if(s.kind==='capo')release(s as CapoS)}
  // a finger or a key let go while the game stands still is never heard: what was held is let go as it stops
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(()=>{if(flow.paused)letGo()},[flow.paused])
  const end = (): {x: number; z: number} | null => { const f = frameRef.current; return f ? endsAt(st.current.kind, f.anchor, f.hero.at) : null }
  /** what he already did stands: leaving in the middle of another go keeps the last one he finished */
  const kept = useRef<Went | null>(null), taken = () => takenHome(kept.current, {r: d.result(st.current), stars: d.stars(st.current) ?? 0}, {done: st.current.done, again: own1?.again, record: own1?.record})
  const retry = () => { if (st.current.done) kept.current = taken(); const top = own1?.record ? kept.current?.r.flags[own1.record] : undefined; st.current = make(seed + goes + 1, typeof top === 'number' ? {best: top} : {}); juice.current = newJuice(); stamped.current = false; exitFilm.current = null; exitT.current = 0; setGoes(goes + 1); flow.retry() }
  const result = s.done ? d.result(s) : null
  const kind0 = s.kind
  const outcome = result && flow.phase === 'result' ? {tier: result.tier ?? 'missed', /* the stars he really won: one goal in five came home with two (26.12.2026) */ stars: starsWon(d.stars(s)), stat: stat3d(s), story: story3d(act, result), progress: d.meter(s), none: !!plugOf(kind0)?.none?.(s) || (kind0 === 'frisk' && (s as FriskS).found) || (kind0 === 'run' && (s as RunS).way === 'leave') || (kind0 === 'wake' && (s as WakeS).phase === 'caught') || (kind0 === 'sneak' && (s as SneakS).lost)} : null
  // the shell's words, with the street's own intro (its kicker, and the act's goal as it is played here)
  const how = s.kind === 'sneak' ? 'sneak.' + (s as SneakS).job : s.kind === 'convoy' ? 'convoy.' + ((s as ConvoyS).market ? 'market' : 'parade') : s.kind === 'march' ? 'march.' + (s as MarchS).way : s.kind
  // the one the end asked leads it; everybody else starts it from his row, under its own name (story/call.ts)
  const leads = s.kind === 'chant' && (s as ChantS).lead
  const own = (key: string) => wordOf(key, v)
  // (`said` is handed the words, or nothing but the keys: the shell draws what the line it really says names)
  const said = (w: W) => { const sw: W = (key, extra) => { const at = key === introGoalKey(act) ? `story.act3d.do.${act}` : key; return own(at) !== at ? w(own(at), extra) : named(key, extra) }
    const named: W = (key, extra) => leads && key === `story.act.${act}.title` ? w(`story.act.${act}.lead.title`) : leads && key === introGoalKey(act) ? w(`story.act.${act}.lead.do`) : key === 'story.act.' + act + '.how' ? w('story.act3d.how.' + how) : s.kind === 'run' && key === 'story.act.' + act + '.title' ? w('story.act3d.title.run') : key === introGoalKey(act) ? w(`story.act3d.do.${act}${VARIANT[how] ? '.' + VARIANT[how] : ''}`) : key === 'story.act.shell.kicker' ? w('story.act3d.ui.kicker') : (key === `story.act.${act}.title` || key === `story.act.${act}.cut.2`) && VARIANT[how] ? w(`${key}.${VARIANT[how]}`) : w(key, extra)
    return sw }
  const sw = said(w), keyOf = said(k => k)

  // the pins over the street: the swipe's power against the band; the bus's clock; the stack's lean
  const kind = s.kind
  const shot=kind==='kick'?s as KickS:null
  const busPin = kind === 'run' && (s as RunS).way === 'bus' ? glassOf(lens, aspect, {u: RUN.busU, y: 3.8, v: (s as RunS).busV - 4}) : null
  // the line of the hand stands at the top: nobody speaks on it, and nobody speaks over a face
  const cueUp = playing && !s.done
  // what the friend in it says, over his own head (or from behind, when he is behind you)
  const lastCall = (s as unknown as {call?: ActCall | null}).call
  const bark = (playing || s.done) && !(lastCall && s.t - lastCall.at < 1.2) ? d.say?.(s) ?? null : null, mateAt = bark ? (bark.who === 'hero' ? frameRef.current?.hero.at : frameRef.current?.cast.find(c => c.who === bark.who)?.at) : null
  const low = !!bark && bark.who !== 'hero' && !!frameRef.current?.cast.some(c => c.who === bark.who && (c.pose.sit || c.pose.knees)) // (who sits or kneels speaks from lower)
  const named = bark ? thingOnCard(null, bark.key) : undefined, barkThing = named?.id === 'bag' ? undefined : named // (the bag he shouts about is in the picture, in its own colour)
  const overHead = (y: number) => mateAt ? glassOf(lens, aspect, {u: mateAt.u, y: mateAt.y + y, v: mateAt.v}) : null, usual = bark ? overHead((bark.who === 'hero' && tall ? tall + 0.2 : undefined) ?? plugOf(kind)?.mouth?.(bark.who, s) ?? (kind === 'ride' ? 1.42 : /* he crouches over his pack, close: over his hair, never on the face of the card you judge (26.12.2026) */ kind === 'swap' && ['show', 'riffle', 'answer'].includes((s as SwapS).phase) ? ((s as SwapS).v === 'cafe' ? 1.49 : 1) : kind === 'hush' && low ? 1.55 : kind === 'up' && bark.who === 'kid' ? 0.98 : 2)) : null, /* no room for it up there: his own line hangs right over his hair, not at his feet */ close = bark?.who === 'hero' && tall && usual?.front && usual.y <= 0.2 ? overHead(tall + 0.04) : null
  const mouth = close ?? usual, /* while he picks a place on himself, nothing is said over him: the line sits at his feet */ feet = kind === 'frisk' && ['pick', 'end'].includes((s as FriskS).phase), /* his thumb follows the voice: what is said there stands under it */ roofLine = (kind === 'roof' && (s as RoofS).phase === 'line') || /* over the head of whoever rides behind him it lay across the one you steer (26.12.2026) */ (kind === 'convoy' && !s.done), heard = !feet && !roofLine && !own1?.under?.(s as never) && !!mouth?.front && mouth.x > 0.02 && mouth.x < 0.98 && mouth.y > (cueUp ? 0.2 : 0.12) && mouth.y < 0.8
  // his head is at the top of the glass: the words go under the picture, never across it
  const under = roofLine || (!!bark && !!own1?.under?.(s as never)) || (!heard && !feet && !!mouth?.front && mouth.x > 0.02 && mouth.x < 0.98 && mouth.y <= 0.2)
  // somebody out of the picture is a voice: it has no tail (it would point at him), and it comes from the side they are on
  const aside = !heard && !under && !feet && mouth?.front ? (mouth.x <= 0.02 ? '36%' : mouth.x >= 0.98 ? '64%' : null) : null
  const busLeft = kind === 'run' ? Math.max(0, (s as RunS).depart - s.t) : 0
  // the word stamped over the picture on a big moment, and how hard the road rushes past
  const last = (s as unknown as {call?: ActCall | null}).call ?? null, called = last && flow.phase === 'play' && !flow.paused && (s.done || s.t - last.at < 1.15) ? last : null
  const rush = kind === 'run' && playing && !still.current ? Math.max(0, ((s as RunS).speed - RUN.jog) / (RUN.max - RUN.jog)) * ((s as RunS).stumble > 0 ? 0 : 1) : 0
  const cue = liveCue(act, s, false, w), runS = kind === 'run' ? s as RunS : null
  // the line teaches the first ball, his turn at you, the first strides and a choice; after that the picture is left alone
  const teach = !called && (shot ? !!shot.his || (shot.shots === 0 && !finger)  : runS ? runS.v < 15 || !!cue.hot || runS.t >= runS.depart : kind === 'chant' ? (s as ChantS).phase === 'hold' || ((s as ChantS).phase === 'raise' && ((s as ChantS).round === 0 || s.t < 40 && (s as ChantS).round === 1)) : true)
  const sweep = kind === 'mosaic' && playing && !still.current ? mosaicGhost(s as MosaicS) : null, hand = kind === 'chant' && playing ? ghostHand(s as ChantS) : sweep ? glassOf(lens, aspect, sweep) : null
  // the ghost finger draws the first shot for him: up from the ball, out to one side and back to the far corner
  const ghost = shot && playing && !finger && !shot.his && shot.ball.rest && (shot.shots === 0 || s.t - shot.kickT > 9) ? ghostLine(shot, lens, aspect, still.current ? 1 : (life.current * 0.62) % 1.25) : null

  return (
    <div ref={wrap} className={css.wrap} data-life="hood-act3d" data-act={act} data-kind={kind} data-phase={flow.phase} data-done={s.done} data-tier={result?.tier}>
      <GlassShell w={sw} keyOf={k => keyOf(k)} act={act} stage={placeSaid(d.kind) ? stage : undefined} flow={flow} cue={cue} teach={teach} onCommand={thumb} hud={hud3d(s)} streak={streak3d(s)} outcome={outcome} canRetry={!!own1?.again || (goes < WORLD_AGAIN && result?.tier !== 'clean')} reduced={reduced} arriving={flow.phase === 'intro' && hold.current.on && held.current < 5}
        playfield={<div className={css.surface} data-life="act3d-surface" onPointerDown={e => touch('down', e)} onPointerMove={e => touch('move', e)} onPointerUp={e => touch('up', e)} onPointerCancel={letGo} />}
        controls={controlsNow(s).map(c => ({id: c.id, label: w(c.label), hold: c.hold, value: controlValue(s as never, c.id), thumb: kind === 'run' || (kind === 'frisk' && c.id !== 'next') || (kind === 'sneak' && c.id !== 'walk') || (kind === 'march' && c.id === 'light') || (kind === 'capo' && c.id !== 'call') || (kind === 'roof' && c.id !== 'run')}))} onControl={(id, on, cancelled) => { if(shot && (cancelled || flow.paused)){shot.charge=null;return} if(s.kind==='caps'&&id==='push'&&!on&&(cancelled||flow.paused)){(s as CapsS).charge=null;return} if (!on && (cancelled || flow.paused)) { letGo(); return } if (playing) feel(actControl(s as never, id, on), 'touch', null) }}
        tapLabel={w(`story.act3d.tap.${kind}`)} onTap={() => { juiceTouch(juice.current, {x: 0.5, y: 0.5}); feel(d.tap(s), 'touch', null) }}
        onRetry={retry} onContinue={() => onDone(taken().r, end())} onLeave={() => onDone(taken().r, end())}
        hint={playing ? w(d.words(s).goal) : null} hintKey={d.words(s).goal} line={flow.phase === 'intro' && shotOn.current >= 0 ? sw(`story.act.${act}.${leads ? 'lead.' : ''}cut.${shotOn.current + 1}`) : null} />
      {/* the road rushing past: only as fast as he is */}
      {rush > 0.02 && <div className={css.rush} aria-hidden="true" style={{'--k': String(rush), '--a': `${Math.floor(life.current * 24) * 47 % 360}deg`} as CSSProperties} />}
      {called && <p className={css.splash} data-life="act-call" data-good={called.good} key={called.key + called.at} role="status"><span style={{'--n': w(called.key).length} as CSSProperties}>{w(called.key)}</span></p>}
      {called?.good && <div className={css.flash} key={'f' + called.at} aria-hidden="true" />}
      {playing && <div className={css.pins} aria-hidden="true">
        {ghost && <svg className={css.ghost} viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={ghost.map(p => `${p.x * 100},${p.y * 100}`).join(' ')} vectorEffect="non-scaling-stroke" /></svg>}
        {ghost && <span className={css.fingertip} style={{left: ghost[ghost.length - 1]!.x * 100 + '%', top: ghost[ghost.length - 1]!.y * 100 + '%'}} />}
        {hand && <span className={css.fingertip} style={{left: hand.x * 100 + '%', top: hand.y * 100 + '%'}} />}
        {kind === 'frisk' && friskDots(s as FriskS).map(d => { const g = glassOf(lens, aspect, d.at); return g.front && <span key={d.k} className={css.spot} data-on={d.on} style={{left: g.x * 100 + '%', top: g.y * 100 + '%'}} /> })}
        {kind === 'sneak' && sneakPins(s as SneakS).map(d => { const g = glassOf(lens, aspect, d.at); return g.front && <span key={d.k} className={css.hear} data-what={d.what} style={{left: `${Math.min(0.94, Math.max(0.06, g.x)) * 100}%`, top: `${Math.min(0.86, Math.max(0.1, g.y)) * 100}%`}}>{d.what === 'come' ? '' : d.what === 'hey' ? '!' : '?'}</span> })}
        {kind === 'wake' && (s as WakeS).phase === 'count' && <span className={css.count} data-dark={clockOf(s as WakeS) === null}>{clockOf(s as WakeS) ?? '·'}</span>}
        {bark && <p className={css.say} key={bark.key} data-life="act-say" data-thing={barkThing ? 'true' : undefined} data-behind={!heard} data-feet={feet || undefined} data-under={under || undefined} data-high={kind === 'toss' && !mateAt || undefined} style={heard ? {left: `${Math.min(0.67, Math.max(0.33, mouth!.x)) * 100}%`, top: `${mouth!.y * 100}%`} : aside ? {left: aside} : undefined}>{barkThing && <KeepObject art={barkThing.art} id={barkThing.id} size="s" />}<span>{w(bark.key)}</span></p>}
        {/* where the voice is: it is found with the thumb, and it does not stay */}
        {kind === 'roof' && (s as RoofS).phase === 'line' && (s as RoofS).swap <= 0 && <span className={css.voice} data-on={(s as RoofS).clear > 0.36} style={{left: (s as RoofS).spot.x * 100 + '%', top: (s as RoofS).spot.y * 100 + '%', '--k': String((s as RoofS).clear), '--arm': String(1 - (s as RoofS).tired)} as CSSProperties}><i /></span>}
        {busPin?.front && <span className={css.bus} style={{insetInlineStart: `${Math.min(0.9, Math.max(0.1, busPin.x)) * 100}%`, insetBlockStart: `${Math.min(/* the clock goes up out of what a friend is saying (it lay on his line, 26.12.2026) */ bark && heard ? Math.max(0.14, mouth!.y - 0.1) : 0.7, Math.max(0.14, busPin.y)) * 100}%`}} data-late={busLeft <= 5}>{`0:${String(Math.ceil(busLeft)).padStart(2, '0')}`}</span>}
        {kind === 'carry' && <span className={css.level} style={{'--t': String((s as CarryS).tilt / 0.62), insetBlockStart: '86%'} as CSSProperties}><i /></span>}
      </div>}
    </div>
  )
}

