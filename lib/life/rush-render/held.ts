/**
 * LIFE · rush-render — WHAT HE HOLDS UP on a match scene (rule life-matchday-day A): the flag and the card of the display,
 * drawn in his right hand (the scarf is the figure's own, `figure.ts`). Built once per hero, hidden until he raises it.
 * `holdPose` and `heldShown` are pure, so the beat that raises it is tested without a renderer.
 */
import * as THREE from 'three'

export type Held = 'scarf' | 'flag' | 'card'
export type HoldPose = 'celebrate' | 'raise' | null

/** his pose in the stand: our goal raises him with the whole end; else a match scene's thing goes up when the runtime says so */
export const holdPose = (o: {roarK: number; raise: boolean; slow: boolean; stand: boolean; ride: boolean}): HoldPose =>
  !o.slow || o.ride ? null : o.roarK > 0.75 && o.stand ? 'celebrate' : o.raise ? 'raise' : null
/**
 * How far the end is up: all the way at our goal (or the goal's film), else the breath near a goal, half with the song he
 * leads, and most of the way with him as he holds his thing up at the ground on a match scene (`surge`: the scene's
 * song, rule life-matchday-day A). Above 0.25 the terrace lifts its arms; only a goal (above 0.75) lifts him into the air.
 */
export const crowdUp = (o: {goal: boolean; danger: number; chant: number; surge: boolean}): number =>
  o.goal ? 1 : Math.max(o.danger * 0.25, o.chant * 0.5, o.surge ? 0.6 : 0)
/** the thing drawn in his hand for that pose: the flag or the card (the scarf is shown by the figure itself) */
export const heldShown = (hold: Held | null | undefined, p: HoldPose): Exclude<Held, 'scarf'> | null => (p && hold && hold !== 'scarf' ? hold : null)

type Kit = {flag: THREE.Group; card: THREE.Group}
const KIT = new WeakMap<THREE.Object3D, Kit>()

/** the colour of his club on the figure (the scarf's or the collar's material), else plain white */
function clubMaterial(hero: THREE.Object3D): THREE.Material {
  let m: THREE.Material | null = null, c: THREE.Material | null = null
  hero.traverse(o => { const r = (o as THREE.Mesh).userData?.role; if (r === 'scarf' && !m) m = (o as THREE.Mesh).material as THREE.Material; if (r === 'collar' && !c) c = (o as THREE.Mesh).material as THREE.Material })
  return m ?? c ?? new THREE.MeshLambertMaterial({color: '#ffffff'})
}

function build(hero: THREE.Object3D, hand: THREE.Object3D): Kit {
  const club = clubMaterial(hero), pole = new THREE.MeshLambertMaterial({color: '#8a8a8a'})
  // the flag: a short pole along the forearm, past the fist, and the cloth at its top (the arm is up, so "down the arm" is up)
  const flag = new THREE.Group()
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6), pole); p.position.y = -0.4; flag.add(p)
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.01), club); cloth.position.set(0.22, -0.7, 0); flag.add(cloth)
  // the card of the display: a flat board held up over the head
  const card = new THREE.Group()
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.012), club); b.position.set(0, -0.14, 0.04); card.add(b)
  for (const g of [flag, card]) { g.visible = false; g.traverse(o => { (o as THREE.Mesh).castShadow = true }); hand.add(g) }
  return {flag, card}
}

/** show what he holds in his hand now (nothing when `shown` is null) */
export function showHeld(hero: THREE.Object3D, hand: THREE.Object3D | undefined, shown: Exclude<Held, 'scarf'> | null): void {
  if (!hand) return
  let k = KIT.get(hero)
  if (!k) { if (!shown) return; k = build(hero, hand); KIT.set(hero, k) }
  k.flag.visible = shown === 'flag'; k.card.visible = shown === 'card'
}
