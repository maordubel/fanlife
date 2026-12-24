/** LIFE · a set's bench with no browser: the real film and the real builders over one-pixel pictures, for the tests that ask what a set draws. */
import * as THREE from 'three'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'

const pic = () => new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) as unknown as THREE.CanvasTexture
export function lifeBench() {
  const keep = <T,>(x: T) => x, root = new THREE.Group(), film = createFilm({keep, lite: true, chalk: '#eeeeee'}), basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p})
  const colours = {cA: '#c8102e', cB: '#ffffff', accent: '#ff5566', chalk: '#eeeeee'}, soft = pic(), blob = pic(), ring = pic(), arrow = pic()
  const {bench} = createUltras({keep, root, lite: true, year: () => 1990, ...colours, strong: colours.accent, bright: colours.accent, film, basic, soft, pool: soft, blob, ring, model: () => Promise.resolve(null)})
  return {keep, lite: true, bench, ball: new THREE.Mesh(new THREE.SphereGeometry(0.11), film.paint), ...colours, dark: '#101318', warn: '#cc6644', paint: film.paint, stone: film.stone, basic, soft, blob, ring, arrow}
}
/** a canvas that takes every stroke and keeps none, for the sets that write on a card or a board */
export function paperCanvas(): {createElement(): unknown} {
  const ctx: unknown = new Proxy(function () {}, {get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : ctx), apply: () => ctx, set: () => true})
  return {createElement: () => ({width: 1, height: 1, style: {}, getContext: () => ctx})}
}
/** the things that are drawn now, by name, each with a place that is a number */
export function drawn(g: THREE.Group): Map<string, THREE.Vector3> {
  const out = new Map<string, THREE.Vector3>(); g.updateMatrixWorld(true)
  g.traverseVisible(x => { if (!x.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${x.name}: a place that is no number`); if ((x as THREE.Mesh).isMesh && !((x as THREE.InstancedMesh).isInstancedMesh && !(x as THREE.InstancedMesh).count)) out.set(x.name, new THREE.Vector3().setFromMatrixPosition(x.matrixWorld)) })
  return out
}
