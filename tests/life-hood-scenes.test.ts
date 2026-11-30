import {describe, expect, it} from 'vitest'
import {ECHOES, SCENES, echoAt, echoFlag, sceneAt, sceneById, sceneFlag, sceneKeys, sceneView} from '@/lib/life/hood/scenes'
import {hoodWord} from '@/lib/life/hood/words'

describe('LIFE · scenes (lib/life/hood/scenes.ts) — the screenplay\'s chapters as moments he walks into', () => {
  it('each is one of the screenplay\'s chapters, at its age, in a place the street has, with three things to do', () => {
    expect(new Set(SCENES.map(s => s.id)).size).toBe(SCENES.length); expect(new Set(SCENES.map(s => s.f)).size).toBe(SCENES.length)
    for (const s of SCENES) { expect(s.f).toMatch(/^[FOSN]\d\d$/); expect(s.from).toBeGreaterThanOrEqual(6); expect(s.to).toBeLessThanOrEqual(48); expect(s.to).toBeGreaterThanOrEqual(s.from)
      expect(s.picks.length).toBe(3); expect(new Set(s.picks.map(q => q.id)).size).toBe(3)
      // leaving a scene alone is never punished: no gesture takes anything away
      for (const q of s.picks) { expect(q.fx.bond?.[1] ?? 0).toBeGreaterThanOrEqual(0); expect(q.fx.rep ?? 0).toBeGreaterThanOrEqual(0); expect(q.fx.money ?? 0).toBeGreaterThanOrEqual(0) } }
  })
  it('is there only at its age, in its place, until he has looked, and never over an open chapter', () => {
    const drawer = sceneById('the-drawer')!
    expect(sceneAt({age: 7, at: ['living'], flags: {}, busy: false})?.id).toBe('the-drawer')
    expect(sceneAt({age: 7, at: ['living'], flags: {}, busy: true})).toBeNull()
    expect(sceneAt({age: 7, at: ['hall'], flags: {}, busy: false})).toBeNull()
    expect(sceneAt({age: drawer.to + 1, at: ['living'], flags: {}, busy: false})).toBeNull()
    expect(sceneAt({age: 7, at: ['living'], flags: {[sceneFlag('the-drawer')]: 'ask'}, busy: false})).toBeNull()
    // what fell is there only while the street is walking to the ground
    expect(sceneAt({age: 7, at: ['corner'], flags: {}, busy: false})).toBeNull(); expect(sceneAt({age: 7, at: ['corner'], flags: {}, busy: false, matchday: true})?.id).toBe('what-fell')
    // two at the barrier at different ages never meet
    for (let age = 6; age <= 48; age++) for (const at of ['room', 'living', 'hall', 'court', 'barrier', 'corner', 'kiosk', 'wall'] as const) expect(SCENES.filter(s => age >= s.from && age <= s.to && s.at === at).length).toBeLessThanOrEqual(1)
  })
  it('every scene has its words: what the glass says, the picture, the line, each gesture and what came of it; no real name, no score', () => {
    for (const s of SCENES) { const v = sceneView(s); expect(v.picks.length).toBe(3)
      for (const k of sceneKeys(s)) { const t = hoodWord(k); expect(t, k).not.toBe(k); expect(t, k).not.toMatch(/\d\s*[-–]\s*\d/); expect(t.length, k).toBeLessThan(150) } }
  })
  it('an echo comes back once, later, in its place, only for the gesture that earned it', () => {
    for (const e of ECHOES) { const src = SCENES.find(s => sceneFlag(s.id) === e.flag)
      if (src) { expect(src.picks.some(q => q.id === e.is), e.id).toBe(true); expect(e.from, e.id).toBeGreaterThan(src.to) }
      for (const k of [`hood.echo.${e.id}`, `hood.echo.${e.id}.sub`]) expect(hoodWord(k), k).not.toBe(k) }
    const f = {[sceneFlag('the-mirror')]: 'tie-hers'}
    expect(echoAt({age: 12, at: ['barrier'], flags: f, busy: false})?.id).toBe('her-knot')
    expect(echoAt({age: 9, at: ['barrier'], flags: f, busy: false})).toBeNull(); expect(echoAt({age: 12, at: ['court'], flags: f, busy: false})).toBeNull()
    expect(echoAt({age: 12, at: ['barrier'], flags: f, busy: true})).toBeNull(); expect(echoAt({age: 12, at: ['barrier'], flags: {...f, [echoFlag('her-knot')]: true}, busy: false})).toBeNull()
    expect(echoAt({age: 12, at: ['barrier'], flags: {[sceneFlag('the-mirror')]: 'go'}, busy: false})).toBeNull()
    expect(echoAt({age: 20, at: ['barrier'], flags: {longway: 'walk'}, busy: false})?.id).toBe('kept-the-end'); expect(echoAt({age: 20, at: ['barrier'], flags: {longway: 'stay'}, busy: false})).toBeNull()
  })
})
