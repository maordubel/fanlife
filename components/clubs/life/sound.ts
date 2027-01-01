/**
 * LIFE, universal — sound: the game's recordings (public/life/sfx) with a synthesised fallback, and the owner's score
 * (public/life/music) on its own bus beneath them.
 * Woken by the first gesture, silent until then, and off the moment the supporter says so.
 *
 * The mix (lib/life/hood/soundMix.ts): one master, four buses (music · amb · sfx · voice). A voice ducks the music and
 * the air (voicePipe.ts tells this class when someone speaks); a reel or a cinema cut ducks them further (`duck`);
 * the crowd ducks the score in music.ts. Every gain moves on a ramp, sound off fades the master before the context
 * sleeps, and on iOS any later tap wakes a context the system suspended (a call, the lock screen).
 */
import {left, musicGain, resumeAt, type MusicMemory, type MusicTrack} from '@/lib/life/hood/music'
import {CEILING, held, lastStopCurve, loudest, mix, rampFor, RAMP, type Bus} from '@/lib/life/hood/soundMix'
import {setVoiceOut, voiceStop as voiceStopAll, type VoiceOut} from './voicePipe'
import {audible, recordedOf} from '@/lib/life/hood/soundScene'

const KEY = 'fan-life:life:sound'
/** the chirp-made cues and the level each plays at (files are peak-normalised, like the recordings) */
const CHIRP: Record<string, number> = {
  'phone-text': 0.42, 'box-lid': 0.5, flash: 0.5, rewind: 0.42, 'stamp-pass': 0.5, 'stamp-miss': 0.5, 'stamp-new': 0.48,
  secret: 0.42, 'envelope-tear': 0.5, letter: 0.38, 'clock-hot': 0.5, 'clock-tick': 0.28, ledger: 0.28, fuse: 0.3,
  clang: 0.55, pickup: 0.42, objective: 0.45, caught: 0.5, spray: 0.4,
}


type Deck = {/** hears what comes into the graph, before any gain (`heard`) */ ear?: AnalyserNode | null; /** the track's second the ear last heard something at */ heardAt?: number; /** its level, before the player's own volume moved it */ level?: number; /** what it is heard through (a film's palms over his ears) */ low?: BiquadFilterNode | null; /** the level a film last asked for */ want?: number; el: HTMLAudioElement; gain: GainNode | null; track: MusicTrack | null; stopAt: number}

/** the old surface names (HoodHost before the floors) on the five floors of soundScene.ts */
const SURFACE: Record<string, string> = {floor: 'tile', street: 'asphalt', terrace: 'concrete'}

/** Apple's own engine: every browser on an iPhone or an iPad, and Safari on a Mac */
export const appleEngine = (n: {userAgent: string; vendor?: string; maxTouchPoints?: number; platform?: string} | undefined = typeof navigator === 'undefined' ? undefined : navigator): boolean =>
  !!n && (/iP(hone|ad|od)/.test(n.userAgent) || (/Mac/.test(n.platform ?? n.userAgent) && (n.maxTouchPoints ?? 0) > 1) || /Apple/.test(n.vendor ?? ''))

