/**
 * LIFE · smooth edges on the light picture (a phone, and a desktop that was not given High). It had no edge smoothing of
 * any kind (no MSAA: its memory; no SMAA: three passes), so every roof, fence and shoulder stepped and crawled as he
 * walked. One FXAA pass on display colour, after the output pass: about 5 reads on a flat pixel, up to 17 on an edge, no
 * memory of its own. It is never shed: the lower the drawing scale falls, the less it costs and the more it is needed.
 */
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js'

/** the least difference that counts as an edge: grey plaster on grey plaster is most of this city, and three's own .2 leaves it stepped */
export const EDGE = 0.08
const CONTRAST = /const float edgeDetectionQuality = [\d.]+;/

export function phoneEdges(): ShaderPass {
  if (!CONTRAST.test(FXAAShader.fragmentShader)) throw new Error('FXAAShader changed: its edge contrast is no longer where look/edges.ts sets it')
  const pass = new ShaderPass({...FXAAShader, fragmentShader: FXAAShader.fragmentShader.replace(CONTRAST, `const float edgeDetectionQuality = ${EDGE};`)}), render = pass.render.bind(pass)
  // the drawing scale changes while he plays: the step between pixels is read off the picture itself, every frame
  pass.render = (renderer, write, read, dt, mask) => { pass.uniforms.resolution!.value.set(1 / read.width, 1 / read.height); render(renderer, write, read, dt, mask) }
  return pass
}

/** what an overloaded device sheds next, and gets back in the same order: 1 edge smoothing (SMAA), 2 bloom, 3 live shadows. The light picture has neither of the first two, so it goes straight to the third */
export const shed = (tier: number, lite: boolean): number => lite ? 3 : Math.min(3, tier + 1)
export const restore = (tier: number, lite: boolean): number => lite ? 0 : Math.max(0, tier - 1)
