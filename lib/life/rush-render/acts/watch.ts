import * as THREE from 'three'
import type {Bench} from './ultras'

/** the one wristwatch of these films: a strap, a pale face, two hands on it */
export const wristwatch = ({built, part, TOWN}: Pick<Bench, 'built' | 'part' | 'TOWN'>, face: string): THREE.BufferGeometry =>
  built(part(new THREE.TorusGeometry(0.036, 0.009, 6, 20).rotateY(Math.PI / 2), TOWN.dark!), part(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20).translate(0, 0.04, 0), TOWN.steel!), part(new THREE.CylinderGeometry(0.025, 0.025, 0.014, 20).translate(0, 0.041, 0), face), part(new THREE.BoxGeometry(0.004, 0.003, 0.02).translate(0, 0.049, 0.008), TOWN.dark!), part(new THREE.BoxGeometry(0.014, 0.003, 0.004).translate(0.006, 0.049, 0), TOWN.dark!))
