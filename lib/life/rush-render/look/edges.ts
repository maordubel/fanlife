/**
 * LIFE · smooth edges on a phone. The phone's picture had no edge smoothing of any kind (no MSAA: its memory; no SMAA:
 * three passes), so every roof, fence and shoulder stepped and crawled as he walked. One FXAA pass on display colour,
 * after the output pass: one full-screen read, no memory of its own.
 */
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/examples/jsm/shaders/FXAAShader.js'

export function phoneEdges(): ShaderPass {
  const pass = new ShaderPass(FXAAShader), render = pass.render.bind(pass)
  // the drawing scale changes while he plays: the step between pixels is read off the picture itself, every frame
  pass.render = (renderer, write, read, dt, mask) => { pass.uniforms.resolution!.value.set(1 / read.width, 1 / read.height); render(renderer, write, read, dt, mask) }
  return pass
}
