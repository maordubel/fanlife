import {afterEach, describe, expect, it, vi} from 'vitest'
import {readFileSync, readdirSync} from 'node:fs'
import {join} from 'node:path'
import {direct, pick, GREEK_TRACKS, MUSIC_TRACKS, MUSIC_UNUSED, MUSIC_BUS, type MusicIn, type MusicPlace, type MusicMood, type MusicMoment} from '@/lib/life/hood/music'
import {CEILING, DUCK, held, KNEE, lastStop, lastStopCurve, loudest, mix, TOP, VOICE_LEVEL, rampFor, RAMP, VOICE_IDLE, VOICE_REPEAT_MS, VOICE_WAIT_MS, voiceAsk, voiceDone, voiceSpeaking} from '@/lib/life/hood/soundMix'
import {audible, FLOORS, floorOf, greenAt, recordedOf, recordingsWanted, roomKind, ROOM_TONE, soundScene, type RoomKind} from '@/lib/life/hood/soundScene'
import {LIFE_TOWNS} from '@/lib/life/flowArtSpec'

const base: MusicIn = {place: 'street', town: 'tlv', clock: 11 * 60, dayIx: 2, matchday: false, mood: null, talking: false, film: false, crowd: 0, covered: false, volume: 1, quiet: false}
const PLACES: MusicPlace[] = ['home', 'street', 'kiosk', 'school', 'hall', 'stand', 'away']
const MOODS: (MusicMood | null)[] = [null, 'slow', 'rhythmic', 'urgent', 'talk']
const MOMENTS: (MusicMoment | null)[] = [null, 'map', 'drama', 'payoff']
/** every situation the director can be asked about, in one town */
function* every(town: MusicIn['town']) {
  for (const place of PLACES) for (const mood of MOODS) for (const moment of MOMENTS) for (const dayIx of [2, 3]) for (const clock of [3 * 60, 9 * 60, 13 * 60, 19 * 60, 23 * 60]) for (const talking of [false, true]) for (const matchday of [false, true])
    yield {...base, town, place, mood, moment, dayIx, clock, talking, matchday}
}
const SFX = join(process.cwd(), 'public/life/sfx'), MUSIC = join(process.cwd(), 'public/life/music')

describe('LIFE score: the right track per town and place', () => {
  it('the Greek tracks are heard only in a Greek town, or at Rafi\'s kiosk (his radio, GOLD 02, on every club)', () => {
    for (const town of LIFE_TOWNS) {
      if (town === 'ath') continue
      for (const i of every(town)) { const t = pick(i); if ((GREEK_TRACKS as readonly string[]).includes(t)) { expect(i.place).toBe('kiosk'); expect(t).toBe('greek-vibe') } }
    }
    // the road to Syntagma is Athens' alone, never Tel Aviv's, never at the kiosk
    for (const i of every('tlv')) expect(pick(i)).not.toBe('way-to-syntagma')
    const ath = new Set([...every('ath')].map(pick))
    expect(ath.has('greek-vibe')).toBe(true); expect(ath.has('way-to-syntagma')).toBe(true)
  })
  it('the away road: Syntagma from Athens, the coast road from Tel Aviv', () => {
    expect(pick({...base, town: 'ath', place: 'away'})).toBe('way-to-syntagma')
    expect(pick({...base, town: 'ath', place: 'away', mood: 'rhythmic'})).toBe('way-to-syntagma')
    expect(pick({...base, town: 'tlv', place: 'away'})).toBe('cobblestones-and-saltwater')
    expect(pick({...base, town: 'tlv', place: 'away', mood: 'rhythmic'})).toBe('cobblestones-and-saltwater')
  })
  it('match day: the walk up before the gates, the match beat in the evening and in the stand; a chase keeps its beat', () => {
    expect(pick({...base, matchday: true, clock: 13 * 60})).toBe('steps-to-the-terrace')
    expect(pick({...base, matchday: true, clock: 18 * 60})).toBe('street-match-point')
    expect(pick({...base, place: 'stand'})).toBe('street-match-point')
    expect(pick({...base, mood: 'urgent'})).toBe('cobblestone-pursuit')
    expect(pick({...base, mood: 'urgent', dayIx: 3})).toBe('cobblestones-and-saltwater')
    expect(pick({...base, place: 'home'})).toBe('daybyday')
  })
  it('never fights the match crowd: in the stand with the crowd up the score is a whisper', () => {
    const free = direct(base).level
    for (const crowd of [0.6, 0.8, 1]) expect(direct({...base, place: 'stand', crowd}).level).toBeLessThanOrEqual(free * Math.max(0.15, 1 - crowd * 1.4) + 1e-9)
    expect(direct({...base, place: 'stand', crowd: 1}).level).toBeLessThan(MUSIC_BUS * 0.2)
  })
  it('every file in the manifest is played somewhere or listed unused with a reason', () => {
    const man = JSON.parse(readFileSync(join(MUSIC, 'manifest.json'), 'utf8')) as {tracks: {id: string}[]}
    const heard = new Set<string>(); for (const town of ['tlv', 'ath'] as const) for (const i of every(town)) heard.add(pick(i))
    for (const t of man.tracks) expect(heard.has(t.id) || t.id in MUSIC_UNUSED, t.id).toBe(true)
    for (const t of MUSIC_TRACKS) expect(man.tracks.map(x => x.id)).toContain(t)
    for (const [id, why] of Object.entries(MUSIC_UNUSED)) { expect(heard.has(id), id).toBe(false); expect(why.length).toBeGreaterThan(8) }
    // both formats on disk for every track, and nothing on disk the manifest does not know
    const files = readdirSync(MUSIC).filter(f => f !== 'manifest.json')
    for (const t of man.tracks) for (const ext of ['webm', 'm4a']) expect(files, `${t.id}.${ext}`).toContain(`${t.id}.${ext}`)
    for (const f of files) expect(man.tracks.map(x => x.id), f).toContain(f.replace(/\.(webm|m4a)$/, ''))
  })
})

