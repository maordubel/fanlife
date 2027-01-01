'use client'
/**
 * LIFE · the game — a conversation (rule life-speech): bubbles by the heads that speak, over the living street. It plays on by itself at
 * speaking pace; a tap goes to the next beat, a held finger runs fast, Escape (or the small door in the corner) walks away. The hero
 * answers in his own bubble. Logic: lib/life/hood/speech; which lines are rewritten: speech/staged.ts.
 */
import {useCallback, useEffect, useMemo, useRef, useState, type CSSProperties} from 'react'
import {actionFor} from '@/lib/life/hood/district/actions'
import {ObjectAction} from './ObjectAction'
import {MINOR_CHOICE, type TalkNode} from '@/lib/life/hood/talk'
import {onPhone} from '@/lib/life/hood/speech/where'
import {headRect, place, type Mouth, type Rect, type Slot} from '@/lib/life/hood/speech/balloon'
import {ANSWERS, PASSES, spokenBy, stagedBeats} from '@/lib/life/hood/speech/staged'
import {beatsOf, nextIn, onGlass, paceMs, plain, SPEECH, type Act, type Beat} from '@/lib/life/hood/speech/speech'
import {HAND_BEAT, handedOn, HANDOVERS} from '@/lib/life/hood/speech/handover'
import {Icon} from './Icons'
import {Bubble, type Ink} from './Bubble'
import {heldOut, thingOfAnswer, thingsOfBeats} from '@/lib/life/hood/saidThing'
import {fresh} from './lately'
import {KeepObject} from './KeepObject'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {Key} from './kit/Kit'
import css from './talk.module.css'
import {useHoldLane} from './card/bus'

type W = (k: string, extra?: Record<string, string>) => string
/** the beat being said, for the picture: whose lips, what his hands do, what the lens holds */
export type Said = {who: string; beat: Beat; ix: number; staged: boolean; /** it carries the word that hits */ hit?: boolean; /** what he does with his own body as he answers */ act?: Act; /** the answer he gave (its key), while it is being given */ answer?: string}

