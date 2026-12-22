import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error a plain script, shared with the command line
import { audit, faults, ROOT, LIST } from '../scripts/life/studio/check-models.mjs'

const list: string[] = JSON.parse(fs.readFileSync(LIST, 'utf8'))

describe('LIFE: the minimum 3D standard', () => {
  it('no new model is under it, and one that was replaced leaves the waiting list', () => {
    expect(Object.keys(audit()).sort()).toEqual(list)
  })
  it('every waiting model still exists', () => {
    for (const f of list) expect(fs.existsSync(path.join(ROOT, f)), f).toBe(true)
  })
  it('names what is wrong', () => {
    const bad = { tri: 517, relief: false, tex: 0, kb: 10 }
    expect(faults('vehicles/a.glb', bad)).toHaveLength(3)
    expect(faults('vehicles/a.glb', { tri: 9000, relief: true, tex: 1024, kb: 900 })).toEqual([])
    expect(faults('scans/tlv/x.glb', bad)).toEqual([])
  })
})
