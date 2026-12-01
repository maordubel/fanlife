/**
 * LIFE · captured motion: every body in the street walks and runs on captured human motion (CMU), averaged over many
 * strides. The room engine's flat run that this file also held was removed with that engine on 1.12.2026.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {gaitPose, GAIT_SOURCE, sample} from '@/lib/life/motion/gait'

const read = (p: string) => readFileSync(p, 'utf8')

describe('captured motion', () => {
  const m = JSON.parse(read('public/life/town/mocap.json')) as {source: string; samples: number; clips: Record<string, Record<string, number[]> & {strides: number}>}
  it('is the CMU database, credited, averaged over many strides of real walks and runs', () => {
    expect(m.source).toMatch(/CMU/)
    expect(read('public/life/town/REALISM-ASSETS.md')).toContain('mocap.json')
    expect(GAIT_SOURCE.walk.strides).toBeGreaterThanOrEqual(10)
    expect(GAIT_SOURCE.run.strides).toBeGreaterThanOrEqual(4)
    for (const c of Object.values(m.clips)) for (const k of ['thigh_l', 'thigh_r', 'knee_l', 'knee_r', 'arm_l', 'arm_r', 'elbow_l', 'elbow_r', 'pelvisYaw', 'torsoYaw', 'torsoLean', 'bob']) expect(c[k], k).toHaveLength(m.samples)
  })
  it('loops without a hitch, and says what a walk and a run are: a run swings further, bends the knee more, leans in and pumps the arms', () => {
    for (const clip of ['walk', 'run'] as const) for (const k of ['thigh_l', 'knee_l', 'arm_r'] as const) expect(Math.abs(sample(clip, k, 0) - sample(clip, k, 0.999)), `${clip} ${k}`).toBeLessThan(0.12)
    const range = (clip: 'walk' | 'run', k: 'thigh_l' | 'knee_l') => { const v = Array.from({length: 48}, (_, i) => sample(clip, k, i / 48)); return [Math.min(...v), Math.max(...v)] as const }
    expect(range('run', 'knee_l')[1]).toBeGreaterThan(range('walk', 'knee_l')[1] + 0.3)
    expect(range('walk', 'thigh_l')[1] - range('walk', 'thigh_l')[0]).toBeGreaterThan(0.5)
    expect(gaitPose(0.3, 1).lean).toBeGreaterThan(gaitPose(0.3, 0).lean + 0.1)
    expect(Math.abs(gaitPose(0.3, 1).elbowL)).toBeGreaterThan(Math.abs(gaitPose(0.3, 0).elbowL) + 0.6)
    // the two legs are half a stride apart
    expect(Math.abs(sample('walk', 'thigh_l', 0.1) - sample('walk', 'thigh_r', 0.6))).toBeLessThan(0.12)
  })
  it('drives the figures of the street, with the drawn cycle kept as the fallback', () => {
    expect(read('lib/life/rush-render/figure.ts')).toContain('gaitPose(ph / (Math.PI * 2), run)')
  })
})
