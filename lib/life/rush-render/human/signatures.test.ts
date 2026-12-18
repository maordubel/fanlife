import {expect, it} from 'vitest'
import * as THREE from 'three'
import {CAST_WEAR} from './castWear'
import {UNITS} from './face'
import {dressTop, signatureName, signatures} from './signatures'

it('gives every book entry a supported, understated facial tell and cloth finish',()=>{
  for(const name of Object.keys(CAST_WEAR)){
    const [unit,amount,,strength,roughness]=signatures[name]!
    expect(UNITS).toContain(unit)
    expect(amount).toBeGreaterThan(0)
    expect(amount).toBeLessThan(.2)
    expect(strength).toBeLessThan(.4)
    expect(roughness).toBeLessThanOrEqual(1)
  }
})
it('retains the same identity across ages',()=>{
  for(const name of ['ofir-teen','ofir-adult','pogi-15','pogi-adult','amit-adult','keren-adult']){
    const id=signatureName('look-hta-'+name)
    expect(id).toBe(name.split('-')[0])
    expect(signatures[id]).toBeDefined()
  }
})
it('retains the original shader on lite and shares one program across garment cuts',()=>{
  const geometry=new THREE.BoxGeometry()
  const keys=new Set<string>()
  for(const profile of Object.values(signatures)){
    const m=new THREE.MeshStandardMaterial()
    const base=m.onBeforeCompile
    dressTop(m,geometry,profile,true)
    expect(m.onBeforeCompile).toBe(base)
    dressTop(m,geometry,profile,false)
    keys.add(m.customProgramCacheKey())
    const shader={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader,uniforms:{}}
    m.onBeforeCompile(shader as Parameters<typeof m.onBeforeCompile>[0],{} as THREE.WebGLRenderer)
    expect(shader.vertexShader).toContain('lifeSeam=vec2')
    expect(shader.fragmentShader).toContain('lifeCut.w*shade')
    expect(shader.uniforms).toHaveProperty('lifeCut')
    m.dispose()
  }
  expect(keys.size).toBe(1)
  geometry.dispose()
})