describe('LIFE mix: buses and ducking', () => {
  it('a voice ducks the music and the air, a cinema cut further, the cues and the voice never duck', () => {
    const free = mix({on: true, voice: false, cinema: false}), v = mix({on: true, voice: true, cinema: false}), c = mix({on: true, voice: false, cinema: true}), both = mix({on: true, voice: true, cinema: true})
    expect(free.music).toBe(1); expect(free.amb).toBe(1)
    expect(v.music).toBeCloseTo(DUCK.voice.music); expect(v.amb).toBeCloseTo(DUCK.voice.amb)
    expect(c.music).toBeLessThan(v.music); expect(c.amb).toBeLessThan(v.amb)
    expect(both.music).toBeLessThanOrEqual(c.music); expect(both.music).toBeGreaterThan(0)
    for (const m of [free, v, c, both]) { expect(m.sfx).toBe(free.sfx); expect(m.voice).toBe(free.voice) }
    // the voice ducks the score by about 10 dB, the air by about 5
    expect(20 * Math.log10(DUCK.voice.music)).toBeLessThan(-8); expect(20 * Math.log10(DUCK.voice.amb)).toBeGreaterThan(-7)
  })
  it('one master: sound off is a fade to silence, quiet a little softer, every move a ramp', () => {
    expect(mix({on: false, voice: false, cinema: false}).master).toBe(0)
    expect(mix({on: true, voice: false, cinema: false}).master).toBe(1)
    expect(mix({on: true, voice: false, cinema: false, quiet: true}).master).toBeLessThan(1)
    expect(rampFor(1, 0.3)).toBe(RAMP.attack); expect(rampFor(0.3, 1)).toBe(RAMP.release)
    for (const t of Object.values(RAMP)) expect(t).toBeGreaterThan(0.03) // never a jump: no click
  })
})

