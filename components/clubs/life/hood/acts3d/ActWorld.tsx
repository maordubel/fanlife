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
import {def3d, frameOf, lensOf, newAct3d, type Act3dState, type Anchor, type ArenaFrame, type L3} from '@/lib/life/hood/acts3d'
import {carryTilt, type CarryS} from '@/lib/life/hood/acts3d/carry'
import {liveCue} from '@/lib/life/hood/acts/touchGuide'
import {dive,powerBand,KICK3, type KickS} from '@/lib/life/hood/acts3d/kick'
import {RUN, type RunS} from '@/lib/life/hood/acts3d/run'
import {callOff, type RopeS} from '@/lib/life/hood/acts3d/rope'
import {glassOf, touchOn} from '@/lib/life/hood/acts3d/project'
import {hud3d, stat3d, story3d, streak3d} from '@/lib/life/hood/acts3d/shell3d'
import {actSound, actStamp} from '@/lib/life/hood/acts/cue'
import {juiceCues, juiceStep, juiceTouch, newJuice, type Juice} from '@/lib/life/hood/acts/juice'
import {DEMO, introGoalKey} from '@/lib/life/hood/acts/shell'
import type {ActCue, ActResult} from '@/lib/life/hood/acts/acts'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {ActShell, useActFlow} from '../acts/ActShell'
import css from './acts3d.module.css'
import {actControl, controlValue, controlsNow, controlsOf} from '@/lib/life/hood/acts/controls'
import type {ActStage} from '@/lib/life/hood/acts/stage'

type W = (k: string, extra?: Record<string, string>) => string
/** seconds he takes to walk to his mark while the lens glides to the act's framing */
export const ENTRY_S = 1.4
/** how many more goes an act offers after a result short of three stars */
export const WORLD_AGAIN = 2
/** how often the intro's demo presses the tap way (the act plays itself under the title) */
const DEMO_TAP: Record<Act3dState['kind'], number> = {kick: 1.5, carry: 0.7, run: 0.5, rope: 0.9, chant: 0.4, spray: 1}

