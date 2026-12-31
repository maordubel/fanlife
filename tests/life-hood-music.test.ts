import {existsSync, readFileSync} from 'node:fs'
import {appleEngine} from '@/components/clubs/life/sound'
import {MUSIC_STEPS} from '@/lib/life/hood/save'
import {describe, expect, it} from 'vitest'
import {direct, left, moodOf, musicMoment, musicPlace, pick, resumeAt, MUSIC_BUS, musicGain, MUSIC_TRACKS, RESUME_S, type MusicIn} from '@/lib/life/hood/music'
import {SFX, sfx, setSfxSink} from '@/lib/life/hood/sfx'

const base: MusicIn = {place: 'street', town: 'tlv', clock: 11 * 60, dayIx: 2, matchday: false, mood: null, talking: false, film: false, crowd: 0, covered: false, volume: 1, quiet: false}
const go = (o: Partial<MusicIn>) => direct({...base, ...o})

describe('LIFE music director', () => {
  it('free roaming by day plays the day tracks, alternating by story day', () => {
    expect(['daysounds', 'daybyday']).toContain(go({}).track)
    expect(go({dayIx: 2}).track).not.toBe(go({dayIx: 3}).track)
  })
  it('greek vibe only in a Greek town', () => {
    const days = [0, 1, 2, 3, 4, 5]
    for (const t of ['tlv', 'gla', 'ham', 'cas'] as const) for (const d of days) expect(go({town: t, dayIx: d}).track).not.toBe('greek-vibe')
    expect(days.map(d => go({town: 'ath', dayIx: d}).track)).toContain('greek-vibe')
  })
  it('places have their own score', () => {
    expect(go({place: 'home'}).track).toBe('daybyday')
    // Rafi's Greek music, on every club and in every mood but a chase (GOLD 02)
    expect(go({place: 'kiosk'}).track).toBe('greek-vibe'); expect(go({place: 'kiosk', town: 'glasgow'} as never).track).toBe('greek-vibe'); expect(go({place: 'kiosk', talking: true}).track).toBe('greek-vibe')
    expect(go({place: 'stand'}).track).toBe('street-match-point')
    expect(go({place: 'away', town: 'ath'}).track).toBe('way-to-syntagma')
  })
  it('urgent missions are rhythmic street tracks, slow ones are reflective', () => {
    expect(go({mood: 'urgent'}).track).toBe('cobblestone-pursuit')
    expect(go({mood: 'urgent', matchday: true}).track).toBe('street-match-point')
    expect(go({mood: 'urgent', place: 'home'}).track).toBe('hustle')
    expect(go({mood: 'slow', place: 'home'}).track).toBe('daybyday')
    expect(go({mood: 'slow', place: 'kiosk'}).track).toBe('greek-vibe')
    expect(moodOf({challenge: 'timed'})).toBe('urgent')
    expect(moodOf({challenge: 'sneak'})).toBe('urgent')
    // the empty seat: the first match the steps beat Dad, he listens at home (rule life-dad-lives): a slow chapter
    expect(moodOf({id: 'the-empty-seat'})).toBe('slow')
    expect(moodOf({id: 'away-day-bus'})).toBe('rhythmic')
    expect(moodOf({id: 'x', music: 'talk'})).toBe('talk')
  })
  it('steps back under talk, is gone under a film, stays under the crowd', () => {
    const free = go({}).level
    expect(go({talking: true}).track).toBe('vocal-background')
    expect(go({talking: true}).level).toBeLessThan(free * 0.6)
    expect(go({talking: true, mood: 'urgent'}).track).toBe('cobblestone-pursuit')
    expect(go({film: true}).level).toBe(0)
    expect(go({place: 'stand', crowd: 1}).level).toBeLessThan(free * 0.2)
    expect(go({covered: true}).level).toBeLessThan(free)
  })
  it('is background: never above the bus, off at volume 0, softer when quiet', () => {
    for (const p of ['home', 'street', 'kiosk', 'school', 'hall', 'stand', 'away'] as const) for (const mood of [null, 'slow', 'rhythmic', 'urgent', 'talk'] as const) expect(go({place: p, mood}).level).toBeLessThanOrEqual(MUSIC_BUS)
    expect(go({volume: 0}).track).toBeNull()
    expect(go({quiet: true}).level).toBeLessThan(free())
    function free() { return go({}).level }
  })
  it('crossfades 2-4 s on a place or mission change', () => {
    expect(go({}).fade).toBeGreaterThanOrEqual(2); expect(go({}).fade).toBeLessThanOrEqual(4)
    expect(go({mood: 'urgent'}).fade).toBeGreaterThanOrEqual(2)
  })
  it('re-entering within 30 s resumes, later restarts', () => {
    const m = left({}, 'daysounds', 100, 42)
    expect(resumeAt(m, 'daysounds', 100 + RESUME_S - 1)).toBe(42)
    expect(resumeAt(m, 'daysounds', 100 + RESUME_S + 1)).toBe(0)
    expect(resumeAt(m, 'hustle', 101)).toBe(0)
  })
  it('the second album carries the story: map, drama, payoff, chase and road (owner, 18.12.2026)', () => {
    expect(go({moment: 'map', covered: true}).track).toBe('maps-of-copper-and-clay')
    expect(go({moment: 'drama', talking: true}).track).toBe('against-the-concrete-wall')
    expect(go({moment: 'drama', talking: true, mood: 'urgent'}).track).toBe('cobblestone-pursuit')
    expect(go({moment: 'payoff', covered: true}).track).toBe('steps-to-the-terrace')
    expect(go({mood: 'urgent', dayIx: 3}).track).toBe('cobblestones-and-saltwater')
    expect(go({place: 'away', town: 'tlv'}).track).toBe('cobblestones-and-saltwater')
    expect(go({matchday: true, clock: 13 * 60}).track).toBe('steps-to-the-terrace')
    expect(go({place: 'hall', dayIx: 3}).track).toBe('against-the-concrete-wall')
    // the map's own music is not pushed under its panel
    expect(go({moment: 'map', covered: true}).level).toBeGreaterThan(go({covered: true}).level)
    expect(musicMoment('map', false, false)).toBe('map'); expect(musicMoment('notebook', false, false)).toBe('map')
    expect(musicMoment('dialogue', true, false)).toBe('drama'); expect(musicMoment('dialogue', false, false)).toBeNull()
    expect(musicMoment('missed', false, false)).toBe('drama'); expect(musicMoment('jobdone', false, false)).toBe('payoff')
    expect(musicMoment('playing', false, true)).toBe('payoff'); expect(musicMoment('playing', false, false)).toBeNull()
  })
  it('every track of the album is played somewhere', () => {
    const heard = new Set<string>()
    for (const p of ['home', 'street', 'kiosk', 'school', 'hall', 'stand', 'away'] as const) for (const mood of [null, 'slow', 'rhythmic', 'urgent', 'talk'] as const) for (const moment of [null, 'map', 'drama', 'payoff'] as const) for (const town of ['tlv', 'ath'] as const) for (const d of [2, 3]) for (const c of [3 * 60, 12 * 60, 19 * 60]) for (const talking of [false, true]) for (const matchday of [false, true]) heard.add(pick({...base, place: p, mood, moment, town, dayIx: d, clock: c, talking, matchday}) as string)
    expect([...heard].sort()).toEqual([...MUSIC_TRACKS].sort())
  })
  it('every chosen track is one of the album', () => {
    for (const p of ['home', 'street', 'kiosk', 'school', 'hall', 'stand', 'away'] as const) for (const mood of [null, 'slow', 'rhythmic', 'urgent', 'talk'] as const) for (const c of [3 * 60, 12 * 60, 19 * 60, 23 * 60]) expect(MUSIC_TRACKS).toContain(pick({...base, place: p, mood, clock: c, matchday: c === 19 * 60}))
  })
  it('places as the score hears them', () => {
    expect(musicPlace({inHome: false, inSchool: false, inStand: true, nearKiosk: true})).toBe('stand')
    expect(musicPlace({inHome: false, inSchool: false, inStand: false, nearKiosk: true})).toBe('kiosk')
    expect(musicPlace({inHome: false, inSchool: false, inStand: false, nearKiosk: false})).toBe('street')
  })
})