describe('LIFE sound: all of it can be silenced, and nothing startles (owner, 31.12.2026)', () => {
  const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')
  it('the mute reaches what already sounds: the settings switch the whole sound off at once, voices too', () => {
    const host = src('components/clubs/life/hood/HoodHost.tsx')
    expect(host).toMatch(/useEffect\(\(\) => \{ soundRef\.current\?\.set\(settings\.sound\); if \(!settings\.sound\) hushVoices\(\) \}, \[settings\.sound\]\)/)
    expect(src('components/clubs/life/hood/Screens.tsx')).toContain('data-life="hood-set-mute"')
    expect(src('components/clubs/life/soundPrime.ts')).toMatch(/readSettings\(browserStore\(\)\)\.sound\) return/)
  })
  it('one way out: no sound of the game has an output of its own, and the last thing before the speaker is the stop', () => {
    const walk = (d: string): string[] => readdirSync(join(process.cwd(), d), {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : [])
    const makers = ['components/clubs/life', 'lib/life/hood', 'lib/life/rush-render', 'lib/life/rush'].flatMap(walk).filter(f => /AudioContext\b/.test(src(f)))
    expect(makers).toEqual(['components/clubs/life/sound.ts'])
    const outs = src(makers[0]!).split('\n').filter(l => l.includes('connect(c.destination)'))
    // (the second is iOS's one silent sample)
    expect(outs).toHaveLength(2); expect(outs[0]).toContain('this.master.connect(last).connect(c.destination)'); expect(outs[1]).toContain('createBuffer(1, 1,')
  })
  it('the stop is straight where the game plays and never passes its top, whatever sounds together', () => {
    for (const x of [0, 0.1, -0.3, KNEE]) expect(lastStop(x)).toBe(x)
    for (const x of [0.6, 0.9, 1, 4, 40]) { expect(lastStop(x)).toBeLessThanOrEqual(TOP); expect(lastStop(-x)).toBeCloseTo(-lastStop(x)) }
    const c = lastStopCurve(); expect(Math.max(...c)).toBeLessThanOrEqual(TOP); for (let i = 1; i < c.length; i++) expect(c[i]!).toBeGreaterThanOrEqual(c[i - 1]!)
  })
  it('a recording is measured at its loudest and held under its ceiling; a quiet one is left as asked', () => {
    const rate = 1000, d = new Float32Array(1000); for (let i = 400; i < 500; i++) d[i] = i % 2 ? 0.8 : -0.8
    expect(loudest(d, rate)).toBeCloseTo(0.8, 1)
    expect(held(0.5, 0.8, CEILING.cue) * 0.8).toBeCloseTo(CEILING.cue); expect(held(0.1, 0.05, CEILING.cue)).toBe(0.1); expect(held(0.4, 0, CEILING.cue)).toBe(0.4)
    // the words are over everything, and the ground's great moments over a door or a phone
    const voice = VOICE_LEVEL * Math.pow(10, -16.4 / 20)
    expect(CEILING.crowd).toBeLessThan(voice * 1.02); expect(CEILING.cue).toBeLessThan(CEILING.crowd); expect(CEILING.bed).toBeLessThan(CEILING.cue)
  })
})

describe('LIFE voice: one at a time', () => {
  it('a higher voice cuts a lower one; a line waits behind the narrator; a bark is dropped', () => {
    let r = voiceAsk(VOICE_IDLE, {id: 'a', kind: 'line'}, 0); expect(r.do).toBe('play')
    r = voiceAsk(r.state, {id: 'n', kind: 'narrator'}, 100); expect(r.do).toBe('play'); expect(r.cut?.id).toBe('a')
    const q = voiceAsk(r.state, {id: 'b', kind: 'line'}, 200); expect(q.do).toBe('queue')
    expect(voiceAsk(q.state, {id: 'x', kind: 'bark'}, 250).do).toBe('drop')
    expect(voiceSpeaking(q.state)).toBe(true)
    const d = voiceDone(q.state, 'n', 1500); expect(d.play?.id).toBe('b')
    const e = voiceDone(d.state, 'b', 3000); expect(e.play).toBeNull(); expect(voiceSpeaking(e.state)).toBe(false)
  })
  it('a waiting line is dropped once it has waited too long; a line is not said twice in a row', () => {
    let r = voiceAsk(VOICE_IDLE, {id: 'n', kind: 'narrator'}, 0)
    r = voiceAsk(r.state, {id: 'b', kind: 'line'}, 10)
    expect(voiceDone(r.state, 'n', 10 + VOICE_WAIT_MS + 1).play).toBeNull()
    const s = voiceDone(voiceAsk(VOICE_IDLE, {id: 'a', kind: 'line'}, 0).state, 'a', 500).state
    expect(voiceAsk(s, {id: 'a', kind: 'line'}, 1000).do).toBe('drop')
    expect(voiceAsk(s, {id: 'a', kind: 'line'}, VOICE_REPEAT_MS + 1).do).toBe('play')
    // an equal voice replaces (the newest line is the one on the glass)
    const two = voiceAsk(voiceAsk(VOICE_IDLE, {id: 'a', kind: 'line'}, 0).state, {id: 'c', kind: 'line'}, 50)
    expect(two.do).toBe('play'); expect(two.cut?.id).toBe('a')
  })
})