export function ActWorld({w, act, seed, mode, v, level = 0, reduced = false, stage, anchor, from, frameRef, onDone}: {
  w: W; act: ActId; seed: number; mode?: string; v?: string; level?: number; reduced?: boolean
  /** where it is played (`acts/stage.ts`): the street itself is the set; the intro says where he is */
  stage?: ActStage
  /** where the act is played (`anchorFor`), and where he stood when it opened (he walks from there to his mark) */
  anchor: Anchor; from: L3
  /** the stage reads the act's frame from here every picture (null: the street's own camera) */
  frameRef: {current: ArenaFrame | null}
  onDone: (r: ActResult, end: {x: number; z: number} | null) => void
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const make = useCallback((sd: number) => newAct3d(act, {seed: sd, level, mode, v}), [act, level, mode, v])
  const [st] = useState(()=>({current:make(seed)})), [demo] = useState(()=>({current:make(DEMO.seed)})), demoT = useRef(0), demoEnd = useRef(0)
  const [juice] = useState(()=>({current:newJuice()})), still = useRef(reduced), life = useRef(0), stamped = useRef(false)
  const view = useRef({aspect: 0.5, center: {x: 0.5, y: 0.5}})
  const [, setTick] = useState(0), [goes, setGoes] = useState(0), [finger, setFinger] = useState<{x: number; y: number} | null>(null)
  const flow = useActFlow({reduced})
  const paused=useRef(false);paused.current=flow.paused
  const phase = useRef(flow.phase); phase.current = flow.phase
  const finish = useRef(flow.finish); finish.current = flow.finish
  const d = def3d(act)
  const feel = (evs: ActCue[], src: 'touch' | 'step', at: {x: number; y: number} | null = null) => { if (evs.length) { actSound(evs); juiceCues(juice.current, evs, src, at) } }

  useEffect(() => {
    let raf = 0, prev = performance.now()
    still.current = reduced || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now
      life.current += dt
      // the part of the glass the street is seen through (the shell's stub covers the rest): the act is framed in its middle
      const box = wrap.current, field = box?.querySelector('[data-life="act-field"]')
      if (box) { const r = box.getBoundingClientRect(), f = field?.getBoundingClientRect(); if (r.height > 0) view.current = {aspect: r.width / r.height, center: f && f.height > 40 ? {x: (f.left + f.width / 2 - r.left) / r.width, y: (f.top + f.height / 2 - r.top) / r.height} : {x: 0.5, y: 0.5}} }
      if(paused.current||document.hidden){if(st.current.kind==='kick')(st.current as KickS).charge=null;raf=requestAnimationFrame(loop);return}
      const ph = phase.current, j = juice.current
      let s = st.current
      if (ph === 'intro') {
        // the act plays itself under the title (its tap way, silent), and starts again when it is over
        s = demo.current
        if (life.current > ENTRY_S && !s.done) { demoT.current += dt; if (demoT.current >= DEMO_TAP[s.kind]) { demoT.current = 0; d.tap(s) } d.step(s, dt) }
        if (s.done && (demoEnd.current += dt) > 1.5) { demo.current = make(DEMO.seed); demoT.current = 0; demoEnd.current = 0 }
      } else {
        const {frozen} = juiceStep(j, dt, null, s.done)
        // the hit-stop: on a hit the act stands still for a heartbeat (60–90 ms); the street goes on
        if (ph === 'play' && !frozen && !s.done) feel(d.step(s, dt), 'step')
        if (ph === 'play' && s.done && !stamped.current) { stamped.current = true; actStamp(d.result(s).tier ?? 'missed'); window.setTimeout(() => finish.current(), still.current ? 0 : 700) }
      }
      const sh = still.current || j.shake <= 0 || ph === 'intro' ? {u: 0, y: 0} : {u: Math.sin(now * 0.091) * 0.07 * j.shake, y: Math.cos(now * 0.077) * 0.05 * j.shake}
      const k = Math.min(1, life.current / ENTRY_S)
      frameRef.current = frameOf(s, anchor, {aspect: view.current.aspect, center: view.current.center, still: still.current, entry: k < 1 ? {k: still.current ? 1 : k, from} : null, shake: sh})
      setTick(t => (t + 1) % 1e6)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    // the phone tilted carries the stack as well as the finger does
    const tilt = (e: DeviceOrientationEvent) => { if (!paused.current && st.current.kind === 'carry' && phase.current === 'play' && e.gamma !== null) carryTilt(st.current as CarryS, e.gamma) }
    window.addEventListener('deviceorientation', tilt)
    // the QA stand (software GL runs at a few frames a second): read the act, and play its clock forward in one go
    const qa = window as unknown as {__hoodShell?: unknown; __act3d?: unknown}
    if (qa.__hoodShell) qa.__act3d = {state: () => st.current, phase: () => phase.current, frame: () => frameRef.current,
      ff: (secs: number, tapEvery = 0) => { const s = st.current; let k = 0; for (let t = 0; t < secs && !s.done; t += 1 / 60) { if (tapEvery && (k += 1 / 60) >= tapEvery) { k = 0; d.tap(s) } d.step(s, 1 / 60) } return s.done }}
    return () => { cancelAnimationFrame(raf); window.removeEventListener('deviceorientation', tilt); frameRef.current = null; if (qa.__act3d) delete qa.__act3d }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // U35 on a keyboard: arrows or A step the aim, Space is held for the power and let go to strike
  useEffect(() => {
    const ctl = controlsOf(act); if (!ctl.length) return
    const find = (k: string) => ctl.find(c => c.keys.includes(k) || c.keys.includes(k.toLowerCase()))
    const down = (e: KeyboardEvent) => { const k = st.current as KickS; if (k.kind === 'kick' && k.his && flow.phase === 'play' && !flow.paused && /^Arrow(Left|Right|Down)$/.test(e.key)) { e.preventDefault(); feel(dive(k, e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0), 'touch', null); return }
      const c = find(e.key); if (!c || flow.paused || flow.phase !== 'play' || st.current.done) return; e.preventDefault(); if (c.hold && e.repeat) return; feel(actControl(st.current as never, c.id, true), 'touch', null) }
    const up = (e: KeyboardEvent) => { const c = find(e.key); if (!c?.hold) return; e.preventDefault(); feel(actControl(st.current as never, c.id, false), 'touch', null) }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const s = st.current, playing = !flow.paused && flow.phase === 'play' && !s.done, {aspect, center} = view.current
  /** a finger on the glass, 0..1 of the whole glass (the 3D picture is the whole glass, whatever covers part of it) */
  const pt = (e: React.PointerEvent) => { const r = wrap.current!.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height} }
  const lens = lensOf(s, aspect, center)
  /** where the finger meets the act's aim plane, through the act's own (unshaken) lens */
  const aimOf = (p: {x: number; y: number}) => { const pl = d.plane(s); return pl ? touchOn(lens, aspect, p.x, p.y, pl) : null }
  const touch = (k: 'down' | 'move' | 'up', e: React.PointerEvent) => {
    if (!playing || !e.isPrimary) return
    const p = pt(e)
    if (k === 'down') { e.currentTarget.setPointerCapture(e.pointerId); juiceTouch(juice.current, p) }
    if (k === 'move' && !e.buttons && e.pointerType !== 'touch') return
    if(k==='up' && s.kind==='kick'){
      const shot=s as KickS
      if(shot.ball.rest&&!shot.his&&shot.swipe&&Math.hypot(p.x-shot.swipe.from.x,p.y-shot.swipe.from.y)<.048){
        const q=aimOf(p)
        if(q){
          const nearest=shot.targets.filter(t=>!t.gone).map(t=>{const dot=glassOf(lens,aspect,t.at)
            return {at:t.at,d:Math.hypot((dot.x-p.x)*view.current.aspect,dot.y-p.y)}}).sort((a,b)=>a.d-b.d)[0]
          shot.pickedAim=nearest&&nearest.d<.042?{...nearest.at}:q
          shot.uAim=0;feel(['tick'],'touch',p)
        }
      }
    }
    setFinger(k === 'up' ? null : p)
    feel(d.input(s, {k, p, t: e.timeStamp, aim: aimOf(p), aspect}), 'touch', p)
  }
  const thumb=(i:number)=>{
    if(!playing)return
    const a={x:.5,y:.48},b=s.kind==='rope'?{x:.5,y:.82}:s.kind==='run'?[{x:.12,y:.48},{x:.5,y:.1},{x:.88,y:.48}][i]!:s.kind==='kick'?[{x:.12,y:.48},a,{x:.88,y:.48}][i]!:a
    const t=performance.now()
    for(const k of ['down','up'] as const)feel(d.input(s,{k,p:k==='down'?a:b,t,aim:null}),'touch',b)
  }
  const end = (): {x: number; z: number} | null => { const f = frameRef.current; if (!f) return null; const a = f.anchor, h = f.hero.at; return {x: a.x + Math.sin(a.yaw) * h.v - Math.cos(a.yaw) * h.u, z: a.z + Math.cos(a.yaw) * h.v + Math.sin(a.yaw) * h.u} }
  const retry = () => { st.current = make(seed + goes + 1); juice.current = newJuice(); stamped.current = false; setGoes(goes + 1); flow.retry() }
  const result = s.done ? d.result(s) : null
  const outcome = result && flow.phase === 'result' ? {tier: result.tier ?? 'missed', stat: stat3d(s), story: story3d(act, result), progress: d.meter(s)} : null
  // the shell's words, with the street's own intro (its kicker, and the act's goal as it is played here)
  const how = s.kind === 'kick' ? 'kick.' + (s as KickS).variant : s.kind
  const sw: W = (key, extra) => key === 'story.act.' + act + '.how' ? w('story.act3d.how.' + how) : s.kind === 'run' && key === 'story.act.' + act + '.title' ? w('story.act3d.title.run') : key === introGoalKey(act) ? w(`story.act3d.do.${act}`) : key === 'story.act.shell.kicker' ? w('story.act3d.ui.kicker') : w(key, extra)

  // the pins over the street: the swipe's power against the band; the rope's call closing on his hands; the bus's clock; the stack's lean
  const kind = s.kind, power = kind === 'kick' ? (s as KickS).power : null
  const shot=kind==='kick'?s as KickS:null
  const to=shot?.pickedAim??shot?.targets.find(t=>t.lit)?.at??(shot?.variant==='pass'?{u:shot.runnerU,y:.3,v:7}:shot?.variant==='goal'?{u:0,y:.5,v:KICK3.goalV}:null)
  const reticle=shot?.ball.rest&&!shot.his&&!shot.draw&&to?glassOf(lens,aspect,{...to,u:to.u+(shot.uAim??0)}):null
  const ropePin = kind === 'rope' ? glassOf(lens, aspect, {u: 0, y: 1.55, v: 0.4}) : null
  const busPin = kind === 'run' ? glassOf(lens, aspect, {u: RUN.busU, y: 3.8, v: (s as RunS).busV - 4}) : null
  // what the friend in it says, over his own head (or from behind, when he is behind you); and the breath he has left, at his shoulder
  const bark = playing || s.done ? d.say?.(s) ?? null : null, mateAt = bark ? frameRef.current?.cast.find(c => c.who === bark.who)?.at : null
  const mouth = mateAt ? glassOf(lens, aspect, {u: mateAt.u, y: mateAt.y + 2, v: mateAt.v}) : null, heard = !!mouth?.front && mouth.x > 0.02 && mouth.x < 0.98 && mouth.y > 0.08 && mouth.y < 0.8
  const lung = kind === 'run' ? glassOf(lens, aspect, {u: (s as RunS).u + 0.62, y: 1.75, v: (s as RunS).v}) : null
  const busLeft = kind === 'run' ? Math.max(0, (s as RunS).depart - s.t) : 0

  return (
    <div ref={wrap} className={css.wrap} data-life="hood-act3d" data-act={act} data-kind={kind} data-phase={flow.phase} data-done={s.done} data-tier={result?.tier}>
      <ActShell w={sw} act={act} stage={stage} flow={flow} cue={liveCue(act,s,false,w)} onCommand={thumb} band={shot?powerBand(shot):undefined} hud={hud3d(s)} streak={streak3d(s)} outcome={outcome} canRetry={goes < WORLD_AGAIN && result?.tier !== 'clean'} reduced={reduced} aspect={aspect}
        playfield={<div className={css.surface} data-life="act3d-surface" onPointerDown={e => touch('down', e)} onPointerMove={e => touch('move', e)} onPointerUp={e => touch('up', e)} onPointerCancel={()=>{setFinger(null);if(shot){shot.swipe=null;shot.power=null;shot.aim=null}else if(s.kind==='carry'){const c=s as CarryS;c.walking=false;c.hands=0;c.grab=null}}} />}
        controls={controlsNow(s).map(c=>({id:c.id,label:w(c.label),hold:c.hold,value:controlValue(s as never,c.id)}))} onControl={(id, on, cancelled) => { if(shot && (cancelled || flow.paused)){shot.charge=null;return} if (playing) feel(actControl(s as never, id, on), 'touch', null) }}
        tapLabel={w(`story.act3d.tap.${kind}`)} onTap={() => { juiceTouch(juice.current, {x: 0.5, y: 0.5}); feel(d.tap(s), 'touch', null) }}
        onRetry={retry} onContinue={() => onDone(d.result(s), end())} onLeave={() => onDone(d.result(s), end())}
        hint={playing ? w(d.words(s).goal) : null} />
      {playing && <div className={css.pins} aria-hidden="true">
        {reticle?.front&&<span className={css.reticle} data-set={!!shot?.pickedAim} style={{left:reticle.x*100+'%',top:reticle.y*100+'%'}}/>}
        {finger && power !== null && <span className={css.power} style={{insetInlineStart: `${finger.x * 100}%`, insetBlockStart: `${finger.y * 100}%`, '--p': String(power), '--lo': String(shot?powerBand(shot)[0]:KICK3.sweet[0]), '--hi': String(shot?powerBand(shot)[1]:KICK3.sweet[1])} as CSSProperties} data-good={shot && power >= powerBand(shot)[0] && power <= powerBand(shot)[1]}><i /></span>}
        {bark && <p className={css.say} key={bark.key} data-life="act-say" data-behind={!heard} style={heard ? {left: `${Math.min(0.74, Math.max(0.26, mouth!.x)) * 100}%`, top: `${mouth!.y * 100}%`} : undefined}>{w(bark.key)}</p>}
        {lung?.front && <span className={css.lung} data-low={(s as RunS).winded || (s as RunS).breath < 0.25} style={{left: `${lung.x * 100}%`, top: `${lung.y * 100}%`, '--b': String((s as RunS).breath)} as CSSProperties} />}
        {ropePin?.front && <span className={css.call} style={{insetInlineStart: `${ropePin.x * 100}%`, insetBlockStart: `${ropePin.y * 100}%`, '--k': String(1 - 2 * callOff(s as RopeS))} as CSSProperties} data-on={callOff(s as RopeS) < 0.12}><i /></span>}
        {busPin?.front && <span className={css.bus} style={{insetInlineStart: `${Math.min(0.9, Math.max(0.1, busPin.x)) * 100}%`, insetBlockStart: `${Math.min(0.7, Math.max(0.14, busPin.y)) * 100}%`}} data-late={busLeft <= 5}>{`0:${String(Math.ceil(busLeft)).padStart(2, '0')}`}</span>}
        {kind === 'carry' && <span className={css.level} style={{'--t': String((s as CarryS).tilt / 0.62), insetBlockStart: `${center.y * 100 + 18}%`} as CSSProperties}><i /></span>}
        <p className={css.goalLive} key={d.words(s).goal}>{w(d.words(s).goal)}</p>
      </div>}
    </div>
  )
}

