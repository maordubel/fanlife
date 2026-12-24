/**
 * LIFE · the hood — FOUR VOICES ON ONE DIAL (radio-dial, `sources`): what happens here depends on what happens there, and
 * "there" is only a noise. Four people talk on one dial, half a second behind it: one in a phone box, one with a small
 * radio at his ear, one who counts, one who cries. One of them shouts before the roar he is shouting about. Two that say
 * the same are something to go to the microphone with; one is only somebody who shouts well.
 *
 *   PLAY   turn, and stay on a voice until it has said its piece: it lands on a slip. Touch a slip to strike it out.
 *          Hold the microphone to send out what the slips agree on.
 *   ENDS   two that agree; out too early with the first one; the battery went before he knew.
 *          (`act:radio-dial:sources`, and `:liar`, whether he struck the right one out)
 *
 * Nobody ever says a result: only "over" or "not over". The tell is in the picture as much as in the sound: the lamp is
 * the roar over there, and an honest voice jumps after it.
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {paintedWord} from '../variant-words'
import {place} from './ground'
import {apart, clamp, ease, end, flags, fresh, holding, outro, over, strip, struck, fromRight, type Played} from './kit'
import {LOOK} from './look'
import {alpha, disc, grain, hash, lin, mix, noShadow, rad, rr, shade, TAU, texture, vignette, type G} from './paint'
import {sprite} from './sprites'

type Out = 'two' | 'early' | 'dead'
type Who = 'booth' | 'ear' | 'count' | 'tears'
export type Voice = {who: Who; x: number; says: 'over' | 'on' | null; lies: boolean; heard: number; slip: boolean; cut: boolean}
export type Sources = Played<'radio-dial', 'sources', Out> & {knob: number; hand: 'knob' | 'air' | null; voices: Voice[]; truth: 'over' | 'on'; air: number; which: number; wrongCut: number; jumped: number}
export const SOURCES = {near: 0.05, hearS: 1.75, roarS: 2.1, late: 0.5, slipY: 0.735, mic: {x: 0.5, y: 0.905, r: 0.12}, holdS: 0.8, battS: 58, kidS: 13, breath: 2.6} as const
const slipX = (k: number): number => 0.155 + k * 0.23
/** the voice the needle stands on */
export const tuned = (s: Pick<Sources, 'voices' | 'knob'>): Voice | null => s.voices.find(v => Math.abs(v.x - s.knob) <= SOURCES.near) ?? null
/** how loud a voice is `t` seconds in: an honest one jumps half a second after the roar, the one who lies before it */
export const jump = (v: Voice, t: number, k: number): number => { if (v.who === 'tears') return 0.35 + 0.25 * Math.abs(Math.sin(t * 2.4)); const at = v.lies ? -SOURCES.late : SOURCES.late + k * 0.06, p = ((t - at) % SOURCES.roarS + SOURCES.roarS) % SOURCES.roarS; return p < 0.62 ? 1 - p * 0.9 : 0.16 }
const roar = (t: number): number => { const p = t % SOURCES.roarS; return p < 0.5 ? 1 - p * 2 : 0 }

function hear(s: Sources, v: Voice): ActCue[] { v.slip = true; v.heard = 1; bark(s, v.who); return ['page', v.who === 'booth' ? 'phone' : v.who === 'ear' ? 'beep' : v.who === 'count' ? 'tick' : 'crowd-groan'] }
function cut(s: Sources, v: Voice): ActCue[] { v.cut = !v.cut; if (v.cut && !v.lies && v.says) s.wrongCut++; bark(s, v.cut ? 'out' : 'in'); return [v.cut ? 'brush' : 'page'] }
/** what the slips agree on goes to the man with the microphone */
function send(s: Sources): ActCue[] {
  const on = s.voices.filter(v => v.slip && !v.cut && v.says)
  s.air = 0; s.hand = null
  if (!on.length) { bark(s, 'nothing'); return ['stamp-miss'] }
  if (new Set(on.map(v => v.says)).size > 1) { s.which++; bark(s, 'which'); return ['bounce'] }
  if (on.length < 2) { end(s, 'early'); bark(s, 'early'); return ['horn', 'crowd-roar'] }
  end(s, 'two'); bark(s, 'two'); return ['objective', 'crowd-roar']
}

