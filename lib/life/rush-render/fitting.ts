/**
 * LIFE · THE FITTING ROOM — the player's real body in any shirt of the index, under the street's own midday light, with
 * nothing of the street round him: how a shirt is judged before it is worn in the game (`/qa/life-shirts`).
 * It dresses him through the same troupe and the same shirt module as the street, so what
 * is seen here is what is worn there.
 */
import {clubCloth} from './colour'
import * as THREE from 'three'
import {makeFigure} from './figure'
import {heroBody} from './human/age'
import {createTroupe} from './human/human'
import {loadChar, lookIndex} from './human/kit'
import {pose} from './figure'
import {createCloths} from '../../kit/worn/cloth'
import type {WornKit} from '../../kit/worn/record'

export type FitOptions = {canvas: HTMLCanvasElement; club: string; lite?: boolean; width: number; height: number; dpr?: number; /** the club's scarf on him, in its two colours */ scarf?: {p: string; s: string} | null}

export function createFitting(o: FitOptions) {
  const renderer = new THREE.WebGLRenderer({canvas: o.canvas, antialias: true, preserveDrawingBuffer: true})
  renderer.setPixelRatio(o.dpr ?? 1); renderer.setSize(o.width, o.height, false)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92; renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = !o.lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#9fb4c4')
  const hemi = new THREE.HemisphereLight('#cfe0f5', '#927d70', 0.88), key = new THREE.DirectionalLight('#ffdcb0', 2.55)
  key.position.set(2.4, 4.2, 3.4); key.castShadow = !o.lite; key.shadow.mapSize.setScalar(2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02
  Object.assign(key.shadow.camera, {left: -1.5, right: 1.5, top: 2, bottom: -1, near: 0.5, far: 12}); scene.add(hemi, key, key.target)
  const cam = new THREE.PerspectiveCamera(24, o.width / o.height, 0.05, 60)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#6f6c69', roughness: 0.95})); floor.receiveShadow = true; scene.add(floor)
  const troupe = createTroupe({max: 4, lite: !!o.lite, year: () => 1995, streetLight: true, ...(o.scarf ? {cloth: (hx: string) => clubCloth(hx, o.scarf!.p, () => false)} : {})})
  scene.add(troupe.shadows, troupe.far)
  const cloths = createCloths({lite: !!o.lite})
  const cloth = {primary: '#888888', secondary: '#ffffff', trim: '#ffffff', pattern: 'plain' as const}
  let fig: THREE.Object3D | null = null, t = 0, wide = false
  const lookFor = (age: number) => 'look-hta-pogi-' + (age < 9 ? '8' : age < 13 ? '12' : age < 18 ? '15' : age < 19 ? '18' : 'adult')
  /** put him on the stand at an age, in a shirt; resolves when his body and his look are on */
  async function dress(age: number, k: WornKit | null) {
    const b = heroBody(age); await loadChar(b.cast)
    const tex = k ? cloths.of(k) : null; await cloths.ready()
    const opts = {top: k?.base ?? '#ede5d7', height: b.height, child: b.child, rank: 0, kitKey: k?.id ?? '', trim: k?.collar, jersey: tex && k ? {neck: k.neck, tex} : null, leadFallback: lookFor(age), scarf: o.scarf ?? null}
    if (!fig) { fig = troupe.make(b.cast, opts, () => makeFigure(cloth, new THREE.Texture(), {noBlob: true})); scene.add(fig) }
    else troupe.recast(fig, b.cast, opts)
    const row = (await lookIndex()).find(r => r.id === lookFor(age).replace(/^look-/, '') || r.asset === lookFor(age))
    troupe.wear(fig, row ?? null); troupe.cut(); await troupe.dressing(fig)
    const h = b.height
    cam.position.set(0, h * (wide ? 0.62 : 0.76), h * (wide ? 2.9 : 1.75)); cam.lookAt(0, h * (wide ? 0.5 : 0.7), 0)
  }
  function frame(turn = 0) {
    if (!fig) return
    fig.rotation.y = turn; t += 1 / 30
    pose(fig, {speed: 0}, t, 1 / 30); troupe.update(cam.position, null, undefined, cam); renderer.render(scene, cam)
  }
  return {dress, frame, view: (w: boolean) => { wide = w }, body: () => fig, renderer, dispose() { cloths.dispose(); troupe.dispose(); renderer.dispose() }}
}
