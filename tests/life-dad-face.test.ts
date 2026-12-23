/** LIFE · his father is the same man, face, hair and moustache, in a film, in the street and at home */
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {filmPose} from '@/lib/life/rush-render/filmPose'
import {CURL_CUT, curlTriangles, growCurls, phoneCut} from '@/lib/life/rush-render/human/curls'

describe('his father is the same man in the film and in the street', () => {
  it('turns a look into eyes that meet: up to somebody taller, down to somebody small', () => {
    const at = (y: number) => filmPose({x: 0, z: 0, face: 0, pose: {look: {x: 0, y, z: 1}}} as never, 1.6, null)
    expect(at(1.0).lookDown!).toBeGreaterThan(at(1.9).lookDown!)
  })
  it('grows the same head of curls every time, inside its budget, on the head and never over the face', () => {
    const cut = CURL_CUT.kobi!; expect(curlTriangles(phoneCut(cut))).toBeLessThanOrEqual(9100)
    const ball = new THREE.SphereGeometry(0.1, 24, 16).toNonIndexed().translate(0, 0.035, -0.085), pts = new Float32Array(ball.attributes.position!.array), idx = Array.from({length: pts.length / 3}, (_, i) => i)
    const grow = () => growCurls(pts, idx, cut, new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)), a = grow(), b = grow()
    expect(Array.from(a.attributes.position!.array)).toEqual(Array.from(b.attributes.position!.array))
    expect(a.index!.count / 3).toBeLessThanOrEqual(curlTriangles(cut)); expect(curlTriangles(cut)).toBeLessThanOrEqual(13000)
    const p = a.attributes.position!; for (let i = 0; i < p.count; i++) { expect(Number.isFinite(p.getX(i))).toBe(true); if (p.getZ(i) > 0) expect(p.getY(i)).toBeGreaterThan(0.02) }
  })
})
