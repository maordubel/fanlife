import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {motionFor} from '@/lib/life/rush-render/human/motion'
import {CAST_WEAR} from '@/lib/life/rush-render/human/castWear'

const glb = (f: string) => { const b = readFileSync(`public/life/assets/${f}`); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as {animations?: {name: string; channels: {target: {node: number}}[]}[]; nodes: {name?: string}[]} }
const ual = glb('clips/ual.glb'), rig = glb('cast/father.glb'), meta = JSON.parse(readFileSync('public/life/assets/clips/ual.json', 'utf8'))

describe('LIFE human motion: the Universal Animation Library on LIFE\'s skeleton', () => {
  it('carries the walks, the jog and the everyday actions the people ask for', () => {
    const have = ual.animations!.map(a => a.name)
    for (const n of ['ual_walk', 'ual_walk_formal', 'ual_jog', 'ual_idle_talk', 'ual_sit_talk', 'ual_sit_idle', 'ual_pickup', 'ual_interact']) expect(have, n).toContain(n)
  })
  it('animates only bones LIFE\'s rig has, so every clip binds to every body', () => {
    const bones = new Set(rig.nodes.map(n => n.name))
    for (const a of ual.animations!) for (const c of a.channels) expect(bones.has(ual.nodes[c.target.node]!.name!), `${a.name} → ${ual.nodes[c.target.node]!.name}`).toBe(true)
  })
  it('records where it came from: the pack page, CC0, the hash of the file retargeted', () => {
    expect(meta.source).toBe('https://quaternius.itch.io/universal-animation-library')
    expect(meta.licence).toBe('CC0-1.0')
    expect(meta.sha256).toMatch(/^[0-9a-f]{64}$/)
    expect(meta.bytes).toBeLessThan(500_000)
  })
  it('no two temperaments carry themselves alike, and the cast walks more than one walk', () => {
    const gaits = new Set(Object.values(CAST_WEAR).map(w => motionFor({mien: w.mien, body: w.body}).walk))
    expect(gaits.size).toBeGreaterThanOrEqual(3)
    const carriage = new Set(Object.values(CAST_WEAR).map(w => { const m = motionFor({mien: w.mien, body: w.body}); return [m.lean, m.chest, m.chin, m.swagger, m.stride].map(v => v.toFixed(2)).join() }))
    expect(carriage.size).toBeGreaterThanOrEqual(12)
  })
  it('the old shorten their stride and stoop; the young run a captured run, on the ground (the jog of the library floated)', () => {
    expect(motionFor({body: 'grandfather'}).stride).toBeLessThan(1)
    expect(motionFor({body: 'grandfather'}).lean).toBeGreaterThan(0)
    expect(motionFor({body: 'teen'}).run).toBe('cmu_run')
    expect(readFileSync('lib/life/rush-render/human/motion.ts', 'utf8')).not.toMatch(/run: 'ual_jog'/)
  })
})
