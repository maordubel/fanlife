import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {leafShader} from '@/lib/life/rush-render/look/cityKit'

/** a bracket missing in a line laid into three's own shader leaves every tree of the city undrawn, and nothing else says so
 *  before a browser does (the city bench, 24.12.2026) */
describe('LIFE · the leaves\' shader', () => {
  for (const rail of [false, true]) it(rail ? 'closes every bracket on a railing' : 'closes every bracket on a leaf', () => {
    const m = new THREE.MeshStandardMaterial(), s = {uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader}
    leafShader(m, rail); m.onBeforeCompile(s as never, null as never)
    expect(s.fragmentShader).toContain('discard')
    for (const src of [s.vertexShader, s.fragmentShader]) for (const line of src.split('\n')) {
      if (!/;\s*$/.test(line)) continue
      let n = 0; for (const c of line) { if (c === '(') n++; if (c === ')') n--; expect(n, line).toBeGreaterThanOrEqual(0) }
      expect(n, line).toBe(0)
    }
  })
})