export class LifeSound implements VoiceOut {
  private ctx: AudioContext | null = null
  /** the one master and the four buses under it (soundMix.ts) */
  private master: GainNode | null = null
  private buses: Partial<Record<Bus, GainNode>> = {}
  private gains: Record<Bus | 'master', number> = {master: 1, music: 1, amb: 1, sfx: 1, voice: 1}
  private voiceOn = false
  private cinemaOn = false
  private graph(c: AudioContext) {
    if (!this.master) { this.master = c.createGain(); this.master.gain.value = this.on ? 1 : 0.0001; const last = c.createWaveShaper(); last.curve = lastStopCurve(); this.master.connect(last).connect(c.destination); this.gains.master = this.on ? 1 : 0 }
    for (const b of ['music', 'amb', 'sfx', 'voice'] as const) if (!this.buses[b]) { const g = c.createGain(); g.gain.value = 1; g.connect(this.master); this.buses[b] = g }
  }
  private busOf(c: AudioContext, b: Bus): AudioNode { this.graph(c); return this.buses[b]! }
  /** cues go through the effects bus */
  private bus(c: AudioContext): AudioNode { return this.busOf(c, 'sfx') }
  /** the room tone, the street, the crowd and the city's air go through the ambience bus */
  private ambBus(c: AudioContext): AudioNode { return this.busOf(c, 'amb') }
  /** every gain to where the mix says, on a ramp (never a jump: no clicks) */
  private applyMix() {
    const c = this.ctx
    if (!c || !this.master) return
    const m = mix({on: this.on, voice: this.voiceOn, cinema: this.cinemaOn})
    const set = (node: GainNode, from: number, to: number, tc: number) => { node.gain.cancelScheduledValues(c.currentTime); node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), c.currentTime); node.gain.setTargetAtTime(Math.max(0.0001, to), c.currentTime, from === to ? 0.05 : tc) }
    set(this.master, this.gains.master, m.master, m.master < this.gains.master ? RAMP.off : RAMP.master); this.gains.master = m.master
    for (const b of ['music', 'amb', 'sfx', 'voice'] as const) { const n = this.buses[b]; if (n) set(n, this.gains[b], m[b], rampFor(this.gains[b], m[b])); this.gains[b] = m[b] }
  }
  private noise: AudioBuffer | null = null
  on = true

  constructor() {
    try { this.on = window.localStorage.getItem(KEY) !== 'off' } catch { /* private mode: sound stays on for the visit */ }
  }

  private offAt = 0
  set(on: boolean) {
    this.on = on
    try { window.localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* not remembered, still obeyed */ }
    const c = this.ctx
    if (!c) return
    if (on) { this.offAt = 0; void c.resume().then(() => this.applyMix(), () => this.applyMix()); return }
    // off is everything: the voice stops in its word, the master fades (no click), then the score's elements pause and the context sleeps
    voiceStopAll(); this.applyMix()
    const at = this.offAt = performance.now()
    window.setTimeout(() => { if (this.offAt !== at || this.on) return; voiceStopAll(); this.decks.forEach(d => d.el.pause()); void this.ctx?.suspend() }, RAMP.off * 4000)
  }

  /* ---------- the voice bus (voicePipe.ts) ---------- */
  routeVoice(el: HTMLAudioElement): (() => void) | null {
    const c = this.ctx
    if (!c || !this.on) return null
    try {
      const src = c.createMediaElementSource(el); src.connect(this.busOf(c, 'voice'))
      return () => { try { src.disconnect() } catch { /* gone */ } }
    } catch { return null }
  }
  voiceSpeaking(on: boolean) { if (this.voiceOn !== on) { this.voiceOn = on; this.applyMix() } }

  /* ---------- iOS: unlock on the first tap, and wake again after the system suspends the context ---------- */
  private unlocked = false
  private nudge = () => {
    const c = this.ctx; if (!c || !this.on) return
    if (c.state !== 'running') void c.resume().catch(() => { /* the next tap tries again */ })
    // a score the browser refused is asked for again inside the tap itself: on an iPhone only this one is granted
    const d = this.live; if (d && d.el.paused && d.stopAt === 0 && !document.hidden) void d.el.play().catch(() => { /* the next tap */ })
  }
  private unlock(c: AudioContext) {
    if (this.unlocked) return
    this.unlocked = true
    // a one-sample silent buffer started inside the gesture: older iOS opens the output only this way
    try { const b = c.createBuffer(1, 1, c.sampleRate), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0) } catch { /* nothing to unlock */ }
    try {
      window.addEventListener('pointerdown', this.nudge, {passive: true}); window.addEventListener('touchend', this.nudge, {passive: true}); window.addEventListener('keydown', this.nudge)
      document.addEventListener('visibilitychange', this.nudge)
    } catch { /* no window */ }
  }

  /** Call from the tap that opens the game (soundPrime.ts): the score's element is started and held inside the tap, so
   *  the opening film, which begins with no further touch, is allowed its music. */
  prime(track: MusicTrack) {
    this.wake()
    const d = this.ctx && this.on && !this.live ? this.deck() : null
    if (!d) return
    d.track = track; d.el.preload = 'auto'; d.el.src = `/life/music/${track}.${this.musicExt()}`
    const hold = () => { if (this.live !== d) d.el.pause() }
    void d.el.play().then(hold, () => { /* refused: the next tap asks again */ })
  }

  /** Call from a gesture. Browsers refuse audio that nobody asked for. */
  wake() {
    if (!this.on) return
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext
        if (!Ctor) return
        this.ctx = new Ctor()
        const buf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate), d = buf.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
        this.noise = buf
        this.graph(this.ctx)
        setVoiceOut(this)
        // what Maor recorded (sfx manifest, `maor-*` sources): only these may sound as steps or room tone
        if (typeof fetch === 'function') fetch('/life/sfx/manifest.json').then(r => (r.ok ? r.json() : null)).then(m => { this.recorded = recordedOf(m) }).catch(() => { /* nothing recorded: silent */ })
      }
      this.unlock(this.ctx)
      if (this.ctx.state !== 'running') void this.ctx.resume()
      this.preload(['door', 'page', 'coins', 'tick', 'reveal', ...Object.keys(CHIRP)])
    } catch { this.ctx = null; this.bedGain = null }
  }

  private tone(freq: number, len: number, gain: number, type: OscillatorType = 'sine', slide = 0, delay = 0) {
    const c = this.ctx
    if (!c || !this.on) return
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + len)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.min(gain, CEILING.tone), t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(this.bus(c))
    o.start(t)
    o.stop(t + len + 0.05)
  }

  private hiss(len: number, gain: number, from: number, to: number, q = 0.8, delay = 0) {
    const c = this.ctx
    if (!c || !this.on || !this.noise) return
    const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise
    s.loop = true
    f.type = 'bandpass'
    f.Q.value = q
    f.frequency.setValueAtTime(from, t)
    f.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.min(gain, CEILING.hiss), t + Math.min(0.25, len / 3))
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(f).connect(g).connect(this.bus(c))
    s.start(t)
    s.stop(t + len + 0.05)
  }

  /** Real recordings (public/life/sfx) lead; the synthesised cue below is the fallback while one loads, or if it never does. */
  private bufs = new Map<string, AudioBuffer | null>()
  /** how loud each recording is at its loudest, measured when it arrives (soundMix.ts → loudest) */
  private loud = new Map<string, number>()
  private surface = 'asphalt'
  /** the owner's own recordings (sfx manifest); empty until it arrives */
  private recorded: ReadonlySet<string> = new Set()
  private stepN = 0
  private ext(): 'ogg' | 'm4a' {
    try { return document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a' } catch { return 'm4a' }
  }
  private load(name: string): AudioBuffer | null {
    if (this.bufs.has(name)) return this.bufs.get(name) ?? null
    this.bufs.set(name, null)
    const c = this.ctx
    if (c && typeof fetch === 'function') {
      fetch(`/life/sfx/${name}.${this.ext()}`).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('sfx')))).then(b => c.decodeAudioData(b)).then(buf => { this.loud.set(name, loudest(buf.getChannelData(0), buf.sampleRate)); this.bufs.set(name, buf) }).catch(() => { /* synth stays */ })
    }
    return null
  }
  private sample(name: string, gain = 0.6, rate = 1, delay = 0): boolean {
    const c = this.ctx, b = this.load(name)
    if (!c || !this.on || !b) return false
    const s = c.createBufferSource(), g = c.createGain()
    s.buffer = b; s.playbackRate.value = rate; 
    const crowd = /^c(rowd|hant)-/.test(name), at = c.currentTime + delay
    // (a crowd rises, it is never switched on: three tenths of a second to its level)
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(held(gain, this.loud.get(name) ?? 0, crowd ? CEILING.crowd : CEILING.cue), at + (crowd ? 0.3 : 0.004))
    s.connect(g).connect(this.bus(c))
    s.start(c.currentTime + delay)
    return true
  }
  /** the tattoo machine: a coil's buzz that lifts and leans as the hand moves (made here, two seconds, no file) */
  private needle(): boolean {
    const c = this.ctx; if (!c || !this.on) return false
    const o = c.createOscillator(), h = c.createOscillator(), low = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime
    o.type = 'sawtooth'; h.type = 'square'; o.frequency.value = 118; h.frequency.value = 59; low.type = 'lowpass'; low.frequency.value = 1500; low.Q.value = 2
    g.gain.setValueAtTime(0, t); for (const [at, v, f] of [[0.05, 0.05, 118], [0.5, 0.035, 110], [0.62, 0.055, 124], [1.15, 0.04, 112], [1.28, 0.06, 126], [1.85, 0.045, 116]] as const) { g.gain.linearRampToValueAtTime(v, t + at); o.frequency.linearRampToValueAtTime(f, t + at) }
    g.gain.linearRampToValueAtTime(0, t + 2.05); o.connect(low); h.connect(low); low.connect(g).connect(this.bus(c)); for (const q of [o, h]) { q.start(t); q.stop(t + 2.1) }
    return true
  }
  /** Warm the cues a room is about to need, so the first door or step is already a real one. */
  preload(names: string[]) { names.forEach(n => this.load(n)) }
  /** the floor under his feet (soundScene.ts → floor: asphalt · tile · wood · concrete · sand); a new floor's steps are warmed */
  setSurface(s: string) {
    const f = SURFACE[s] ?? s
    if (f !== this.surface) { this.surface = f; this.preload([1, 2, 3].map(n => `step-${f}-${n}`).filter(k => this.recorded.has(k))) }
  }
  /** the room's own tone (soundScene.ts → room), crossfaded on the ambience bus, only if Maor recorded it; else silence */
  room(name: string | null, level = 0) { this.ambience(audible(name, this.recorded), level) }

  private real(cue: string): boolean {
    const jit = 0.94 + Math.random() * 0.12
    switch (cue) {
      // the floor's own three steps, only once Maor has recorded them (never a synthesised step): until then, silence
      case 'step': { this.stepN = (this.stepN % 3) + 1; const k = `step-${this.surface}-${this.stepN}`; if (!this.recorded.has(k)) return true; this.sample(k, this.surface === 'sand' ? 0.17 : this.surface === 'wood' ? 0.2 : 0.22, jit); return true }
      case 'door': return this.sample('door', 0.55)
      case 'coin': return this.sample('coins', 0.5)
      case 'page': return this.sample('page', 0.5, jit)
      case 'tick': return this.sample('tick', 0.35)
      case 'choice': return this.sample('choice', 0.4)
      case 'open': return this.sample('ui-open', 0.4)
      case 'close': return this.sample('ui-close', 0.4)
      case 'whistle': return this.sample('whistle-' + (1 + Math.floor(Math.random() * 3)), 0.5)
      case 'murmur': return this.sample('crowd-real-murmur', 0.45)
      case 'roar': return this.sample('crowd-real-goal', 0.6)
      case 'bus': return this.sample('bus-door', 0.55)
      case 'clap': return this.sample('crowd-claps', 0.5)
      case 'keep': return this.sample('box-item', 0.5)
      case 'reveal': return this.sample('reveal', 0.5)
      case 'end': return this.sample('ending', 0.5)
      case 'radio': return this.sample('radio-tune', 0.5)
      case 'kick': return this.sample('ball-kick', 0.6, jit)
      case 'bounce': return this.sample('ball-bounce', 0.5, jit)
      case 'bell': return this.sample('bell-shop', 0.5)
      case 'heart': return this.sample('heart', 0.5)
      case 'click': return this.sample('ui-click', 0.35)
      case 'needle': return this.needle()
      case 'car': return this.sample('car-pass', 0.3, jit)
      case 'year': return this.sample('year-turn', 0.5)
      case 'swell': return this.sample('crowd-swell', 0.45)
      // the owner's own ground: the breath going up as the ball nears a goal, and the gasp when it goes wide
      case 'build': return this.sample('crowd-real-build', 0.42, jit)
      case 'miss': return this.sample('crowd-real-miss', 0.5, jit)
      // the gate: the stub torn off, then the turnstile's bar (the metal clang, pitched down and short)
      case 'ticket-tear': return this.sample('envelope-tear', 0.45, 1.15 * jit)
      // after our goal, inside: the end finds its song (the owner's own terrace recording: Hapoel's song, Hapoel's ground only)
      case 'sing': return this.sample('chant-derby', 0.34)
      // elsewhere, the ground after a goal: the owner's recording of the end still buzzing
      case 'after': return this.sample('crowd-real-after', 0.4)
      // a tin lid on the stones: the gate's clang up high, and again as it settles
      // a pane goes: the blow, then the glass coming down on the stones, thinner each time
      case 'glass': for (const [v, r, at] of [[0.42, 2.6, 0], [0.3, 3.3, 0.07], [0.22, 3.9, 0.3], [0.16, 3.5, 0.42], [0.1, 4, 0.62], [0.07, 3.7, 0.85]] as const) this.sample('clang', v, r * jit, at); return this.recorded.has('clang')
      case 'tin-lid': this.sample('clang', 0.5, 1.5 * jit); this.sample('clang', 0.24, 1.9 * jit, 0.42); this.sample('clang', 0.12, 2.15 * jit, 0.68); return this.recorded.has('clang')
      case 'paper-mat': return this.sample('stamp', 0.34, 1.5 * jit)
      case 'paper-flap': return this.sample('page', 0.6, 0.72 * jit)
      case 'turnstile': return this.sample('clang', 0.32, 0.62 * jit)
      case 'schoolbell': return this.sample('bell-school', 0.4)
      // the cues the story's indicators call (lib/life/hood/sfx.ts)
      case 'sticker': return this.sample('stamp', 0.45, 1.35 * jit)
      case 'album': return this.sample('page', 0.5, 0.86 * jit)
      case 'static': return this.sample('radio-open', 0.42)
      case 'groan': return this.sample('crowd-groan', 0.45)
      case 'hush': return this.sample('crowd-hush', 0.4)
      case 'gauge-up': return this.sample('gauge-up', 0.4)
      case 'gauge-down': return this.sample('gauge-down', 0.4)
      case 'stamp': return this.sample('stamp', 0.5)
      default: {
        // Season One and RUSH cues synthesised with chirp (scripts/life/audio/life-cues.cx.js): one file each, named as the cue
        const g = CHIRP[cue]
        return g === undefined ? false : this.sample(cue, g, cue === 'ledger' || cue === 'clock-tick' || cue === 'pickup' ? jit : 1)
      }
    }
  }

  private amb: {name: string; gain: GainNode; src: AudioBufferSourceNode} | null = null
  private ambWant: string | null = null
  /** The place's own air — a real loop under everything, crossfaded as the supporter walks from one kind of place to another. */
  ambience(name: string | null, level = 0.5) {
    const c = this.ctx
    this.ambWant = name
    if (!c || !this.on) return
    if (name) level = held(level, this.loud.get(name) ?? 0, CEILING.bed)
    if (this.amb && this.amb.name === name) { this.amb.gain.gain.setTargetAtTime(Math.max(0.0001, level), c.currentTime, 0.8); return }
    if (this.amb) {
      const old = this.amb; this.amb = null
      old.gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.7)
      window.setTimeout(() => { try { old.src.stop() } catch { /* ended */ } }, 3000)
    }
    if (!name) return
    const b = this.load(name)
    if (!b) { window.setTimeout(() => { if (this.ambWant === name && !this.amb) this.ambience(name, level) }, 900); return }
    const src = c.createBufferSource(), g = c.createGain()
    src.buffer = b; src.loop = true; g.gain.value = 0.0001
    src.connect(g).connect(this.ambBus(c)); src.start()
    g.gain.setTargetAtTime(Math.max(0.0001, level), c.currentTime, 0.9)
    this.amb = {name, gain: g, src}
  }

  private loops = new Map<string, {name: string; gain: GainNode; src: AudioBufferSourceNode}>()
  private loopWant = new Map<string, string | null>()
  /**
   * A named loop of its own, beside the place's air: the open street keeps two at once (the street by its hour, and the
   * ground's crowd, heard long before it is seen). `null` fades it out. A recording that has not arrived is asked for
   * again; nothing ever waits on it.
   */
  loop(id: string, name: string | null, level = 0.4) {
    const c = this.ctx
    this.loopWant.set(id, name)
    if (!c || !this.on) return
    if (name) level = held(level, this.loud.get(name) ?? 0, /^c(rowd|hant)-/.test(name) ? CEILING.crowd : CEILING.bed)
    const cur = this.loops.get(id)
    if (cur && cur.name === name) { cur.gain.gain.setTargetAtTime(Math.max(0.0001, level), c.currentTime, 0.6); return }
    if (cur) {
      this.loops.delete(id)
      cur.gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.8)
      window.setTimeout(() => { try { cur.src.stop() } catch { /* ended */ } }, 3600)
    }
    if (!name) return
    const b = this.load(name)
    if (!b) { window.setTimeout(() => { if (this.loopWant.get(id) === name && !this.loops.has(id)) this.loop(id, name, level) }, 900); return }
    const src = c.createBufferSource(), g = c.createGain()
    src.buffer = b; src.loop = true; g.gain.value = 0.0001
    src.connect(g).connect(this.ambBus(c)); src.start()
    g.gain.setTargetAtTime(Math.max(0.0001, level), c.currentTime, 1.1)
    this.loops.set(id, {name, gain: g, src})
  }

  play(cue: string) {
    if (this.real(cue)) return
    switch (cue) {
      case 'voice-low': case 'voice-high': {
        const f = cue === 'voice-high' ? 196 : 146.83
        for (const offset of [-2, 0, 3]) {
          this.tone(f+offset, .34, .037, 'triangle', -3, .025)
          this.tone(3*f+offset, .26, .012, 'sine', -6, .045)
        }
        break
      }
      case 'crew-drum': this.tone(138, .22, .16, 'sine', -76); this.hiss(.045,.065,220,820,.65); break
      case 'crew-horn': this.tone(392,.18,.04,'sawtooth'); this.tone(493,.21,.03,'triangle'); break
      // a moped's own horn: two short ones; a rocket: up, then the crack over the roofs (acts3d: the convoy, three in the morning)
      case 'moto-horn': for (const d of [0, 0.15]) { this.tone(466, 0.1, 0.05, 'square', 0, d); this.tone(587, 0.1, 0.03, 'square', 0, d) } break
      case 'rocket': this.hiss(0.9, 0.06, 900, 4200, 1.6); this.tone(92, 0.5, 0.2, 'sine', -50, 0.98); this.hiss(0.7, 0.14, 1800, 300, 0.6, 0.98); break
      // the workshop: the wet roller, the bucket, and the press, whose own voice says how she is (she hums when the hand is right)
      case 'paint-roll': this.hiss(0.2, 0.05, 620 + Math.random() * 160, 380, 1.1); break
      case 'paint-dip': this.hiss(0.16, 0.09, 420, 1500, 1.4); this.tone(240, 0.16, 0.05, 'sine', 190, 0.05); break
      case 'gear-slow': this.tone(68, 0.12, 0.09, 'triangle', -14); this.hiss(0.05, 0.04, 480, 300, 1.2); break
      case 'gear-fine': this.tone(98, 0.16, 0.08, 'triangle', -8); this.tone(147, 0.24, 0.028, 'sine', 0, 0.02); this.tone(220, 0.24, 0.014, 'sine', 0, 0.02); this.hiss(0.05, 0.04, 760, 480, 1.2); break
      case 'gear-fast': this.tone(148, 0.09, 0.08, 'sawtooth', 26); this.hiss(0.08, 0.07, 1500, 2600, 2.4); break
      // hands and people: a card off the thumb, the brush through a coat, a dog's nose, and one short bark
      case 'card-flick': this.hiss(0.05, 0.12, 2600, 5200, 1.6); this.tone(520, 0.03, 0.03, 'square', -200); break
      case 'paper-toss': this.hiss(0.16, 0.07, 1400, 3600, 1.1); break
      // a match on its box, and it takes; a cap comes off a bottle, and lands (hood/mood.ts)
      case 'match': this.hiss(0.09, 0.13, 2600, 5200, 1.2); this.hiss(0.42, 0.1, 5200, 1100, 0.7, 0.08); this.hiss(0.9, 0.022, 900, 500, 0.6, 0.45); break
      case 'clink': for (const [f, v] of [[2350, 0.09], [3120, 0.06], [4480, 0.03]] as const) this.tone(f, 0.42, v, 'sine'); this.tone(2510, 0.3, 0.035, 'sine', 0, 0.03); break
      case 'crack': this.hiss(0.03, 0.2, 3200, 1500, 2.2); this.hiss(0.05, 0.1, 1800, 2600, 1.6, 0.05); break
      case 'cap': this.tone(210, 0.07, 0.16, 'triangle', 260); this.hiss(0.34, 0.12, 5200, 2200, 0.8, 0.02); for (const [d, v] of [[0.62, 0.05], [0.74, 0.035], [0.82, 0.024], [0.87, 0.016]] as const) this.tone(3100, 0.05, v, 'triangle', -200, d); break
      case 'paper-mat': this.hiss(0.05, 0.14, 900, 380, 0.9); this.tone(150, 0.07, 0.1, 'triangle', -60); break
      case 'paper-flap': this.hiss(0.14, 0.12, 700, 2600, 0.8); break
      case 'glass': for (const [d, k] of [[0, 1], [0.3, 0.6], [0.62, 0.35], [0.85, 0.2]] as const) { this.tone(2900, 0.2, 0.03 * k, 'triangle', 60, d); this.tone(4100, 0.16, 0.02 * k, 'triangle', -40, d); this.hiss(0.09, 0.14 * k, 5200, 3000, 1, d) } break
      case 'tin-lid': for (const [d, k] of [[0, 1], [0.42, 0.5], [0.68, 0.25]] as const) { this.tone(1180, 0.34, 0.05 * k, 'triangle', -30, d); this.tone(1730, 0.28, 0.035 * k, 'triangle', 20, d); this.hiss(0.05, 0.12 * k, 2600, 1400, 1.2, d) } break
      // a fingertip on wet glass: it catches, and slides
      case 'glass-squeak': case 'glass-squeak-low': { const f = (cue === 'glass-squeak' ? 1180 : 760) * (0.92 + Math.random() * 0.16); this.tone(f, 0.11, 0.022, 'sine', f * 0.35); this.hiss(0.2, 0.03, f * 1.6, f * 2.2, 5, 0.02); break }
      case 'glass-breath': this.hiss(1.1, 0.1, 480, 1500, 0.7); break
      case 'radio-knob': this.hiss(0.03, 0.12, 2400, 900, 1.4); this.tone(210, 0.05, 0.09, 'triangle', -90); break
      // the engine lets go, shakes once, and it is quiet
      case 'engine-off': this.tone(62, 0.7, 0.12, 'sawtooth', -34); this.hiss(0.6, 0.08, 320, 90, 0.8); this.tone(44, 0.12, 0.12, 'triangle', -14, 0.68); break
      // brakes with no oil on them: two reeds a hair apart, falling as the wheels stop
      case 'brakes': this.tone(1480, 1.25, 0.05, 'sawtooth', -360); this.tone(1507, 1.25, 0.04, 'sawtooth', -372); this.hiss(1.2, 0.05, 2600, 1300, 2.4); break
      // what a man whistles at six in the morning, a note a paper
      case 'note-1': case 'note-2': case 'note-3': case 'note-4': case 'note-5': case 'note-6': case 'note-7': case 'note-8': { const f = [784, 880, 988, 1175, 1319, 1568, 1760, 1976][Number(cue.slice(5)) - 1]!; this.tone(f * 0.97, 0.05, 0.03, 'sine', f * 0.03); this.tone(f, 0.26, 0.075, 'sine', 6, 0.04); this.hiss(0.2, 0.012, f, f, 6, 0.03); break }
      case 'dog-brush': this.hiss(0.24, 0.05, 1200 + Math.random() * 300, 2400, 0.8); break
      case 'dog-sniff': this.hiss(0.07, 0.05, 900, 1700, 2.2); this.hiss(0.06, 0.04, 1100, 2000, 2.2, 0.13); break
      case 'dog-bark': this.tone(330, 0.1, 0.16, 'sawtooth', -150); this.hiss(0.09, 0.1, 900, 500, 1.4); break
      case 'paper-knife': this.hiss(0.16, 0.14, 3400, 900, 1.2); this.tone(120, 0.12, 0.12, 'triangle', -50, 0.1); break
      case 'page': this.hiss(0.12, 0.05, 2600, 1400, 0.9); break
      case 'tick': this.tone(660, 0.06, 0.04, 'triangle'); break
      case 'door': this.tone(140, 0.16, 0.12, 'triangle', -50); this.hiss(0.14, 0.04, 500, 300, 1); break
      case 'coin': this.tone(1320, 0.09, 0.06, 'square'); this.tone(1980, 0.16, 0.05, 'square', 0, 0.07); break
      case 'whistle': this.tone(2200, 0.5, 0.06, 'sine', 180); this.tone(2260, 0.5, 0.04, 'sine', 160); break
      case 'radio': this.hiss(0.9, 0.06, 1800, 3200, 0.5); this.tone(520, 0.3, 0.03, 'sawtooth', 240, 0.5); break
      case 'murmur': this.hiss(2.2, 0.07, 320, 420, 0.6); break
      case 'roar': this.hiss(2.6, 0.2, 380, 1500, 0.5); this.hiss(2.2, 0.1, 900, 2400, 0.7, 0.15); break
      case 'bus': this.tone(70, 1.4, 0.12, 'sawtooth', 30); this.hiss(1.2, 0.04, 200, 320, 0.6); break
      case 'clap': this.hiss(0.09, 0.16, 1500, 900, 0.9); break
      case 'keep': this.tone(523, 0.14, 0.06, 'triangle'); this.tone(784, 0.3, 0.06, 'triangle', 0, 0.12); break
      case 'reveal': this.tone(392, 0.9, 0.035, 'sine'); this.tone(588, 0.9, 0.03, 'sine', 0, 0.12); this.tone(784, 1.3, 0.03, 'sine', 0, 0.26); this.hiss(1.4, 0.03, 600, 2400, 0.4); break
      case 'end': this.tone(392, 0.3, 0.06, 'triangle'); this.tone(523, 0.3, 0.06, 'triangle', 0, 0.22); this.tone(659, 0.6, 0.06, 'triangle', 0, 0.44); break
      default: break
    }
  }

  private bedGain: GainNode | null = null

  /* ---------- the city's own air (round 5, soundScene.ts → cityAir): synthesised, nothing fetched ---------- */
  private cityBed: {kind: string; gain: GainNode; lfo: OscillatorNode} | null = null
  /** the sea's wash (a slow swell of low noise) or a river (a steady brighter murmur), at a level; null fades it out */
  city(kind: 'sea' | 'river' | null, level: number) {
    const c = this.ctx
    if (!c || !this.on || !this.noise) return
    if (this.cityBed && this.cityBed.kind !== kind) { const old = this.cityBed; old.gain.gain.setTargetAtTime(0.0001, c.currentTime, 1.2); window.setTimeout(() => { try { old.lfo.stop() } catch { /* stopped */ } }, 5000); this.cityBed = null }
    if (!kind) return
    if (!this.cityBed) {
      const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), swell = c.createGain(), lfo = c.createOscillator(), depth = c.createGain()
      src.buffer = this.noise; src.loop = true
      f.type = kind === 'sea' ? 'lowpass' : 'bandpass'; f.frequency.value = kind === 'sea' ? 520 : 900; f.Q.value = kind === 'sea' ? 0.4 : 0.6
      // the swell: a slow wave on the gain (about one in nine seconds for the sea, a light ripple for a river)
      lfo.frequency.value = kind === 'sea' ? 0.11 : 0.4; depth.gain.value = kind === 'sea' ? 0.5 : 0.15; swell.gain.value = 0.6
      lfo.connect(depth).connect(swell.gain)
      g.gain.value = 0.0001
      src.connect(f).connect(swell).connect(g).connect(this.ambBus(c)); src.start(); lfo.start()
      this.cityBed = {kind, gain: g, lfo}
    }
    this.cityBed.gain.gain.setTargetAtTime(Math.max(0.0001, Math.min(1, level) * 0.35), c.currentTime, 1.6)
  }
  /** a call across the city, far off: a ship's horn, a tram's bell, church bells, gulls */
  cityCall(kind: 'horn' | 'tram' | 'bells' | 'gulls') {
    switch (kind) {
      case 'horn': this.tone(110, 2.4, 0.035, 'sawtooth'); this.tone(165, 2.4, 0.02, 'sawtooth'); break
      case 'tram': this.tone(1320, 0.5, 0.018, 'triangle'); this.tone(1320, 0.5, 0.016, 'triangle', 0, 0.28); this.hiss(1.6, 0.012, 300, 200, 0.7, 0.1); break
      case 'bells': [0, 1.1, 2.2].forEach((d, i) => { this.tone(i % 2 ? 392 : 330, 2.2, 0.016, 'sine', 0, d); this.tone(i % 2 ? 784 : 660, 1.4, 0.006, 'sine', 0, d) }); break
      case 'gulls': [0, 0.35, 1.3].forEach(d => this.tone(1700 + Math.random() * 300, 0.32, 0.008, 'triangle', -700, d)); break
    }
  }

  /** The town's own sound: a crowd that is far away, and nearer the closer the supporter walks to the ground. 0 is silence. */
  bed(level: number) {
    const c = this.ctx
    if (!c || !this.on || !this.noise) return
    if (!this.bedGain) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
      s.buffer = this.noise; s.loop = true
      f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.5
      g.gain.value = 0.0001
      s.connect(f).connect(g).connect(this.ambBus(c))
      s.start()
      this.bedGain = g
    }
    this.bedGain.gain.setTargetAtTime(Math.max(0.0001, Math.min(1, level) * 0.05), c.currentTime, 1.4)
  }

  /* ---------- the score (the owner's own music, public/life/music; music.ts chooses, this plays) ---------- */
  private decks: Deck[] = []
  private live: Deck | null = null
  private mem: MusicMemory = {}
  private missing = new Set<string>()
  private deaf = false
  private musicExt(): 'webm' | 'm4a' {
    // an iPhone says it plays webm, and then plays it past the graph: no gain, no filter and no bus reached it, so it stood at full
    // whatever the settings said (owner, 31.12.2026). Apple's own engine is always given the m4a
    if (this.deaf || appleEngine()) return 'm4a'
    try { return document.createElement('audio').canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'm4a' } catch { return 'm4a' }
  }
  private noDeck = false
  private deck(): Deck | null {
    const c = this.ctx
    if (!c || this.noDeck) return null
    const free = this.decks.find(d => d !== this.live && d.stopAt === 0 && d.el.paused) ?? (this.decks.length < 2 ? null : this.decks.find(d => d !== this.live) ?? null)
    if (free) return free
    // streamed, never decoded whole: a media element through the music bus (falls back to the element's own volume)
    const el = new Audio(); el.loop = true; el.preload = 'none'; el.crossOrigin = 'anonymous'
    let gain: GainNode | null = null, low: BiquadFilterNode | null = null, ear: AnalyserNode | null = null
    try {
      const src = c.createMediaElementSource(el); gain = c.createGain(); gain.gain.value = 0.0001; low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 20000; src.connect(low).connect(gain).connect(this.busOf(c, 'music')); ear = c.createAnalyser(); ear.fftSize = 256; src.connect(ear)
    } catch {
      // no graph for this element: only its own volume is left, and an iPhone puts that back to full a moment after it is set
      // (it even reads back as set): the score would play over everything. A story without a score is better; not asked again
      this.noDeck = true; return null
    }
    const d: Deck = {el, gain, low, ear, track: null, stopAt: 0}
    el.addEventListener('error', () => { if (d.track) this.missing.add(d.track) })
    this.decks.push(d)
    return d
  }
  /**
   * Is what we hear what we hold? An element that plays past the graph cannot be turned down by it. When a deck runs on for
   * three seconds and nothing of it comes into the graph, it is given the other file; if that one goes past it too, there is
   * no score at all: a story without one is better than one nobody can turn down. Asked only until the first note is heard: the
   * way in is then proven, and the quiet a track ends in is the track's own (most of ours end in three seconds of it and more).
   */
  private proven: 'webm' | 'm4a' | null = null
  private heard(d: Deck) {
    const c = this.ctx
    if (!c || c.state !== 'running' || !d.ear || d.el.paused || !d.track || document.hidden) { d.heardAt = undefined; return }
    const kind = this.musicExt(), end = d.el.duration
    if (this.proven === kind || (Number.isFinite(end) && d.el.currentTime > end - 12)) { d.heardAt = undefined; return }
    const b = new Uint8Array(d.ear.fftSize); d.ear.getByteTimeDomainData(b)
    const now = d.el.currentTime
    if (b.some(v => Math.abs(v - 128) > 1)) { this.proven = kind; return }
    if (d.heardAt === undefined || now < d.heardAt) { d.heardAt = now; return }
    if (now - d.heardAt < 3) return
    d.heardAt = undefined; d.el.pause()
    if (kind === 'm4a') { this.live = null; this.noDeck = true; this.decks.forEach(q => q.el.pause()); return }
    this.deaf = true; d.el.src = `/life/music/${d.track}.m4a`; void d.el.play().catch(() => { /* the next tap */ })
  }
  /** the player's own volume, the moment he sets it: the game is resting behind the settings, and the director is not asked until it runs again */
  private own = 0.8
  musicVolume(v: number) {
    const was = this.own; this.own = v
    if (v <= 0) { this.music(null, 0, 0.25); return }
    const d = this.live; if (d && was > 0 && was !== v) this.ramp(d, (d.level ?? 0) * musicGain(v) / musicGain(was), 0.25)
  }
  private ramp(d: Deck, level: number, fade: number) {
    const c = this.ctx
    d.level = level
    if (d.gain && c) { d.gain.gain.cancelScheduledValues(c.currentTime); d.gain.gain.setTargetAtTime(Math.max(0.0001, level), c.currentTime, Math.max(0.05, fade / 3)) }
    else d.el.volume = Math.max(0, Math.min(1, level))
  }
  private retire(d: Deck, fade: number) {
    if (d.track) this.mem = left(this.mem, d.track, performance.now() / 1000, d.el.currentTime || 0)
    this.ramp(d, 0, fade)
    const at = d.stopAt = performance.now() + fade * 1000 + 200
    window.setTimeout(() => { if (d.stopAt === at) { d.el.pause(); d.stopAt = 0 } }, fade * 1000 + 220)
  }
  /** The score: the director's track at its level, crossfaded in `fade` seconds. Null fades it out. Never waits on a file. */
  music(track: MusicTrack | null, level: number, fade: number) {
    const c = this.ctx
    if (!c || !this.on) return
    if (track && (this.missing.has(track) || this.own <= 0)) track = null
    const cur = this.live; if (cur) this.heard(cur)
    if (this.noDeck) return
    // (a film left while his palms were on his ears: the score is whole again the moment anybody else asks for it)
    if (cur?.low && this.ctx && !this.filming) cur.low.frequency.setTargetAtTime(20000, this.ctx.currentTime, 0.08)
    if (cur && cur.track === track) {
      if (level <= 0.001) { if (!cur.el.paused && cur.stopAt === 0) { this.ramp(cur, 0, fade); const at = cur.stopAt = performance.now() + fade * 1000 + 200; window.setTimeout(() => { if (cur.stopAt === at) { cur.el.pause(); cur.stopAt = 0 } }, fade * 1000 + 220) } return }
      cur.stopAt = 0
      if (cur.el.paused) void cur.el.play().catch(() => { /* refused: tried again on the next call */ })
      this.ramp(cur, level, fade); return
    }
    if (cur) { this.live = null; this.retire(cur, fade) }
    if (!track || level <= 0.001) return
    const d = this.deck()
    if (!d) return
    d.stopAt = 0
    if (d.low && this.ctx) { d.low.frequency.cancelScheduledValues(this.ctx.currentTime); d.low.frequency.setValueAtTime(20000, this.ctx.currentTime) }
    if (d.track !== track) { d.track = track; d.el.preload = 'auto'; d.el.src = `/life/music/${track}.${this.musicExt()}` }
    const pos = resumeAt(this.mem, track, performance.now() / 1000)
    const start = () => { try { if (pos > 0 && Math.abs(d.el.currentTime - pos) > 0.5) d.el.currentTime = pos } catch { /* not seekable yet */ } }
    if (d.el.readyState >= 1) start(); else d.el.addEventListener('loadedmetadata', start, {once: true})
    if (!d.gain) d.el.volume = 0
    void d.el.play().catch(() => { /* refused until a gesture: the next call tries again */ })
    this.live = d
    this.ramp(d, level, fade)
  }
  /** The music a film is cut to: `track` from its second `from`, started with the film. Answers the film's second by the
   *  music's own clock (null: not sounding, the film keeps its own time). Called every frame; it fades like any other
   *  track once the director has the score back. */
  private askedAt = 0
  private filming = false
  private score(track: MusicTrack, level: number) { this.filming = true; this.music(track, level, 0.15); this.filming = false }
  filmMusic(track: MusicTrack, from: number, level: number, t: number, /** 0 is heard through two palms, 1 is all of it */ open = 1): number | null {
    if (!this.ctx || !this.on || level <= 0.001 || this.own <= 0 || this.missing.has(track)) return null
    if (this.live) this.heard(this.live)
    const fresh = this.live?.track !== track
    if (fresh) { this.mem = left(this.mem, track, performance.now() / 1000, from + t); this.score(track, level) }
    const d = this.live
    if (!d || d.track !== track) return null
    if (d.stopAt) this.score(track, level)
    else if (Math.abs((d.want ?? level) - level) > 0.02) this.ramp(d, level, 0.2)
    d.want = level
    if (d.low && this.ctx) d.low.frequency.setTargetAtTime(open >= 1 ? 20000 : 320 * Math.pow(20, open), this.ctx.currentTime, 0.08)
    // (refused, or stopped by the system: asked for again twice a second, and by any tap)
    if (d.el.paused && performance.now() - this.askedAt > 500) { this.askedAt = performance.now(); void d.el.play().catch(() => { /* asked again */ }) }
    if (d.el.paused || d.el.readyState < 3) return null
    // (it began late: the cut it belongs to is where the film is now)
    if (Math.abs(d.el.currentTime - from - t) > 1.2) { try { d.el.currentTime = from + t } catch { /* not seekable yet */ } return null }
    return d.el.currentTime - from
  }
  /** the score and the air step back under a reel or a cinema cut with its own sound, and come back after (cinema layer);
   *  a voice ducks them by itself through the voice pipeline. The music's own volume is the director's (music.ts). */
  duck(on: boolean) { if (this.cinemaOn !== on) { this.cinemaOn = on; this.applyMix() } }

  close() {
    voiceStopAll(); setVoiceOut(null)
    try { window.removeEventListener('pointerdown', this.nudge); window.removeEventListener('touchend', this.nudge); window.removeEventListener('keydown', this.nudge); document.removeEventListener('visibilitychange', this.nudge) } catch { /* no window */ }
    this.decks.forEach(d => { try { d.el.pause(); d.el.removeAttribute('src'); d.el.load() } catch { /* gone */ } }); this.decks = []; this.live = null; this.master = null; this.buses = {}; this.unlocked = false; try { void this.ctx?.close() } catch { /* already gone */ } this.ctx = null; this.bedGain = null; this.amb = null; this.cityBed = null; this.loops.clear(); this.loopWant.clear(); this.bufs.clear()
  }
}
