/**
 * LIFE · the people of the terrace. Everybody on the steps is a real body of the street's own cast, in his decade's
 * clothes, with a face, hands and hair: near the lens at its full light shape, further away over fewer of the same
 * triangles (scripts/life/crowd/lighter.mjs → cast/terrace-2.bin). They stand, breathe, and at a goal every one of them
 * jumps with his arms up, each a moment after the next.
 *
 * Each body is posed on the CPU three times (two ways of standing, both arms up); the card moves between the three, so a
 * whole end going up costs nothing on the processor. Who is drawn, and at which shape, is packed again only when the lens
 * has moved. The plain figures of terraceSeason.ts stand until every body has arrived, and stay if one never does.
 */
import * as T from 'three'
import {loadLodBody, type CastId, type CharAsset, type LookAsset} from '../human/kit'
import {bakeLod} from './crowd'
import {clothFloor} from '../human/farBody'

export type TerraceSpot = {x: number; y: number; z: number; tall: number; zone: number; phase: number; shirt: string}
type Id = CastId | LookAsset
/** the file's own order (scripts/life/crowd/lighter.mjs) */
const BODIES: readonly Id[] = ['look-fan-man-80s', 'look-fan-older-80s', 'look-fan-teen-80s', 'father_heavy', 'mother', 'look-fan-man-00s', 'look-fan-older-00s', 'look-fan-teen-00s', 'look-fan-man-20s', 'look-fan-older-20s', 'look-fan-teen-20s', 'teen']
const LEVELS = 4
/** how many of the nearest get each shape; everybody else on the steps gets the lightest */
export const TERRACE_TIERS = {lite: [10, 22, 60, 200], desk: [24, 80, 160, 400]} as const
/** who stands on the steps, by decade: the men twice as many as the rest */
export function terraceCast(year: number): readonly Id[] {
  const d = year < 1998 ? '80s' : year < 2012 ? '00s' : '20s'
  return [`look-fan-man-${d}`, 'father_heavy', `look-fan-older-${d}`, `look-fan-teen-${d}`, 'mother']
}
/** a body for one of them: a short one is a teenager, one in nine is a woman, one in six is old */
export function bodyFor(s: Pick<TerraceSpot, 'tall' | 'phase'>, i: number): number {
  if (s.tall < 0.76) return 3
  const k = (i * 7 + Math.floor(s.phase * 997)) % 18
  return k < 2 ? 4 : k < 5 ? 2 : k < 8 ? 3 : k < 12 ? 1 : 0
}

let LISTS: Promise<Map<Id, Uint16Array[]> | null> | null = null
export function readLists(buf: ArrayBuffer): Map<Id, Uint16Array[]> | null {
  const dv = new DataView(buf), out = new Map<Id, Uint16Array[]>()
  if (dv.getUint32(0, false) !== 0x4c545032) return null
  let at = 4
  for (const id of BODIES) { const l: Uint16Array[] = []; for (let k = 0; k < LEVELS; k++) { const n = dv.getUint32(at, true); l.push(new Uint16Array(buf, at + 4, n)); at += 4 + (n + n % 2) * 2 } out.set(id, l) }
  return out
}
export const lists = () => (LISTS ??= fetch('/life/assets/cast/terrace-2.bin').then(r => (r.ok ? r.arrayBuffer() : null)).then(b => (b ? readLists(b) : null)).catch(() => null).then(m => { if (!m) LISTS = null; return m }))

const POSE = [['idle_3', 0.3], ['idle_2', 0.42], ['cheer', 0.25]] as const
/** the three poses of one body as one geometry: position (standing), aAlt (the other way of standing), aUp (arms up) */
function posed(a: CharAsset): {geo: T.BufferGeometry; map: T.Texture} | null {
  const b = POSE.map(([c, at]) => bakeLod(a, c, at)); if (b.some(x => !x) || !b[0]!.map) { b.forEach(x => x?.geo.dispose()); return null }
  const g = b[0]!.geo, map = b[0]!.map!
  g.setAttribute('aAlt', b[1]!.geo.attributes.position!); g.setAttribute('aAltN', b[1]!.geo.attributes.normal!)
  g.setAttribute('aUp', b[2]!.geo.attributes.position!); g.setAttribute('aUpN', b[2]!.geo.attributes.normal!)
  return {geo: g, map}
}

