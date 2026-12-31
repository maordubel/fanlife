/**
 * LIFE · how a phone's picture of the real streets is finished (owner, 23.12.2026: things still flicker, the trees look
 * cheap, and it does not look like the pictures sent to them).
 * It had no real edge smoothing: one FXAA pass over a finished picture, which cannot save a railing or a leaf thinner than
 * a pixel, so they broke up and swam at every step. Here the street is drawn into ONE smoothed target (4 samples a pixel) and the grade, the film tone and the display colour are one pass from it to the screen.
 *
 * Memory: the composer kept two half-float targets with a depth each (24 bytes a pixel). This keeps one, packed (11-11-10
 * floats, 4 bytes) with its samples and the depth three gives each side: 40 bytes a pixel, about 34 MB at 663 x 1300 (1.7). A phone whose picture was already lost
 * once, or whose browser cannot draw into it, stays with the composer.
 */
import * as THREE from 'three'
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js'
import type {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'

export const SAMPLES = 4
/** where the grade writes its linear colour; the film tone and the display colour follow it in the same pass */
const OUT = 'gl_FragColor=vec4(c,1.); }'

export type PhonePost = {
  render(): void
  setSize(w: number, h: number): void
  setPixelRatio(r: number): void
  dispose(): void
  /** a card that fell draws its edges plain from here on: the samples were a third of what this picture weighs */
  plain(): void
  /** what the street is drawn into (a shader is compiled against it before it is first seen) */
  readonly readBuffer: THREE.WebGLRenderTarget
}

/** may this browser draw the packed target with samples? */
export const canSmooth = (gl: Pick<WebGL2RenderingContext, 'getExtension' | 'getInternalformatParameter' | 'RENDERBUFFER' | 'R11F_G11F_B10F' | 'SAMPLES'>): boolean => {
  // asked of this very format: a card may smooth plain pictures and not this one, and the street would be black
  try { return !!gl.getExtension('EXT_color_buffer_float') && Math.max(0, ...Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES) as Int32Array)) >= SAMPLES } catch { return false }
}

/** the grade's own shader, ending on the screen instead of in another buffer */
export function onScreen(fragment: string): string {
  if (!fragment.includes(OUT)) throw new Error('the grade no longer ends where look/phonePost.ts takes it up')
  return fragment.replace(OUT, 'gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}')
}

export function createPhonePost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, grade: ShaderPass): PhonePost {
  const target = new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType, format: THREE.RGBFormat, samples: SAMPLES, depthBuffer: true, stencilBuffer: false, generateMipmaps: false})
  target.texture.internalFormat = 'R11F_G11F_B10F'; target.texture.name = 'phone-street'
  const m = grade.material as THREE.ShaderMaterial
  m.fragmentShader = onScreen(m.fragmentShader); m.toneMapped = true; m.depthTest = false; m.depthWrite = false; m.needsUpdate = true
  const quad = new FullScreenQuad(m)
  let w = 1, h = 1, ratio = renderer.getPixelRatio()
  const fit = () => target.setSize(Math.max(1, Math.floor(w * ratio)), Math.max(1, Math.floor(h * ratio)))
  return {
    readBuffer: target,
    render() {
      const was = renderer.getRenderTarget()
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam)
      grade.uniforms.tDiffuse!.value = target.texture
      renderer.setRenderTarget(null); quad.render(renderer); renderer.setRenderTarget(was)
    },
    setSize(a, b) { w = a; h = b; fit() },
    setPixelRatio(r) { ratio = r; fit() },
    plain() { if (target.samples) { target.dispose(); target.samples = 0 } },
    dispose() { target.dispose(); quad.dispose() },
  }
}

/** A cut-out (a leaf, a railing, a lock of hair) keeps its hard edge here. Smoothing it by coverage drew nothing inside the
 *  leaf and left the boy bald in this target (seen 23.12.2026 as the phone draws it); its outline is still smoothed */
export function plainCutouts(root: THREE.Object3D, done: WeakSet<object>): void {
  root.traverse(o => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      if (done.has(m)) continue
      done.add(m); if (m.alphaToCoverage) { m.alphaToCoverage = false; m.needsUpdate = true }
    }
  })
}

/** Something see-through with two sides is drawn twice by three, its back and then its front, and both times the whole program is
 *  looked up anew, in every picture (31.12.2026: a balcony's leaves, the shoes, the light on a wall; five programs more). Leaves,
 *  cloth and light on a wall look the same drawn once */
export function bothSidesAtOnce(m: THREE.Material): void { if (m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass) m.forceSinglePass = true }