describe('LIFE sfx', () => {
  it('routes names to the host and is silent without one', () => {
    const got: string[] = []
    sfx('coins')
    setSfxSink(n => got.push(n))
    sfx('coins'); sfx('sticker'); sfx('album-page'); sfx('whistle'); sfx('static'); sfx('crowd-swell')
    setSfxSink(null); sfx('door')
    expect(got).toEqual([SFX.coins, SFX.sticker, SFX['album-page'], SFX.whistle, SFX.static, SFX['crowd-swell']])
  })

  it('the score stays under the street (owner, 23.12.2026: the soundtrack is too strong)', () => {
    // a track is filed at about -20 LUFS, the street's day air sits at about -30: at the setting's own 0.8 the score is well below it
    const lufs = -20 + 20 * Math.log10(MUSIC_BUS * musicGain(MUSIC_STEPS.full))
    expect(lufs).toBeLessThan(-36); expect(lufs).toBeGreaterThan(-44)
  })
  it('low is plainly lower than full, none is none, and the step is heard as it is pressed (owner, 31.12.2026)', () => {
    expect(20 * Math.log10(musicGain(MUSIC_STEPS.low) / musicGain(MUSIC_STEPS.full))).toBeLessThan(-8); expect(musicGain(MUSIC_STEPS.off)).toBe(0); expect(musicGain(MUSIC_STEPS.full)).toBeCloseTo(1)
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toContain('soundRef.current?.musicVolume(settings.music) }, [settings.music])')
  })
  it('an iPhone is never given the file it plays past the volume', () => {
    expect(appleEngine({userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)', vendor: 'Apple Computer, Inc.'})).toBe(true); expect(appleEngine({userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5, vendor: ''})).toBe(true)
    expect(appleEngine({userAgent: 'Mozilla/5.0 (Linux; Android 16) Chrome/140', vendor: 'Google Inc.'})).toBe(false)
    for (const t of MUSIC_TRACKS) expect(existsSync(`public/life/music/${t}.m4a`), t).toBe(true)
  })
})