export type TerraceHide = {out(s: TerraceSpot, i: number): boolean}
export type TerracePeople = {
  /** true once the real people stand (the plain ones may go) */ readonly up: boolean
  set(spots: TerraceSpot[], year: number): void; /** bring a year's people in ahead of time; shows nobody */ fetch(year: number): void
  group: T.Group; /** `hide`: who a film has out of its picture (a new object each time it changes) */ update(eye: T.Camera, hide?: TerraceHide | null): void
  dispose(): void
}
export function terracePeople(o: {lite: boolean; uniforms: {hero: {value: T.Vector3}; time: {value: number}; roar: {value: number}; sides: {value: T.Vector3}}; arrived(): void; /** they could not be loaded: somebody has to stand there all the same */ failed?(): void; /** is there anything of him to see from there (places/wayIn.ts seesHim) */ seen?(eye: T.Vector3, s: TerraceSpot): boolean}): TerracePeople {
  const group = new T.Group(); group.name = 'terrace-people'; group.userData.noMirror = true
  let spots: TerraceSpot[] = [], cast: readonly Id[] = [], key = '', live = true, up = false, tries = 0
  let meshes: T.InstancedMesh[][] = [], owned: {dispose(): void}[] = []
  let lastHide: TerraceHide | null = null
  const lastAt = new T.Vector3(1e9, 0, 0), lastDir = new T.Vector3(), dir = new T.Vector3(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p3 = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color()
  const clear = () => { for (const l of meshes) for (const m of l) { m.dispose(); group.remove(m) } meshes = []; owned.forEach(x => x.dispose()); owned = []; up = false }
  const material = (map: T.Texture) => {
    const m = new T.MeshStandardMaterial({map, roughness: 0.86, alphaTest: 0.35, side: T.DoubleSide})
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, {uHero: o.uniforms.hero, uTime: o.uniforms.time, uRoar: o.uniforms.roar, uSides: o.uniforms.sides})
      sh.vertexShader = `uniform vec3 uHero; uniform float uTime; uniform float uRoar; uniform vec3 uSides;
        attribute vec3 aMask; attribute vec3 aAlt; attribute vec3 aAltN; attribute vec3 aUp; attribute vec3 aUpN; attribute vec4 aOne;
        float gUp; float gAlt;\n` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `
          float power = clamp(uRoar + dot(uSides, vec3(float(aOne.y == 0.), float(aOne.y == 1.), float(aOne.y == 2.))), 0., 1.);
          gUp = smoothstep(aOne.x * .45, aOne.x * .45 + .4, power) * (.72 + .28 * sin(uTime * (7. + aOne.x * 3.) + aOne.x * 40.));
          gAlt = aOne.z * (.72 + .28 * sin(uTime * (.5 + aOne.x * .5) + aOne.x * 30.));
          vec3 objectNormal = normalize(mix(mix(normal, aAltN, gAlt), aUpN, gUp));`)
        .replace('#include <begin_vertex>', `
          vec3 transformed = mix(mix(position, aAlt, gAlt), aUp, gUp);
          float jump = abs(sin(uTime * (5.2 + aOne.x) + aOne.x * 17.));
          transformed.y += power * step(aOne.x * .45, power) * jump * .17;
          transformed.x += .016 * transformed.y * sin(uTime * (.7 + aOne.x * .5) + aOne.x * 50.);`)
        .replace('#include <color_vertex>', `#include <color_vertex>
          vColor = mix(vec3(1.), instanceColor.xyz, aMask.r) * mix(vec3(1.), instanceColor.xyz * .6, aMask.b) * aOne.w;`)
        .replace('#include <project_vertex>', `
          vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
          vec2 away = instanceMatrix[3].xz - uHero.xz; float d = length(away);
          if (abs(instanceMatrix[3].y - uHero.y) < 2.2) mvPosition.xz += away * max(0., .8 - d) / max(d, .001);
          mvPosition = modelViewMatrix * mvPosition;
          gl_Position = projectionMatrix * mvPosition;`)
      // a cool edge and the shade under chins and arms, as the street's near people have (look/crowd.ts)
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float upN = inverseTransformDirection(normal, viewMatrix).y;
        float rim = 1. - saturate(dot(normal, normalize(vViewPosition)));
        outgoingLight *= mix(vec3(.71, .69, .68), vec3(1.055, 1.04, 1.025), smoothstep(-.8, .4, upN));
        outgoingLight += vec3(.24, .32, .43) * rim * rim * smoothstep(-.4, .65, upN) * min(.6, dot(outgoingLight, vec3(.25, .6, .15)));
        #include <opaque_fragment>`)
      clothFloor(sh)
    }
    m.customProgramCacheKey = () => 'life-terrace-people-2'; owned.push(m); return m
  }
  const build = async () => {
    const mine = key, ids = cast
    const [ls, ...bodies] = await Promise.all([lists(), ...ids.map(id => loadLodBody(id).catch(() => null))])
    if (!live || mine !== key) return
    if (!ls || bodies.some(b => !b)) { if (tries++ < 3) setTimeout(() => { if (live && mine === key) void build() }, 4000 * tries); else o.failed?.(); return }
    tries = 0
    const made = bodies.map(b => posed(b!)); if (made.some(m => !m)) { made.forEach(m => m?.geo.dispose()); o.failed?.(); return }
    clear()
    meshes = made.map((m, b) => { const {geo, map} = m!, mat = material(map), n = spots.length, full = geo.index!
      owned.push(geo)
      return Array.from({length: LEVELS + 1}, (_, l) => {
        const g = new T.BufferGeometry(); for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a)
        g.setIndex(l === 0 ? full : new T.BufferAttribute(ls.get(ids[b]!)![l - 1]!, 1))
        g.setAttribute('aOne', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4))
        const im = new T.InstancedMesh(g, mat, n); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3)
        im.count = 0; im.frustumCulled = false; im.name = 'terrace-people-' + l; im.userData.noMirror = true; owned.push(g); group.add(im); return im
      }) })
    up = true; lastAt.set(1e9, 0, 0); o.arrived()
  }
  const who: number[] = []; let asked = ''
  let rank: {i: number; d: number}[] = []
  return {
    get up() { return up },
    fetch(year) { const k = terraceCast(year); if (asked === k.join()) return; asked = k.join(); void lists(); for (const id of k) void loadLodBody(id).catch(() => null) },
    set(list, year) {
      spots = list; cast = terraceCast(year); key = cast.join() + '|' + list.length + '|' + (list[0]?.phase ?? 0) + '|' + performance.now(); up = false; group.visible = false
      who.length = 0; list.forEach((s, i) => who.push(bodyFor(s, i))); rank = list.map((_, i) => ({i, d: 0})); void build()
    },
    group,
    update(eye, hide = null) {
      group.visible = up; if (!group.visible) return
      eye.getWorldDirection(dir); const c = eye.position
      if (hide === lastHide && c.distanceToSquared(lastAt) < 0.12 && dir.dot(lastDir) > 0.9995) return
      lastHide = hide
      lastAt.copy(c); lastDir.copy(dir)
      for (const r of rank) { const s = spots[r.i]!, x = s.x - c.x, y = s.y + 1 - c.y, z = s.z - c.z, d = Math.hypot(x, y, z), f = (x * dir.x + y * dir.y + z * dir.z)
        // behind the lens, far off to a side of it, or in it
        r.d = d < 0.55 || (d > 2.2 && f < d * 0.45) || hide?.out(s, r.i) || o.seen?.(c, s) === false ? 1e9 : d }
      rank.sort((a, b) => a.d - b.d)
      const n = meshes.map(l => l.map(() => 0)), T4 = o.lite ? TERRACE_TIERS.lite : TERRACE_TIERS.desk
      rank.forEach((r, k) => { if (r.d >= 1e9) return
        const s = spots[r.i]!, b = who[r.i]!, l = k < T4[0] ? 0 : k < T4[0] + T4[1] ? 1 : k < T4[0] + T4[1] + T4[2] ? 2 : k < T4[0] + T4[1] + T4[2] + T4[3] ? 3 : 4, im = meshes[b]![l]!, at = n[b]![l]!++
        const u = (s.phase * 7919) % 1, w = (s.phase * 104729) % 1, sc = b === 3 && s.tall < 0.76 ? 0.8 + u * 0.08 : 0.95 + u * 0.1
        im.setMatrixAt(at, m4.compose(p3.set(s.x, s.y, s.z), q.setFromEuler(e.set(0, Math.PI + (w - 0.5) * 0.8, 0)), s3.set(sc * (0.96 + w * 0.09), sc, sc)))
        im.setColorAt(at, col.set(s.shirt)); (im.geometry.attributes.aOne as T.InstancedBufferAttribute).setXYZW(at, u, s.zone, w < 0.4 ? w * 2 : 0, 0.82 + w * 0.22) })
      meshes.forEach((l, b) => l.forEach((im, k) => { im.count = n[b]![k]!; im.visible = im.count > 0; if (!im.count) return
        im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; im.geometry.attributes.aOne!.needsUpdate = true }))
    },
    dispose() { live = false; clear(); group.removeFromParent() },
  }
}