describe('LIFE room tone and footsteps per floor', () => {
  const manifest = JSON.parse(readFileSync(join(SFX, 'manifest.json'), 'utf8')) as Record<string, {source?: string}>
  const recorded = recordedOf(manifest)
  it('only what Maor recorded sounds: no step or room tone is heard until he records it', () => {
    // every key in the sfx manifest is his (tests/life-audio.test.ts); the recorded set is exactly those
    expect([...recorded].sort()).toEqual(Object.keys(manifest).sort())
    for (const f of FLOORS) for (const n of [1, 2, 3]) expect(audible(`step-${f}-${n}`, recorded), `step-${f}-${n}`).toBeNull()
    expect(audible(ROOM_TONE.kitchen.name, recorded)).toBeNull(); expect(audible(ROOM_TONE.class.name, recorded)).toBeNull()
    // the park is his own recording, so the park's air plays
    expect(audible(ROOM_TONE.park.name, recorded)).toBe('amb-park')
    expect(audible(null, recorded)).toBeNull()
    // once he records one, it is heard
    expect(audible('step-tile-1', new Set([...recorded, 'step-tile-1']))).toBe('step-tile-1')
    expect(recordedOf({a: {source: 'maor-2026-12-20'}, b: {source: 'oga-cc0'}, c: {}})).toEqual(new Set(['a']))
  })
  it('the recordings still wanted: three steps per floor and the room tones', () => {
    const want = recordingsWanted(recorded)
    expect(want).toContain('step-sand-1'); expect(want).toContain('step-wood-3'); expect(want).toContain('amb-kitchen')
    expect(want).not.toContain('amb-park')
    expect(want.filter(k => k.startsWith('step-'))).toHaveLength(FLOORS.length * 3)
  })
  it('the floor follows the place and the town', () => {
    expect(floorOf('street')).toBe('asphalt'); expect(floorOf('stand')).toBe('concrete'); expect(floorOf('beach')).toBe('sand')
    expect(floorOf('club-hall')).toBe('wood'); expect(floorOf('kitchen', 'tlv')).toBe('tile'); expect(floorOf('living', 'tlv')).toBe('tile')
    expect(floorOf('living', 'gla')).toBe('wood'); expect(floorOf('kitchen', 'gla')).toBe('tile'); expect(floorOf('class', 'ath')).toBe('tile')
    for (const k of Object.keys(ROOM_TONE) as RoomKind[]) expect(FLOORS).toContain(floorOf(k, 'ath'))
  })
  it('the room is read from where he stands: the flat and the school first, then the stand, a venue, the green', () => {
    expect(roomKind({home: 'kitchen', place: 'kiosk'})).toBe('kitchen'); expect(roomKind({home: 'room'})).toBe('bedroom')
    expect(roomKind({school: 'class'})).toBe('class'); expect(roomKind({stand: true, place: 'cafe'})).toBe('stand')
    expect(roomKind({place: 'hall'})).toBe('club-hall'); expect(roomKind({place: 'club-store'})).toBe('shop')
    expect(roomKind({green: 'beach'})).toBe('beach'); expect(roomKind({})).toBe('street')
    const d = {green: [{kind: 'beach', p: [{x: 0, z: 0}, {x: 10, z: 0}, {x: 10, z: 10}, {x: 0, z: 10}]}, {kind: 'park', p: [{x: 20, z: 0}, {x: 30, z: 0}, {x: 30, z: 10}]}]}
    expect(greenAt(d, 5, 5)).toBe('beach'); expect(greenAt(d, 28, 2)).toBe('park'); expect(greenAt(d, 50, 50)).toBeNull(); expect(greenAt(null, 0, 0)).toBeNull()
  })
  it('inside, the room tone plays and the street comes through the walls softer; the crowd in the stand is never dulled', () => {
    const at = (room?: RoomKind) => soundScene({clock: 18 * 60, toGround: 10, matchday: true, speed: 1.2, sprinting: false, covered: false, talking: false, room, town: 'tlv'})
    const out = at(), kit = at('kitchen'), stand = at('stand')
    expect(out.room).toBeNull(); expect(out.floor).toBe('asphalt')
    expect(kit.room?.name).toBe('amb-kitchen'); expect(kit.street.level).toBeLessThan(out.street.level * 0.5); expect(kit.floor).toBe('tile')
    expect(kit.ground!.level).toBeLessThan(out.ground!.level)
    expect(stand.ground!.level).toBe(out.ground!.level); expect(stand.floor).toBe('concrete')
    // a conversation still pulls the room back
    expect(soundScene({clock: 12 * 60, toGround: 300, matchday: false, speed: 0, sprinting: false, covered: false, talking: true, room: 'kitchen'}).room!.level).toBeLessThan(kit.room!.level)
  })
})

