/** The page `wardrobe-shots.mjs` drives: any set of the wardrobe on any body, front and back, in the street's midday light. Not part of the site. */
import * as THREE from 'three'
import {makeFigure, pose} from '../../lib/life/rush-render/figure'
import {createTroupe, type HumanOptions} from '../../lib/life/rush-render/human/human'
import {drawnBody, loadChar, lookIndex, type CastId} from '../../lib/life/rush-render/human/kit'
import {storyLook} from '../../lib/life/rush-render/human/storyLook'
import {createCloths} from '../../lib/kit/worn/cloth'
import {outfitOf, type Cloth} from '../../lib/life/wardrobe/pick'
import {SETS} from '../../lib/life/wardrobe/sets'
import type {WornKit} from '../../lib/kit/worn/record'

const LITE = new URLSearchParams(location.search).has('lite'), W = 1600, H = 900
const R = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); R.setSize(W, H, false); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.92; R.shadowMap.enabled = !LITE; R.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(R.domElement)
const scene = new THREE.Scene(); scene.background = new THREE.Color('#a9b7c0')
const hemi = new THREE.HemisphereLight('#cfe0f5', '#927d70', 0.95), key = new THREE.DirectionalLight('#ffdcb0', 2.5); key.position.set(2.4, 5, 5); key.castShadow = !LITE; key.shadow.mapSize.setScalar(2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, {left: -5, right: 5, top: 3, bottom: -2, near: 0.5, far: 16}); scene.add(hemi, key)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#7b7875', roughness: 0.95})); floor.receiveShadow = true; scene.add(floor)
const cam = new THREE.PerspectiveCamera(20, W / H, 0.1, 60), cloths = createCloths({lite: true}), cloth = {primary: '#888888', secondary: '#ffffff', trim: '#ffffff', pattern: 'plain' as const}
export type Who = {set: string; cast: CastId; height: number; child?: boolean; seed: number; year: number; look?: string; age?: number; hair?: string; skin?: string}
;(window as unknown as {sheet: unknown}).sheet = async (list: Who[], club: Cloth, kits: WornKit[], walk = 0, near = 1) => {
  const T = createTroupe({max: 24, lite: LITE, year: () => list[0]!.year, streetLight: true}); T.unseen(true); scene.add(T.shadows, T.far)
  const figs: THREE.Object3D[] = [], n = list.length, step = 1.02 * near
  for (const [i, w] of list.entries()) { await loadChar(drawnBody(w.cast, LITE)); const s = SETS.find(x => x.id === w.set)!, home = (y: number) => kits.find(k => k.year === y && k.slot === 'home'), o = outfitOf(s, w.seed, club, {year: w.year, hasKit: y => !!home(y)}), k = o.kit === null ? null : home(o.kit)!
    const tex = k ? cloths.of(k) : null; await cloths.ready()
    for (const back of [false, true]) { const opts: HumanOptions = {top: k?.base ?? o.top.a, height: w.height, child: w.child, rank: 2, seed: w.seed, idle: o.idle ?? 'weight', outfit: o, hair: w.hair ?? '#3a2c22', skin: w.skin ?? '#d9a883', kitKey: k?.id, trim: k?.collar, jersey: tex && k ? {neck: k.neck, tex} : null, scarf: o.scarf ? {p: club.p, s: club.s} : null}
      const f = T.make(w.cast, opts, () => makeFigure(cloth as never, new THREE.Texture(), {noBlob: true})); f.rotation.y = back ? Math.PI - 0.35 : 0.3; f.position.set((i * 2 + (back ? 1 : 0) - (n * 2 - 1) / 2) * step / 1.35, 0, 0); scene.add(f); figs.push(f)
      if (w.look) { const ix = await lookIndex(), row = storyLook(w.look, w.age ?? 10, club.club, ix) ?? ix.find(r => r.asset === w.look || r.id === w.look); if (row) T.wear(f, row) } } }
  await T.dressing(); T.cut()
  const wide = n * 2 * step / 1.35 + 0.3, d = wide / 2 / Math.tan(Math.atan(Math.tan(10 * Math.PI / 180) * W / H)); cam.position.set(0, 1.25, d); cam.lookAt(0, 0.93, 0)
  let t = 3; for (let i = 0; i < 24; i++) { t += 0.08; for (const f of figs) pose(f, {speed: walk}, t, 0.08); T.update(cam.position, null, undefined, cam) }
  R.render(scene, cam); const url = R.domElement.toDataURL('image/png'), info = {...R.info.render, programs: R.info.programs?.length}
  for (const f of figs) scene.remove(f); T.dispose(); return {url, info}
}
