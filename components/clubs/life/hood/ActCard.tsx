'use client'
/**
 * LIFE · the game — THE ACTS OF THE HANDS (`lib/life/hood/acts/acts.ts`): what is played close up, over a table, a stand or
 * a road, drawn from the real things (`acts/scenes/*`). One frame with the street's acts (`./acts/GlassShell.tsx`): the
 * picture is the whole phone and his hand on it is the game; the same act plays itself under a ghost hand on the first
 * screen (`acts/demos.ts`). Over every act runs THE JUICE (`acts/juice.ts`): the touched thing squashes, the key moment
 * holds still for a heartbeat, a slip gives a small shake (never under reduced motion), a streak counts. Anything but
 * clean offers one more go, never a penalty. Colours are the card's own tokens or the scenes' look file, never written here.
 */
import {liveCue} from '@/lib/life/hood/acts/touchGuide'
import {command,handleTouch,type Grip} from '@/lib/life/hood/acts/touchInput'
import {useEffect, useRef, useState, type CSSProperties} from 'react'
import {actBark, HINT_AFTER_S, RADIO, actDone, actInput, actLeft, actMeter, actResult, actStep, actTap, actTier, actWords, newAct, type ActCue, type ActResult, type ActState, type Pt} from '@/lib/life/hood/acts/acts'
import {DEMO, hudOf, statOf, storyLineOf} from '@/lib/life/hood/acts/shell'
import {actControl, controlValue, controlsFor} from '@/lib/life/hood/acts/controls'
import {demoCursor, demoInputs, demoOf, type Stroke} from '@/lib/life/hood/acts/demos'
import {SCENE_PX, sceneOf} from '@/lib/life/hood/acts/scenes'
import {alpha, spread, unspread} from '@/lib/life/hood/acts/scenes/paint'
import {rehearse} from '@/lib/life/hood/acts/rehearse'
import {closeStudio, openStudio, peopleIn, studioFrame, warmSprites, type Photographer} from '@/lib/life/hood/acts/scenes/sprites'
import {clothOf, LOOK} from '@/lib/life/hood/acts/scenes/look'
import type {Dial} from '@/lib/life/hood/acts/cards'
import {sfx} from '@/lib/life/hood/sfx'
import {useActFlow, type ShellOutcome} from './acts/ActShell'
import {GlassShell} from './acts/GlassShell'
import glass from './acts/GlassShell.module.css'
import {actSound, actStamp} from '@/lib/life/hood/acts/cue'
import {drawJuice, juiceCues, juiceEnd, juiceStep, juiceTouch, newJuice, shakeAt} from '@/lib/life/hood/acts/juice'
import {extraDef, isExtra, variantOf, type Fx, type Ink} from '@/lib/life/hood/acts/registry'
import type {ActStage} from '@/lib/life/hood/acts/stage'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {VARIANT_WORDS} from '@/lib/life/hood/acts/variant-words'
import {HANDS_WORDS} from '@/lib/life/hood/story/script/words-hands'
import css from './hood.module.css'

/** seconds a flat game waits for its people before it starts without them */
const SHEETS_S = 8
/** how long the hand shows the game before it is his */
const LEAD_S = 3.2

type W = (k: string, extra?: Record<string, string>) => string
/** how many more goes an act offers after a scrappy or missed end */
export const ACT_AGAIN = 2