registerVariant<Sources>({
  id: 'radio-dial', v: 'sources',
  start: o => {
    const r = seeded(o.seed), truth = r() < 0.7 ? 'on' as const : 'over' as const, liar = Math.floor(r() * 3), who: Who[] = ['booth', 'ear', 'count', 'tears']
    for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [who[i], who[j]] = [who[j]!, who[i]!] }
    const lies = who.filter(w => w !== 'tears')[liar]!
    return {...fresh('radio-dial', 'sources', o.level), knob: 0.06, hand: null, truth, air: 0, which: 0, wrongCut: 0, jumped: -1,
      voices: who.map((w, k) => ({who: w, x: 0.2 + k * 0.215 + (r() - 0.5) * 0.07, says: w === 'tears' ? null : w === lies ? (truth === 'on' ? 'over' as const : 'on' as const) : truth, lies: w === lies, heard: 0, slip: false, cut: false}))}
  },
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, SOURCES.breath)) return []
    const ev: ActCue[] = [], v = tuned(s)
    // the roar over there, on its own clock; the voice he is on answers it (or does not wait for it)
    if (Math.floor(s.t / SOURCES.roarS) !== Math.floor(was / SOURCES.roarS)) ev.push('crowd-murmur')
    if (v && !v.slip) { const q = Math.min(1, v.heard + dt / (SOURCES.hearS + s.lv * 0.15)); v.heard = q; if (q >= 1) ev.push(...hear(s, v)) }
    s.voices.forEach(q => { if (q !== v && !q.slip) q.heard = Math.max(0, q.heard - dt * 0.5) })
    if (was < SOURCES.kidS && s.t >= SOURCES.kidS) { bark(s, 'kid'); ev.push('horn') }
    if (s.hand === 'air') { s.air += dt / SOURCES.holdS; if (s.air >= 1) return [...ev, ...send(s)] } else s.air = Math.max(0, s.air - dt * 2)
    if (was < SOURCES.battS - 12 && s.t >= SOURCES.battS - 12) bark(s, 'battery')
    if (s.t >= SOURCES.battS) { end(s, 'dead'); bark(s, 'dead'); ev.push('static') }
    return ev
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'up') { s.hand = null; return [] }
    if (i.k === 'down') {
      if (apart(i.p, SOURCES.mic) <= SOURCES.mic.r + 0.03) { s.hand = 'air'; return ['click'] }
      const k = s.voices.findIndex((q, n) => q.slip && Math.abs(i.p.x - slipX(n)) < 0.112 && Math.abs(i.p.y - SOURCES.slipY) < 0.07)
      if (k >= 0) return cut(s, s.voices[k]!)
      if (i.p.y > 0.66) return []
      s.hand = 'knob'
    }
    if (s.hand !== 'knob') return []
    const was = tuned(s); s.knob = clamp(i.p.x); const v = tuned(s)
    return v && v !== was ? ['tune'] : Math.floor(s.knob * 40) !== s.jumped ? (s.jumped = Math.floor(s.knob * 40), ['tick']) : []
  },
  // the tap way: the next voice that has not spoken, then the slip that does not agree, then the microphone
  tap: s => {
    if (s.out) return []
    const v = s.voices.find(q => !q.slip && q.says); if (v) { s.knob = v.x; return ['tune', ...hear(s, v)] }
    const odd = s.voices.find(q => q.lies && !q.cut); return odd ? cut(s, odd) : send(s)
  },
  cancel: s => { s.hand = null; s.air = 0 },
  keys: [{id: 'down', keys: ['ArrowLeft', 'a']}, {id: 'up', keys: ['ArrowRight', 'd']}, {id: 'cut', keys: ['x', 'Backspace']}, {id: 'send', keys: ['Enter', ' ']}],
  press: (s, id, on) => {
    if (!on || s.out) return []
    if (id === 'send') return send(s)
    if (id === 'cut') { const v = [...s.voices].filter(q => q.slip).sort((a, b) => Math.abs(a.x - s.knob) - Math.abs(b.x - s.knob))[0]; return v ? cut(s, v) : [] }
    const was = tuned(s); s.knob = clamp(s.knob + (id === 'up' ? 0.025 : -0.025)); const v = tuned(s); return v && v !== was ? ['tune'] : ['tick']
  },
  demo: s => [{at: 0.2, dur: 0.5, pts: [{x: 0.08, y: 0.5}, {x: s.voices[0]!.x, y: 0.5}]}, {at: 0.75, dur: 1.8, pts: [{x: s.voices[0]!.x, y: 0.5}, {x: s.voices[0]!.x + 0.004, y: 0.5}]}],
  cue: s => {
    if (s.out) return {k: ''}
    const on = s.voices.filter(v => v.slip && !v.cut && v.says), said = new Set(on.map(v => v.says)), v = tuned(s)
    return s.hand === 'air' ? {k: 'air', hot: true, value: clamp(s.air)} : v && !v.slip ? {k: 'stay', value: v.heard} : said.size > 1 ? {k: 'odd', hot: true} : on.length >= 2 ? {k: 'send', hot: true} : {k: on.length ? 'more' : 'turn'}
  },
  words: s => ({goal: 'story.act.radio-dial.sources.do', hint: `story.act.radio-dial.sources.hint${new Set(s.voices.filter(v => v.slip && !v.cut && v.says).map(v => v.says)).size > 1 ? '.odd' : ''}`}),
  result: s => ({grade: s.out === 'two' && s.which === 0 && s.wrongCut === 0 ? 'clean' : 'part', flags: flags('radio-dial', 'sources', s.out ?? 'dead', {liar: s.voices.some(v => v.lies && v.cut)}), keep: null}),
  limit: () => SOURCES.battS,
  tier: s => (s.out === 'two' ? 'scrappy' : 'missed'),
  meter: s => (s.out === 'two' ? 1 : Math.min(0.9, s.voices.filter(v => v.slip && !v.cut && v.says).length * 0.4)),
  count: s => ({n: s.voices.filter(v => v.slip).length, of: 4}),
  stat: s => ({n: String(s.voices.filter(v => v.slip).length)}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, batt = clamp(1 - s.t / SOURCES.battS), dead = s.out === 'dead', lit = dead ? 0 : 0.35 + 0.65 * Math.min(1, batt * 3), k = outro(s, SOURCES.breath, fx.reduced)
    place(g, W, H, fx, 0.62)
    // the people round him, waiting for a face to read
    for (let i = 0; i < 6; i++) sprite(g, (['f-man', 'f-teen', 'f-old', 'f-mum', 'f-big', 'f-girl'] as const)[i]!, X(-0.02 + i * 0.21), Y(0.3 + (i % 2) * 0.03), {h: Y(0.29), tint: [LOOK.coat1, LOOK.coat4, LOOK.coat2, LOOK.coat3, LOOK.coat6, LOOK.coat5][i]!, alpha: 0.75})
    g.fillStyle = lin(g, 0, 0, 0, Y(0.3), [[0, alpha(LOOK.night, 0.35)], [1, alpha(LOOK.night, 0.75)]]); g.fillRect(0, 0, W, H)
    // the radio: a big one, on two knees, its aerial up
    const bx = X(0.05), by = Y(0.175), bw = X(0.9), bh = Y(0.475)
    g.strokeStyle = LOOK.chromeDark; g.lineCap = 'round'; g.lineWidth = 9 * u; g.beginPath(); g.moveTo(X(0.86), by + 6); g.lineTo(X(0.99), Y(0.01)); g.stroke(); g.strokeStyle = LOOK.chromeHi; g.lineWidth = 3 * u; g.stroke()
    shade(g, 40 * u, 22 * u, 0.7); rr(g, bx, by, bw, bh, 30 * u); g.fillStyle = lin(g, 0, by, 0, by + bh, [[0, LOOK.bakeliteHi], [0.12, LOOK.bakelite], [1, mix(LOOK.bakelite, LOOK.shadow, 0.5)]]); g.fill(); noShadow(g)
    g.save(); rr(g, bx, by, bw, bh, 30 * u); g.clip(); texture(g, '/life/rush/tex/boards-albedo.webp', bx, by, bw, bh, 0.25, 'overlay'); g.restore(); g.strokeStyle = alpha(LOOK.chrome, 0.55); g.lineWidth = 4 * u; rr(g, bx + 8 * u, by + 8 * u, bw - 16 * u, bh - 16 * u, 24 * u); g.stroke()
    // the glass of the dial, lit from behind: the needle, and a mark where somebody was heard
    const gx = X(0.09), gw = X(0.82), gy = Y(0.205), gh = Y(0.115)
    rr(g, gx, gy, gw, gh, 12 * u); g.fillStyle = mix(LOOK.night, LOOK.dialFace, lit); g.fill(); g.save(); g.clip(); g.fillStyle = rad(g, gx + gw * s.knob, gy + gh, 0, gw * 0.6, [[0, alpha(LOOK.glow, 0.7 * lit)], [1, alpha(LOOK.glowDeep, 0.12 * lit)]]); g.fillRect(gx, gy, gw, gh)
    g.strokeStyle = alpha(LOOK.glowSoft, 0.25 + 0.5 * lit); for (let i = 0; i <= 40; i++) { g.lineWidth = i % 5 ? 2 : 4; const x = gx + gw * i / 40; g.beginPath(); g.moveTo(x, gy + gh * 0.96); g.lineTo(x, gy + gh * (i % 5 ? 0.78 : 0.62)); g.stroke() }
    s.voices.forEach(v => { if (!v.heard) return; const x = gx + gw * v.x; g.fillStyle = alpha(TONE[v.who], 0.35 + 0.6 * v.heard); g.beginPath(); g.moveTo(x, gy + gh * 0.5); g.lineTo(x - 11 * u, gy + gh * 0.2); g.lineTo(x + 11 * u, gy + gh * 0.2); g.fill() })
    shade(g, 8 * u, 0, 0.8, 5 * u); g.fillStyle = LOOK.stampRed; g.fillRect(gx + gw * s.knob - 3.5 * u, gy, 7 * u, gh); noShadow(g); g.fillStyle = lin(g, 0, gy, 0, gy + gh, [[0, alpha(LOOK.white, 0.22)], [0.4, alpha(LOOK.white, 0.02)], [1, alpha(LOOK.white, 0)]]); g.fillRect(gx, gy, gw, gh); g.restore()
    // the lamp of the roar over there, and the grille the voice comes out of
    const v = tuned(s), idx = v ? s.voices.indexOf(v) : 0, r1 = dead ? 0 : roar(s.t), lx = X(0.16), ly = Y(0.47)
    shade(g, 6 * u, 3 * u, 0.6); disc(g, lx, ly, X(0.062), LOOK.chromeDark); noShadow(g); disc(g, lx, ly, X(0.05), mix(LOOK.enamelDark, LOOK.glow, r1)); if (r1 > 0) { g.fillStyle = rad(g, lx, ly, 0, X(0.2), [[0, alpha(LOOK.glow, 0.55 * r1)], [1, alpha(LOOK.glow, 0)]]); g.fillRect(lx - X(0.2), ly - X(0.2), X(0.4), X(0.4)) } disc(g, lx - X(0.015), ly - X(0.018), X(0.012), alpha(LOOK.white, 0.6))
    const qx = X(0.26), qw = X(0.48), qy = Y(0.355), qh = Y(0.23)
    rr(g, qx, qy, qw, qh, 14 * u); g.fillStyle = mix(LOOK.night, LOOK.bakelite, 0.4); g.fill(); g.save(); g.clip()
    for (let i = 0; i < 21; i++) {
      const x = qx + qw * (i + 0.5) / 21, d = Math.abs(i - 10) / 10, wob = fx.reduced ? 0.7 : 0.55 + 0.45 * Math.sin(now * (v?.who === 'tears' ? 6 : 21) + i * (v?.who === 'count' ? 0.2 : 1.7))
      const loud = dead ? 0 : v ? jump(v, s.t, idx) * (1 - d * 0.7) * wob : 0.1 + 0.12 * hash(Math.floor(now * 14) * 31 + i), h = qh * (0.06 + 0.84 * loud)
      g.fillStyle = v ? mix(LOOK.night, TONE[v.who], 0.35 + 0.65 * loud) : alpha(LOOK.chrome, 0.3); rr(g, x - qw * 0.015, qy + qh / 2 - h / 2, qw * 0.03, h, 4 * u); g.fill()
    }
    g.fillStyle = alpha(LOOK.shadow, 0.35); for (let i = 0; i < 12; i++) g.fillRect(qx, qy + qh * i / 12, qw, 3 * u); g.restore()
    // the knob under his finger
    const kx = X(0.85), ky = Y(0.47), kr = X(0.085); shade(g, 14 * u, 8 * u, 0.65); disc(g, kx, ky, kr, LOOK.chromeDark); noShadow(g); disc(g, kx, ky, kr * 0.86, lin(g, kx - kr, ky - kr, kx + kr, ky + kr, [[0, LOOK.chromeHi], [0.5, LOOK.chrome], [1, LOOK.chromeDark]]))
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + s.knob * 7; g.strokeStyle = alpha(LOOK.shadow, 0.3); g.lineWidth = 2; g.beginPath(); g.moveTo(kx + Math.cos(a) * kr * 0.72, ky + Math.sin(a) * kr * 0.72); g.lineTo(kx + Math.cos(a) * kr * 0.86, ky + Math.sin(a) * kr * 0.86); g.stroke() } const a0 = s.knob * 7 - 2.6; disc(g, kx + Math.cos(a0) * kr * 0.56, ky + Math.sin(a0) * kr * 0.56, kr * 0.09, LOOK.stampRed)
    battery(g, X(0.79), Y(0.6), u, batt)
    // what each of them said, on a slip of its own
    s.voices.forEach((q, n) => {
      const x = X(slipX(n)), y = Y(SOURCES.slipY), w = X(0.215), h = Y(0.088), rot = (n - 1.5) * 0.035
      if (!q.slip) { g.strokeStyle = alpha(LOOK.paper, 0.22 + 0.5 * q.heard); g.setLineDash([9, 9]); g.lineWidth = 3; rr(g, x - w / 2, y - h / 2, w, h, 6); g.stroke(); g.setLineDash([]); if (q.heard > 0) { g.fillStyle = alpha(TONE[q.who], 0.4); g.fillRect(x - w / 2, y + h / 2 - 8, w * q.heard, 8) } return }
      const txt = paintedWord(`story.act.radio-dial.sources.w.${q.says ?? 'tears'}`), fade = q.cut ? mix(LOOK.paper, LOOK.paperDark, 0.65) : LOOK.paper
      strip(g, txt, x, y, w, h, {rot, color: fade, ink: q.cut ? LOOK.paperDark : LOOK.inkDark, size: 0.42}); g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = TONE[q.who]; g.fillRect(-w / 2, -h / 2, w, 9 * u); if (q.cut) struck(g, 0, 0, w * 0.86, 1, LOOK.stampRed, 7 * u, fromRight(txt)); g.restore()
    })
    // the microphone of the man who will say it to everybody
    const m = SOURCES.mic, mx = X(m.x), my = Y(m.y), open = s.out === 'two' || s.out === 'early', ready = s.voices.filter(q => q.slip && !q.cut && q.says).length
    g.globalAlpha = ready || open ? 1 : 0.55; shade(g, 20 * u, 10 * u, 0.6); disc(g, mx, my, X(0.1), lin(g, 0, my - X(0.1), 0, my + X(0.1), [[0, LOOK.steel], [1, LOOK.steelDark]])); noShadow(g); g.save(); g.beginPath(); g.arc(mx, my, X(0.085), 0, TAU); g.clip(); g.fillStyle = LOOK.night; g.fillRect(mx - X(0.1), my - X(0.1), X(0.2), X(0.2)); g.strokeStyle = alpha(LOOK.chrome, 0.6); g.lineWidth = 3 * u; for (let i = -9; i < 10; i++) { g.beginPath(); g.moveTo(mx + i * 13 * u - 60 * u, my - 70 * u); g.lineTo(mx + i * 13 * u + 60 * u, my + 70 * u); g.moveTo(mx + i * 13 * u + 60 * u, my - 70 * u); g.lineTo(mx + i * 13 * u - 60 * u, my + 70 * u); g.stroke() } g.restore(); g.globalAlpha = 1
    if (s.air > 0 && !s.out) holding(g, mx, my, X(0.118), s.air, ink.accent)
    if (open) for (let i = 0; i < 3; i++) { const q = fx.reduced ? 0.3 + i * 0.25 : (k * 2.2 + i / 3) % 1; g.strokeStyle = alpha(s.out === 'two' ? LOOK.paper : LOOK.glow, 0.7 * (1 - q)); g.lineWidth = 6 * u; g.beginPath(); g.arc(mx, my, X(0.11 + 0.75 * q), 0, TAU); g.stroke() }
    if (dead) { g.fillStyle = alpha(LOOK.night, 0.5 * ease(k * 2)); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.4); grain(g, W, H, 0.03)
  },
})
/** every source is a colour of voice */
const TONE: Record<Who, string> = {booth: LOOK.sky, ear: LOOK.glowSoft, count: LOOK.chrome, tears: LOOK.copperHi}
/** the battery: the only clock there is, and it is in the thing itself */
function battery(g: G, x: number, y: number, u: number, k: number): void {
  const w = 86 * u, h = 26 * u; g.strokeStyle = alpha(LOOK.chrome, 0.7); g.lineWidth = 3 * u; rr(g, x, y - h / 2, w, h, 5 * u); g.stroke(); g.fillStyle = alpha(LOOK.chrome, 0.7); g.fillRect(x + w + 2 * u, y - h * 0.22, 5 * u, h * 0.44)
  for (let i = 0; i < 5; i++) if (k * 5 > i) { g.fillStyle = alpha(k < 0.25 ? LOOK.stampRed : LOOK.glowSoft, Math.min(1, k * 5 - i)); g.fillRect(x + 5 * u + i * (w - 8 * u) / 5, y - h / 2 + 5 * u, (w - 8 * u) / 5 - 4 * u, h - 10 * u) }
}