describe('LIFE score: the way in is judged once', () => {
  type Ear = {heard(d: unknown): void; noDeck: boolean; deaf: boolean; ctx: unknown}
  const rig = async (loud: () => boolean) => {
    const {LifeSound} = await import('@/components/clubs/life/sound')
    vi.stubGlobal('document', {hidden: false}); vi.stubGlobal('navigator', {userAgent: 'iPhone', vendor: 'Apple Computer, Inc.', maxTouchPoints: 5})
    const s = Object.create(LifeSound.prototype) as Ear & {decks: unknown[]; live: unknown}
    const el = {currentTime: 0, duration: 180, paused: false, src: '', pause() { this.paused = true }, play: async () => {}}
    const d = {el, track: 'street-match-point', stopAt: 0, ear: {fftSize: 32, getByteTimeDomainData: (b: Uint8Array) => b.fill(loud() ? 160 : 128)}}
    Object.assign(s, {ctx: {state: 'running'}, noDeck: false, deaf: true, proven: null, decks: [d], live: d})
    return {s, el, d}
  }
  afterEach(() => { vi.unstubAllGlobals() })
  it('a track that ends in a long quiet does not end the score', async () => {
    let loud = true; const {s, el, d} = await rig(() => loud)
    for (el.currentTime = 0; el.currentTime < 180; el.currentTime += 0.3) { loud = el.currentTime < 168; s.heard(d) }
    expect(s.noDeck).toBe(false); expect(el.paused).toBe(false)
  })
  it('a life opened in the quiet end of a track waits for its first note', async () => {
    const {s, el, d} = await rig(() => false)
    for (el.currentTime = 172; el.currentTime < 180; el.currentTime += 0.3) s.heard(d)
    expect(s.noDeck).toBe(false)
  })
  it('a track that never comes into the graph is stopped: nobody could turn it down', async () => {
    const {s, el, d} = await rig(() => false)
    for (el.currentTime = 0; el.currentTime < 6 && !s.noDeck; el.currentTime += 0.3) s.heard(d)
    expect(s.noDeck).toBe(true); expect(el.paused).toBe(true)
  })
})

describe('LIFE silence: everything, at the caf\u00e9\u2019s table too', () => {
  it('a game opened inside LIFE reads LIFE\u2019s mute before every sound, and has no volume of its own', () => {
    for (const f of ['components/clubs/rumble/shared.tsx', 'components/highlights/useMatchAudio.ts']) {
      const code = readFileSync(join(process.cwd(), f), 'utf8'), makes = code.split('\n').filter(l => l.includes('new Audio('))
      expect(makes.length).toBeGreaterThan(0); for (const l of makes) expect(l).toContain('hand(a)')
      expect(code).toContain('seatHushed()'); expect(code).not.toMatch(/\.volume\s*=/)
    }
    expect(readFileSync(join(process.cwd(), 'components/clubs/life/hood/HoodHost.tsx'), 'utf8')).toContain("dataset.lifeSound = settings.sound ? 'on' : 'off'")
  })
})