export function ActCard({w: say, act, seed, mode, v, level = 0, reduced = false, stage, photos = null, onDone}: {/** the street behind the act photographs its people (rush-render/stills.ts) */ photos?: Photographer | null; w: W; act: ActId; seed: number; mode?: 'pass' | 'shoot'; /** a card act's variant (`acts/card-ids.ts`) */ v?: string; /** 0..2: the light curve across this life's repeats (`actLevel`) */ level?: number; /** the game's Reduced motion setting (the system's is read as well) */ reduced?: boolean; /** where it is played (`acts/stage.ts → actStage`): the room behind it, in this club's own pictures */ stage?: ActStage; onDone: (r: ActResult) => void}) {
  // a plain table (`match`, `page`) says its own title, goal and guide
  const keyOf = (k: string): string => { const pre = `story.act.${act}.`, own = v && k.startsWith(pre) ? `${pre}${v}.${k.slice(pre.length)}` : ''; return own in HANDS_WORDS || own in VARIANT_WORDS ? own : k }
  const w: W = (k, extra) => say(keyOf(k), extra)
  const grip=useRef<Grip>({})
  const cv = useRef<HTMLCanvasElement>(null), pic = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const scene = sceneOf(act), px = scene ? {w: SCENE_PX.w, h: Math.round(SCENE_PX.w / scene.aspect)} : extraDef(act)?.px ?? SCENE_PX
  const fresh = (sd:number) => {
    const s = newAct(act, {seed:sd,mode,v,level})
    // Spread the change across the counter, keeping each coin independently reachable.
    if(s.act==='coin-count' && 'coins' in s) {
      const cols=Math.ceil(s.coins.length/2)
      s.coins.forEach((coin,i)=>{coin.p={x:.5+((i%cols)-(cols-1)/2)*Math.min(.26,.75/cols),y:.22+Math.floor(i/cols)*.21}})
    }
    return s
  }
  const [st] = useState(()=>({current:fresh(seed)})), idle = useRef(0), [juice] = useState(()=>({current:newJuice()})), still = useRef(reduced)
  // the intro's demo: a fresh copy of the act playing itself under the ghost hand, on a loop
  const [demo] = useState(()=>({current:freshDemo(act,mode,v)}))
  const [, setTick] = useState(0), [hint, setHint] = useState(false), [goes, setGoes] = useState(0)
  const [outcome, setOutcome] = useState<ShellOutcome | null>(null)
  const flow = useActFlow({reduced})
  const paused = useRef(false); paused.current=flow.paused
  const led = useRef(0), begin = useRef(flow.start); begin.current = flow.start
  const phase = useRef(flow.phase); phase.current = flow.phase
  const endAt = useRef<number | null>(null), said = useRef({line: '', at: 0})
  const feel = (evs: ActCue[], src: 'touch' | 'step', at: Pt | null = null) => { if (evs.length) { idle.current = 0; setHint(false); actSound(evs); juiceCues(juice.current, evs, src, at) } }
  /** the people are still on their way (a weak signal): his clock has not started. Never longer than SHEETS_S */
  const empty = useRef(1e-3), photosRef = useRef(photos)
  const finish = useRef<() => void>(() => {})
  finish.current = () => {
    const s = st.current, r = actResult(s), st2 = statOf(s)
    setOutcome({tier: actTier(s), stat: st2, story: storyLineOf(act, r), progress: actMeter(s)})
    flow.finish()
  }

  useEffect(() => {
    let raf = 0, prev = performance.now()
    still.current = reduced || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    warmSprites(); openStudio(photosRef.current)
    const tok = (n: string) => getComputedStyle(box.current!).getPropertyValue(n).trim()
    const ink: Ink = {bg: tok('--lg-navy'), b2: tok('--lg-navy-2'), b3: tok('--lg-navy-3'), cream: tok('--lg-cream'), dim: tok('--lg-cream-dim'), accent: tok('--lg-accent'), line: tok('--lg-line'), club: /* the club's own colour, not the one chosen to be read on navy: a red club's shirts, scarves and flags were all white (25.12.2026) */ clothOf(tok('--lg-hot') || tok('--club-primary') || tok('--lg-accent'), !!stage?.hapoel)}
    const where: Fx['stage'] = stage ? {set: stage.set, plate: stage.plate, print: stage.print, hapoel: stage.hapoel} : undefined
    const paint = (g: CanvasRenderingContext2D, W: number, H: number, s: ActState, now: number, fx0: Fx) => {
      const fx: Fx = {...fx0, stage: where}
      g.save()
      if (scene) scene.draw(g, W, H, s, ink, now, fx)
      else if (isExtra(s)) extraDef(s.act)?.draw?.(g, W, H, s, ink, now, fx)
      g.restore()
      g.save()
      if (!fx.reduced && fx.at && fx.pop > 0) {
        g.strokeStyle = alpha(LOOK.paper, Math.min(0.7, fx.pop))
        g.lineWidth = 2.5
        g.beginPath()
        g.arc(W * fx.at.x, H * fx.at.y, 15 + Math.max(0, 1 - fx.pop) * 44, 0, 2 * Math.PI)
        g.stroke()
      }
      g.restore()
    }
    let notch = -1, lastSound = -500, reception = 0
    // whoever comes in halfway is asked for before the clock starts (acts/rehearse.ts)
    const wings = photosRef.current ? rehearse({act, seed, mode, v, level}) : null, dark = wings ? Object.assign(document.createElement('canvas'), {width: 8, height: 8}).getContext('2d') : null; let coming = !!wings && !!dark
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now
      const c = cv.current, g = c?.getContext('2d') ?? null, ph = phase.current
      if (paused.current || document.hidden) {raf=requestAnimationFrame(loop);return}
      if (coming) { const q = wings!.next(); if (q.done) coming = false; else { dark!.setTransform(1, 0, 0, 1, 0, 0); paint(dark!, px.w, px.h, q.value, 0, {pop: 0, at: null, reduced: true}) } }
      studioFrame(dt)
      // the canvas is the whole phone; the picture he plays on sits in it, and what it stands on runs past its edges
      const n = pic.current, W = px.w, H = px.h
      if (c && n && g) {
        const k = W / (n.offsetWidth || 1), cw = Math.round(c.offsetWidth * k), ch = Math.round(c.offsetHeight * k)
        if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch }
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch); spread(g, W, H, n.offsetLeft * k, n.offsetTop * k, cw, ch)
      }
      if (ph === 'intro') {
        // the demo: the real act, fed the ghost's strokes; it starts again every loop
        if (demo.current.t + dt >= DEMO.loopS) demo.current = freshDemo(act, mode, v)
        const d = demo.current, t0 = d.t; d.t += dt
        // the hand shows it once, and it is his: no button between the story and the game (rule life-one-yes)
        led.current += dt; if (led.current > LEAD_S) begin.current()
        {
          if (d.strokes) for (const i of demoInputs(d.strokes, t0, d.t)) actInput(d.s, i)
          else if (Math.floor(d.t / 0.7) !== Math.floor(t0 / 0.7)) actTap(d.s)
          actStep(d.s, dt)
          const cur = act==='tifo-mosaic'?null:d.strokes ? demoCursor(d.strokes, d.t) : {p: {x: 0.5, y: 0.5}, down: (d.t % 0.7) < 0.15}
          if (cur?.down) { d.trail.push(cur.p); if (d.trail.length > 14) d.trail.shift() } else d.trail = []
          if (g && c) {
            paint(g, W, H, d.s, now / 1000, {pop: cur?.down ? 0.6 : 0, at: cur?.p ?? null, reduced: still.current})
            if (cur) {
              g.save()
              const x = cur.p.x * W, y = cur.p.y * H
              g.lineCap = 'round'; g.strokeStyle = ink.cream; g.lineWidth = 3
              g.shadowColor = LOOK.shadow; g.shadowBlur = 5
              if (!still.current && d.trail.length) {
                g.beginPath()
                for (const p of d.trail) g.lineTo(p.x * W, p.y * H)
                g.stroke()
              }
              g.beginPath(); g.arc(x, y, cur.down ? 17 : 23, 0, Math.PI * 2); g.stroke()
              g.fillStyle = alpha(LOOK.paper, 0.44); g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill()
              g.restore()
            }

          }
        }
      } else {
        const s = st.current, j = juice.current, wasDone = actDone(s)
        if (ph === 'play' && empty.current && empty.current < SHEETS_S && !(warmSprites() && !coming && peopleIn())) empty.current += dt
        else if (ph === 'play') {
          empty.current = 0
          const {frozen, tick} = juiceStep(j, dt, actLeft(s), wasDone)
          // the hit-stop: on the key moment the act's own clock stands still for a heartbeat
          if (!frozen) feel(actStep(s, dt), 'step')
          if (s.act === 'radio-dial' && 'dial' in s) {
            const next = Math.floor(s.dial * 46)
            if (s.signal >= RADIO.clearAt && reception < RADIO.clearAt && now - lastSound > 200) {
              sfx('crowd-swell'); lastSound = now
            } else if (s.grabbed === 'dial' && next !== notch && now - lastSound > 145) {
              sfx('tick'); lastSound = now
            }
            reception = s.signal; notch = next
          } else if (s.act === 'phone-call') {
            const wheel = (s as Dial).grab
            const next = Math.floor((wheel?.turned ?? 0) * 3)
            if (wheel && next !== notch && now - lastSound > 65) { sfx('click'); lastSound = now }
            notch = next
          }

          if (tick) actSound(['tick'])
          if (actDone(s) && !j.stamp) { const t = actTier(s); juiceEnd(j, t); actStamp(t); endAt.current = now }
          // the end holds a beat on the playfield, then the result comes up
          if (endAt.current !== null && now - endAt.current > 700) { endAt.current = null; finish.current() }
          idle.current += dt
          if (idle.current > HINT_AFTER_S) setHint(true)
        } else juiceStep(j, dt, null, actDone(s))
        if (g && c) {
          const sh = shakeAt(j, now / 1000, still.current)
          g.save(); g.translate(sh.x, sh.y)
          paint(g, W, H, s, now / 1000, {pop: j.pop, at: j.at, reduced: still.current})
          g.restore()
          const picked=grip.current.selected
          if(picked){
            g.save()
            g.lineWidth=7;g.strokeStyle=ink.cream;g.shadowColor=ink.bg;g.shadowBlur=6
            if(act==='fanzine-deadline')g.strokeRect(.05*W,(.1+.075*Math.floor((picked.y-.1)/.075))*H,.9*W,.075*H)
            else {g.beginPath();g.arc(picked.x*W,picked.y*H,.081*W,0,Math.PI*2);g.stroke()}
            g.restore()
          }
          drawJuice(g, W, H, j, ink, {left: actLeft(s), reduced: still.current, now: now / 1000, shell: true})
        }
      }
      if (g) unspread(g)
      setTick(t => (t + 1) % 1e6)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); closeStudio() }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** a finger on the PICTURE, 0..1 of it: the canvas is the whole phone, the act only knows the picture that sits in it */
  const at = (e: React.PointerEvent): Pt => { const r = pic.current!.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height} }
  const live = () => !flow.paused && flow.phase === 'play' && !empty.current && !actDone(st.current)
  /** one more go: the same act on the next seed of this life (never the same table twice), the juice fresh, straight into the count */
  const again = () => { grip.current={}; said.current = {line: '', at: 0}; st.current = fresh(seed + goes + 1); juice.current = newJuice(); idle.current = 0; endAt.current = null; setHint(false); setOutcome(null); setGoes(goes + 1); flow.retry() }
  // the act's own controls on a keyboard (arrows turn the dial, Space holds the aerial or the power)
  useEffect(() => {
    const ctl = controlsFor(st.current); if (!ctl.length) return
    const find = (k: string) => ctl.find(c => c.keys.includes(k) || c.keys.includes(k.toLowerCase()))
    const down = (e: KeyboardEvent) => { const c = find(e.key); if (!c || flow.paused || flow.phase !== 'play' || empty.current || actDone(st.current)) return; e.preventDefault(); if (c.hold && e.repeat) return; feel(actControl(st.current, c.id, true), 'touch', null) }
    const up = (e: KeyboardEvent) => { const c = find(e.key); if (!c?.hold) return; e.preventDefault(); feel(actControl(st.current, c.id, false), 'touch', null) }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }) // eslint-disable-line react-hooks/exhaustive-deps
  const s = st.current, words = actWords(s), tier = outcome?.tier ?? null, barkKey = flow.phase === 'play' ? actBark(s) : null
  const canAgain = tier !== null && tier !== 'clean' && goes < ACT_AGAIN
  const pointer=(k:'down'|'move'|'up'|'cancel',e:React.PointerEvent<HTMLDivElement>)=>{
    if(!live()||(!e.isPrimary&&!variantOf(st.current)?.two)||(k==='move'&&!e.buttons))return
    const p=at(e)
    if(k==='down'){e.currentTarget.setPointerCapture(e.pointerId);juiceTouch(juice.current,p);idle.current=0;setHint(false)}
    feel(handleTouch(st.current,grip.current,k,p,e.timeStamp,e.pointerId),'touch',p)
  }
  const playfield = (
    <div className={glass.board}>
      <canvas ref={cv} className={glass.far} aria-hidden="true" />
      <div ref={pic} className={glass.near} role="img" aria-label={w(`story.act.${act}.scene`)} data-life="act-canvas"
        onPointerDown={e=>pointer('down',e)}
        onPointerMove={e=>pointer('move',e)}
        onPointerUp={e=>pointer('up',e)}
        onPointerCancel={e=>pointer('cancel',e)} />
    </div>
  )
  const cue = liveCue(act,s,!!grip.current.selected,w), hintText = barkKey ? w(barkKey) : hint ? w(words.hint) : null
  // a line is up while it is new; then the picture is his
  if (said.current.line !== cue.line) said.current = {line: cue.line, at: s.t}
  return (
    <div ref={box} className={css.lgAct} data-tier={tier ?? undefined} style={{'--aspect': px.w / px.h} as CSSProperties}>
      <GlassShell w={w} keyOf={keyOf} act={act} stage={stage} flow={flow} cue={hintText ? {...cue, line: hintText} : cue} teach={!!hintText || !!cue.hot || s.t - said.current.at < 3.2} gesture onCommand={n=>{if(live())feel(command(s,n),'touch')}} hud={hudOf(s)} streak={juice.current.streak} outcome={outcome} canRetry={canAgain} reduced={reduced} into
        playfield={playfield} tapLabel={w(`story.act.${act}.tap`)} hint={hint ? w(words.hint) : null} hintKey={keyOf(words.hint)}
        controls={controlsFor(s).map(c => ({id: c.id, label: w(c.label), hold: c.hold, thumb: c.hold && !variantOf(s), value: controlValue(st.current, c.id)}))}
        onControl={(id, on) => { if (!live()) return; feel(actControl(st.current, id, on), 'touch', null) }}
        onTap={() => { if (!live()) return; if(grip.current.selected){const held=s as unknown as {held?:unknown};if('held' in held)held.held=null;grip.current={}} juiceTouch(juice.current, {x: 0.5, y: 0.5}); feel(actTap(st.current), 'touch', null) }}
        onRetry={again} onContinue={() => onDone(actResult(st.current))} onLeave={() => onDone(actResult(st.current))} />
    </div>
  )
}

/** a fresh copy of the act for the intro's demo (always the same seed, so the demo shows the same table every loop) */
function freshDemo(act: ActId, mode?: 'pass' | 'shoot', v?: string): {s: ActState; strokes: Stroke[] | null; t: number; trail: Pt[]} {
  const s = newAct(act, {seed: DEMO.seed, mode, v, level: 0})
  return {s, strokes: demoOf(s), t: 0, trail: []}
}