const G = {fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'} as const
/** an answer he gives with his body: a hand held out, two hands together, a nod, a closed mouth, his back */
function ActGlyph({n}: {n: Act}) {
  return <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><g {...G}>{
    n === 'give' ? <path d="M4 20l5-4 6 1h5a2 2 0 0 1 0 4h-5M14 21l8-1 5-4a2 2 0 0 1 2.5 3L22 26H11l-4-2H4M16 11V4M12.5 7.5L16 4l3.5 3.5" />
    : n === 'clap' ? <path d="M11 27l-5-6 1-9 3 5M21 27l5-6-1-9-3 5M16 9l-4 9 4 8 4-8zM16 5V2M9 7L7 4.5M23 7l2-2.5" />
    : n === 'nod' ? <><circle cx="16" cy="13" r="7" /><path d="M16 23v6M12.5 26l3.5 3.5 3.5-3.5" /></>
    : n === 'silent' ? <><circle cx="16" cy="16" r="11" /><path d="M11 20h10M12 13h.1M20 13h.1" /></>
    : <path d="M14 5h-8v22h8M18 10l7 6-7 6M25 16H12" />}</g></svg>
}

export function Talk({auto = false, narration = false, portrait, face, node, name, w, reduced, year, at, faceOf, nameOf, sideOf, onGo, onChoose, onLeave, onTyping, onSaid}: {
  auto?: boolean; /** nobody in the picture says this line: the teller does */ narration?: boolean; portrait: string; /** the speaker's painted face, for a voice that is not in the picture */ face?: string | null; node: TalkNode; name: string; w: W; reduced: boolean; /** the street's year: how a ticket was made then */ year?: number | null
  /** where somebody's mouth is on the glass now (stage.ts → voiceAt), or null when it is not in the picture */ at?: (who: string) => Mouth | null
  faceOf?: (who: string) => string | null; nameOf?: (who: string) => string; /** is he of the hero's own side: his edge is the club's */ sideOf?: (who: string) => boolean
  onGo: () => void; onChoose: (i: number) => void; onLeave: () => void; /** the speaker's lips */ onTyping?: (typing: boolean) => void; onSaid?: (s: Said | null) => void}) {
  useHoldLane()
  const line = w(node.line), staged = stagedBeats(node.line), speaker = node.speaker ?? (narration ? 'n' : node.who)
  const say = useCallback((b: Beat) => b.key ? w(b.key) : b.text ?? '', [w])
  const own = useMemo<readonly Beat[]>(() => node.told ? [] : staged ? spokenBy(staged, speaker) : beatsOf(speaker, line).map(q => q.who !== 'hero' && q.who !== 'n' && onPhone(node.line) ? {...q, as: 'phone' as const} : q), [staged, speaker, line, node.line, node.told])
  const choices = node.choices ?? []
  // his answer is said, and answered, before it takes effect: the run of beats that follows a pick
  const [answer, setAnswer] = useState<{i: number; beats: readonly Beat[]; act?: Act; key?: string} | null>(null), beats = answer?.beats ?? own
  // the thing each beat names, beside its words (saidThing.ts)
  const things = useMemo(() => thingsOfBeats(node.line, beats).map((t, i) => (t && !(at && handedOn({line: node.line, beat: beats[i], answer: answer?.key})) /* it is in their hands: it needs no drawing */ && fresh(t.id, node.line) ? t : null)), [node.line, beats, answer?.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const [ix, setIx] = useState(0), last = ix >= beats.length - 1, open = !answer && choices.length > 0 && last
  const action = auto && !staged ? actionFor(choices) : null
  const done = useRef(false), root = useRef<HTMLDivElement>(null)

  /* ── the clock of the talk: one frame loop moves the beats on and puts the bubbles where the heads are ── */
  const hold = useRef(false), st = useRef({beats, ix, open, answer, last}); st.current = {beats, ix, open, answer, last}
  const fn = useRef({onGo, onChoose, onLeave, onTyping, onSaid, at, say}); fn.current = {onGo, onChoose, onLeave, onTyping, onSaid, at, say}
  const next = useCallback(() => {
    const s = st.current; if (done.current) return
    if (!s.last) { setIx(s.ix + 1); return }
    if (s.answer) { done.current = true; fn.current.onChoose(s.answer.i); return }
    if (!s.open) { done.current = true; fn.current.onGo() }
  }, [])
  const pick = useCallback((i: number) => {
    if (done.current || st.current.answer) return
    const c = choices[i]; if (!c) return
    // (an answer that is a thing given or taken is seen before it takes effect: the talk stands still for it)
    const a = ANSWERS[c.key], hand = HANDOVERS[c.key] && !!fn.current.at?.(node.who)
    if (!a && !hand) { done.current = true; onChoose(i); return }
    const act: Beat[] = hand ? [{who: 'hero', text: '', as: 'thought', still: HAND_BEAT}] : []
    st.current.answer = {i, beats: []}
    setAnswer({i, act: a?.act, key: c.key, beats: [...(!a || (a.act && a.act !== 'give') ? [] : [{who: 'hero', key: a.key, as: a.as ?? 'talk'} as Beat]), ...act, ...(a?.reply ?? [])]}); setIx(0)
  }, [choices, onChoose, node.who])
  useEffect(() => { if (answer && !answer.beats.length && !done.current) { done.current = true; onChoose(answer.i) } }, [answer, onChoose])
  // a line whose words went into the one before it, with nothing to answer: straight on
  useEffect(() => { if (!own.length && !choices.length && !done.current) { done.current = true; fn.current.onGo() } }, [own, choices.length])

  const boxes = useRef<Record<string, {el: HTMLDivElement | null; tail: SVGSVGElement | null; slot: Slot | null; y?: number; flip?: number}>>({}), [docks, setDocks] = useState<Readonly<Record<string, boolean>>>({}), docksNow = useRef(docks); docksNow.current = docks
  const shown = onGlass(beats, ix).filter(k => !beats[k]!.still), run = answer ? 'a' : 'q'
  const passes = !reduced ? PASSES[node.line] : undefined, passTo = passes ? choices.findIndex(c => c.key === passes.to) : -1
  const passEl = useRef<HTMLDivElement>(null), pickRef = useRef(pick); pickRef.current = pick
  useEffect(() => {
    const b = beats[ix]; if (!b) { fn.current.onSaid?.(null); return }
    fn.current.onSaid?.({who: b.who, beat: b, ix: answer ? 100 + ix : ix, staged: !!staged, act: answer?.act, answer: answer?.key, hit: b.as !== 'chant' && b.as !== 'aside' && fn.current.say(b).includes('*')})
    let raf = 0, was = performance.now(), t = 0, waited = 0, lips = false
    const text = fn.current.say(b), full = paceMs(text, b), len = nextIn(text, b, beats[ix + 1]), mouth = !b.still && b.as !== 'aside' && b.as !== 'thought' && b.as !== 'chant' && b.as !== 'radio'
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      let dt = document.hidden ? 0 : Math.min(120, now - was); was = now
      // (the frames job steps the talk by hand: a software renderer's seconds are not a phone's)
      const step = (window as unknown as {__talkStep?: {ms: number}}).__talkStep; if (step) { dt = Math.min(120, step.ms); step.ms -= dt }
      t += dt * (hold.current ? SPEECH.fast : 1)
      const l = mouth && t < full * SPEECH.lips; if (l !== lips) { lips = l; fn.current.onTyping?.(l) }
      // with reduced motion nothing moves on by itself: he goes on when he has read it
      if (t >= len && (!reduced || hold.current) && !st.current.open) { next(); return }
      if (st.current.open && passTo >= 0) { waited += dt; if (passEl.current) passEl.current.style.transform = `scaleX(${Math.max(0, 1 - waited / passes!.ms)})`; if (waited >= passes!.ms) { pickRef.current(passTo); return } }
      lay()
    }
    const lay = () => {
      const el = root.current; if (!el) return
      const view = {w: el.clientWidth, h: el.clientHeight}, foot = el.querySelector<HTMLElement>('[data-foot]'), cs = getSafe(el)
      const safe = {t: cs.t, b: Math.max(cs.b, foot ? foot.offsetHeight + 14 + cs.b : cs.b + 18), l: 12, r: 12}
      const where = fn.current.at, who = [...new Set(['hero', node.who, ...onGlass(st.current.beats, st.current.ix).map(k => st.current.beats[k]!.who)])]
      const mouths = Object.fromEntries(who.map(k => [k, where?.(k) ?? null])), heads = Object.values(mouths).filter((m): m is Mouth => !!m && m.r > 5), taken: Rect[] = []
      // (what passes between two hands is looked at like a face is: his friend's words lay over the scarf he was handing him, 31.12.2026)
      { const hands = where?.('hands'); if (hands) heads.push(hands) }
      // the one speaking now is placed first; the voice he talks over makes room
      // (the stand's song has its own place up in the air: the voices are laid out round it, never on it)
      for (const k of [...onGlass(st.current.beats, st.current.ix)].reverse().sort((a, b) => Number(st.current.beats[b]!.as === 'chant') - Number(st.current.beats[a]!.as === 'chant'))) {
        const q = st.current.beats[k]!, bx = boxes.current[run + k]; if (!bx?.el) continue
        const size = {w: bx.el.offsetWidth, h: bx.el.offsetHeight}
        if (q.as === 'chant') { const top = heads.length ? Math.min(...heads.map(m => headRect(m).y)) : view.h * 0.5, y = Math.round(Math.max(cs.t + 34, Math.min(view.h * 0.3, top - size.h - 120))); bx.el.style.transform = `translate(${Math.round((view.w - size.w) / 2)}px, ${y}px)`; taken.push({x: (view.w - size.w) / 2, y, ...size}); continue }
        if (q.as === 'aside') { bx.el.style.transform = `translate(${Math.round((view.w - size.w) / 2)}px, ${Math.round(view.h - safe.b - size.h)}px)`; taken.push({x: (view.w - size.w) / 2, y: view.h - safe.b - size.h, ...size}); continue }
        const p = place({mouth: q.as === 'phone' ? null : mouths[q.who] ?? null, size, view, safe, heads, bodies: mouths.hero ? [mouths.hero] : [], taken, last: bx.slot, was: bx.y, hero: q.who === 'hero', ...(q.as === 'thought' ? {gap: 34} : {})})
        bx.y = p.y; taken.push({x: p.x, y: p.y, ...size})
        bx.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`
        // a voice is put on the edge (with its face) or taken off it only once it has settled there: a lens on its way in never flips it
        { const off = p.slot === 'dock-l' || p.slot === 'dock-r', id = run + k, is = docksNow.current[id], now = performance.now()
          if (is === undefined || is === off) { bx.flip = undefined; if (is === undefined) { docksNow.current = {...docksNow.current, [id]: off}; setDocks(docksNow.current) } }
          else if (bx.flip === undefined) bx.flip = now; else if (now - bx.flip > 220) { bx.flip = undefined; docksNow.current = {...docksNow.current, [id]: off}; setDocks(docksNow.current) } }
        if (bx.slot !== p.slot) { bx.slot = p.slot; bx.el.dataset.slot = p.slot }
        if (bx.tail) bx.tail.style.transform = `translate(${p.tail.x.toFixed(1)}px, ${p.tail.y.toFixed(1)}px) rotate(${p.tail.ang.toFixed(3)}rad) scale(1, ${(p.tail.len / 100).toFixed(3)})`
      }
    }
    lay(); raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); if (lips) fn.current.onTyping?.(false) }
  }, [beats, ix, reduced, staged, run]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { fn.current.onSaid?.(null); fn.current.onTyping?.(false) }, [])

  /* ── his thumb and his keys ── */
  const press = useRef({t: 0, y: 0, id: 0})
  // running a talk shows each line whole at once: at three times the pace a line used to give way before its last word was in
  const run3 = (on: boolean) => { hold.current = on; if (root.current) root.current.dataset.fast = String(on) }
  const down = (e: React.PointerEvent) => { press.current = {t: performance.now(), y: e.clientY, id: window.setTimeout(() => run3(true), SPEECH.holdMs)} }
  const up = () => { window.clearTimeout(press.current.id); const long = hold.current; run3(false); return long }
  const long = useRef(false)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = st.current, t = e.target as HTMLElement | null
      if (e.isComposing || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || t?.isContentEditable || t?.closest('input,textarea,select')) return
      // an answer already given is never lost by walking away on its last word
      if (e.code === 'Escape' && s.answer && !done.current) { e.preventDefault(); e.stopPropagation(); done.current = true; fn.current.onChoose(s.answer.i); return }
      const go = e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE'
      if (e.repeat) { if (go) { e.preventDefault(); run3(true) } return }
      const i = e.code === 'KeyA' ? 0 : e.code === 'KeyB' ? 1 : e.code === 'KeyC' ? 2 : e.code === 'KeyD' ? 3 : /^Digit[1-6]$/.test(e.code) ? Number(e.code.slice(5)) - 1 : -1
      if (i >= 0 && s.open && i < choices.length) { e.preventDefault(); e.stopPropagation(); pickRef.current(i); return }
      if (go) { if (t?.closest('[data-role], [data-leave]')) return; e.preventDefault(); e.stopPropagation(); next() }
    }
    const off = () => run3(false)
    window.addEventListener('keydown', key, true); window.addEventListener('keyup', off, true); window.addEventListener('blur', off)
    return () => { window.removeEventListener('keydown', key, true); window.removeEventListener('keyup', off, true); window.removeEventListener('blur', off) }
  }, [next, choices.length])

  const picks = choices.flatMap((c, i) => MINOR_CHOICE.test(c.key) ? [] : [i]), minors = choices.flatMap((c, i) => MINOR_CHOICE.test(c.key) ? [i] : [])
  const wide = picks.length === 2 && picks.every(i => w(ANSWERS[choices[i]!.key]?.key ?? choices[i]!.key).length <= 18)
  const reply = (i: number, role: 'pick' | 'minor', n: number) => { const c = choices[i]!, a = ANSWERS[c.key], held = a?.prop ? heldOut(a.prop) : a?.act || role === 'minor' ? null : thingOfAnswer(a?.key ?? c.key); return (
    <button key={c.key} type="button" className={css.choice + ' min-h-tap'} data-role={role} data-act={a?.act} style={{'--n': n} as CSSProperties} onClick={() => pick(i)}>
      {role === 'minor' ? <Icon n={/other|more|else/.test(c.key) ? 'talk' : 'leave'} /> : <Key>{i + 1}</Key>}
      {a?.act && <span className={css.act}><ActGlyph n={a.act} /></span>}{held && <span className={css.held}><KeepObject art={held.art} id={held.id} size="s" year={year} /></span>}
      <span>{plain(w(a?.key ?? c.key))}</span>
    </button>) }
  const inkOf = (who: string): Ink => who === 'hero' ? 'hero' : (sideOf ? sideOf(who) : who === 'dad' || who === 'mum' || who === 'mate') ? 'side' : 'other'
  // read once, whole: every beat of the line, with who says it
  const spoken = useMemo(() => own.filter(b => b.as !== 'chant' && !b.still).map(b => { const n = b.who === 'n' || b.who === 'crowd' || b.who === 'radio' ? '' : nameOf ? nameOf(b.who) : b.who === speaker ? name : ''; return (n ? n + ': ' : '') + plain(say(b)) }).join(' '), [own, say, nameOf, name, speaker])
  const told = answer?.beats.filter(b => b.as !== 'chant' && !b.still).map(b => plain(say(b))).join(' ') ?? ''
  return (
    <div ref={root} className={css.talk + ' z-[60]'} data-city={auto} data-reduced={reduced} role="dialog" aria-label={name || w('hood.amb.label')} data-life="hood-talk" data-staged={!!staged} data-ix={ix}>
      <p className="sr-only" aria-live="polite" dir={langDir(screenLang())}>{answer ? told : spoken}</p>
      {/* the whole picture is the way on: a tap for the next beat, a held finger to run */}
      <button type="button" className={css.on + ' min-h-tap'} data-face={!!face} aria-label={w('hood.talk.tap')} onPointerDown={down} onPointerUp={() => { long.current = up() }} onPointerCancel={() => { long.current = up() }} onPointerLeave={() => { up() }}
        onClick={() => { if (long.current) { long.current = false; return } next() }} />
      <div className={css.air} dir={langDir(screenLang())}>
        {shown.map(k => { const b = beats[k]!, id = run + k, voice = b.as ?? 'talk', docked = (voice === 'phone' || (docks[id] ?? !at?.(b.who))) && b.who !== 'crowd' && b.who !== 'n' && b.who !== 'radio' && voice !== 'aside' && voice !== 'thought'
          const own = b.who === 'crowd' || b.who === 'n' || b.who === 'radio' || voice === 'aside' || voice === 'thought' || voice === 'chant' ? null : faceOf ? faceOf(b.who) : b.who === speaker ? face ?? null : null, f = docked ? own : null
          const nm = b.who === 'hero' || b.who === 'n' || b.who === 'crowd' || b.who === 'radio' || voice === 'aside' ? null : docked || (k === 0 && !answer) ? (nameOf ? nameOf(b.who) : name) : null
          return <Bubble key={id} id={id} text={say(b)} voice={voice} ink={inkOf(b.who)} name={nm || null} face={f} mug={docked ? null : own} thing={things[k]} year={year} loud={b.loud} cut={b.cut && k < ix}
            root={el => { (boxes.current[id] ??= {el: null, tail: null, slot: null}).el = el }} tail={el => { (boxes.current[id] ??= {el: null, tail: null, slot: null}).tail = el }} /> })}
      </div>
      <button type="button" className={css.leave + ' min-h-tap'} data-leave="" aria-label={w('hood.talk.leave')} onClick={() => { if (answer && !done.current) { done.current = true; onChoose(answer.i) } else onLeave() }}><Icon n="leave" /></button>
      {open && <div className={css.foot} data-foot="" dir={langDir(screenLang())}>
        {action ? <ObjectAction action={action} choices={choices} label={w} pick={pick} /> : <div className={css.choices} role="group" aria-label={w('hood.talk.choose')}>
          {picks.length > 0 && <div className={css.picks} data-wide={wide}>{picks.map((i, n) => reply(i, 'pick', n))}</div>}
          {passTo >= 0 && <div className={css.pass} aria-hidden="true"><div ref={passEl} /></div>}
          {minors.length > 0 && <div className={css.row}>{minors.map((i, n) => reply(i, 'minor', picks.length + n))}</div>}
        </div>}
      </div>}
    </div>
  )
}

/** the picture's safe edges, read off the talk's own padding (env insets and the film's bars live in the sheet) */
const SAFE = new WeakMap<HTMLElement, {w: number; h: number; t: number; b: number}>()
function getSafe(el: HTMLElement): {t: number; b: number} {
  const c = SAFE.get(el); if (c && c.w === el.clientWidth && c.h === el.clientHeight) return c
  const s = getComputedStyle(el), v = {w: el.clientWidth, h: el.clientHeight, t: parseFloat(s.paddingTop) || 0, b: parseFloat(s.paddingBottom) || 0}
  SAFE.set(el, v); return v
}
