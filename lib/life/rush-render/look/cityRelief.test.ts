import {expect, it} from 'vitest'
import {localHeights, slopes} from './cityRelief'
import {seaMaterial} from './district'
import * as THREE from 'three'

for(const club of ['hapoel-tel-aviv','panathinaikos']){
  it(club+' has a complete horizon and finite estimates',()=>{
    expect(slopes[club]).toHaveLength(360)
    expect(slopes[club]!.every(Number.isFinite)).toBe(true)
    const heights=Object.values(localHeights[club]!)
    expect(heights.length).toBeGreaterThan(0)
    expect(heights.every(h=>Number.isFinite(h)&&h>0)).toBe(true)
  })
}
it('binds the shoreline and time to the installed standard shader',()=>{
  const sea=seaMaterial('tlv')
  const shader={...THREE.ShaderLib.standard,uniforms:{}} as Parameters<typeof sea.onBeforeCompile>[0]
  sea.onBeforeCompile(shader,{} as THREE.WebGLRenderer)
  expect(shader.vertexShader).toContain('attribute float shore')
  expect(shader.fragmentShader).toContain('vec2 sl = seaSlope')
  expect(shader.uniforms.uTime).toBe(sea.userData.time)
  sea.dispose()
})
