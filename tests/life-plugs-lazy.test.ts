/**
 * LIFE · the acts written as one file each are built when they are asked for, never at the street's opening (a phone pays
 * for a street in memory: docs/rules/life-phone-is-the-judge.md). Until then each holds an empty place in the scene.
 */
import {describe, expect, it} from 'vitest'
import {createPlugs, isPlug, type PictureKit} from '@/lib/life/rush-render/acts/plugs'
import type {PlugKind} from '@/lib/life/hood/acts3d/types'

describe('the pictures of the plugged acts', () => {
  it('cost the opening nothing: no picture is made, and every place is empty', () => {
    // a kit nobody may touch: building a picture here would throw
    const kit = new Proxy({}, {get: (_, k) => { throw new Error(`built at the opening: asked for ${String(k)}`) }}) as PictureKit
    const plugs = createPlugs(kit), kinds = Object.keys(plugs.groups) as PlugKind[]
    expect(kinds.length).toBeGreaterThanOrEqual(7)
    for (const k of kinds) { expect(isPlug(k)).toBe(true); expect(plugs.made(k), k).toBe(false); expect(plugs.groups[k].children, k).toHaveLength(0) }
    // and the first asking does build it
    expect(() => plugs.need(kinds[0]!)).toThrow(/built at the opening/)
  })
})
