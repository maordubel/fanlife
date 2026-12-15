import * as THREE from 'three'

// Related looks share a profile across decades. Dimensions are fractions of half the eye spacing.
type Profile = [jaw: number, cheek: number, nose: number, brow: number, smile: number, cut: number, warmth: number, beard: number]
const profiles: Record<string, Profile> = {
  father: [.09, -.03, .14, .04, .13, .94, .08, .13],
  'hta-kobi': [-.09, -.12, .02, .21, .29, .55, .28, .34],
  'hta-pogi': [.07, .13, -.09, .12, .24, .81, .25, 0],
  hero: [-.03, .025, .02, .045, .12, .95, .08, 0],
  mother: [-.07, .04, -.04, .09, .22, .97, .04, 0],
  'hta-rachel': [.09, -.08, .12, .2, .08, .57, .64, 0],
  'hta-amit': [-.09, .07, -.06, .13, .28, .66, .32, 0],
  'hta-efi': [.06, -.06, .14, -.04, .045, .77, .05, 0],
  'hta-keren': [-.1, .055, -.12, .16, .15, .84, .28, 0],
  'hta-ofir': [.075, -.05, .085, .12, .12, 1, .18, 0],
  'hta-kiosk': [.09, .06, -.025, .17, .27, .92, .01, .08],
  kiosk: [.045, .1, .13, -.01, .1, .96, .18, .24],
  'hta-neighbour': [-.04, -.06, .12, .2, .21, .9, .06, 0],
  neighbour: [.04, .09, -.05, .075, .1, 1, .12, 0],
  friend: [.04, .06, -.07, .17, .28, 1, .16, 0],
  rival: [.09, -.08, .07, -.04, 0, 1, .03, 0],
  wild: [-.07, -.1, .09, .2, .17, .91, .21, 0],
  boy: [-.02, .06, -.04, .08, .17, 1, .08, 0],
  girl: [-.05, .06, -.04, .12, .21, 1, .18, 0],
  teen: [.015, -.06, .04, .1, .1, 1, .03, 0],
  father_heavy: [.03, .035, .07, .13, .08, 1, .06, .09],
  mother_heavy: [.025, .06, .05, .075, .13, 1, .06, 0],
  grandfather: [-.03, -.09, .13, .145, .09, 1, 0, .055],
  grandmother: [-.06, .03, .09, .15, .18, 1, 0, 0]
}
function profile(id: string) {
  const name = id.replace(/^look-/, '').replace(/-(00|10|20|90)s$/, '')
  return profiles[name.startsWith('hero-') ? 'hero' : name.startsWith('hta-pogi-') ? 'hta-pogi' : name]
}

// Apply the offsets in the neutral pose once. Morph deltas, bone weights, gaze and lip sync stay intact.
export function portrait(model: THREE.Object3D, id: string, cache: Map<THREE.BufferGeometry, THREE.BufferGeometry>) {
  const spec = profile(id)
  const left = model.getObjectByName('eye_l'), right = model.getObjectByName('eye_r')
  if (!spec || !left || !right) return
  const [jaw, cheek, nose, brow, smile, cut, warmth, beard] = spec
  model.updateMatrixWorld(true)
  const eye = left.getWorldPosition(new THREE.Vector3()), other = right.getWorldPosition(new THREE.Vector3())
  const unit = eye.distanceTo(other) * .5
  if (unit < .01 || unit > .06) return
  eye.lerp(other, .5)
  const p = new THREE.Vector3()
  const bell = (v: number) => Math.exp(-v * v)
  const ramp = THREE.MathUtils.smoothstep
  model.traverse(o => {
    const m = o as THREE.SkinnedMesh
    if (!m.isSkinnedMesh || !/^(Head|Eyes|Hair|Hair2|Hair_hat|Brows|Acc_moustache)$/.test(m.name)) return
    const src = m.geometry, cached = cache.get(src)
    if (cached) { m.geometry = cached; return }
    const attr = src.attributes.position!
    const count = attr.count, rest = new Float32Array(count * 3)
    let top = -Infinity, bottom = Infinity, hi = -Infinity, lo = Infinity
    for (let i = 0; i < count; i++) {
      m.getVertexPosition(i, p)
      p.sub(eye).divideScalar(unit).toArray(rest, i * 3)
      top = Math.max(top, p.y); bottom = Math.min(bottom, p.y)
      hi = Math.max(hi, attr.getY(i)); lo = Math.min(lo, attr.getY(i))
    }
    if (top - bottom < .01) return
    if (m.name === 'Eyes') {
      // The eye bones give the pupil centre. Keep this plane in bind space so it turns with the gaze.
      const uv = new Float32Array(count * 2)
      for (let i = 0; i < count; i++) {
        const x = rest[3*i]!
        uv[i*2] = x - Math.sign(x)
        uv[i*2+1] = rest[3*i+1]!
      }
      const geo = src.clone()
      geo.setAttribute('irisPlane', new THREE.BufferAttribute(uv, 2))
      cache.set(src, geo); m.geometry = geo
      return
    }
    const scale = (hi - lo) / (top - bottom)
    const normals = new Float32Array(count * 3)
    const pos = new Float32Array(count * 3), rgb = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const x = rest[3*i]!, y = rest[3*i+1]!, z = rest[3*i+2]!, u = Math.abs(x)
      p.set(x, Math.max(-1, y - .48), z + 2.48).normalize().toArray(normals, i*3)
      let dx = 0, dy = 0, dz = 0, r = 1, g = 1, b = 1
      if (m.name === 'Head') {
        const front = ramp(z, -1.5, .15)
        const chin = bell((y + 2.67) / 1.02) * front
        const cheeks = bell((u - 1.52) / .72) * bell((y + .97) / .69) * front
        const ridge = bell(x / .52) * bell((y + 1.08) / .68) * front
        dx = x * (jaw * chin * .57 + cheek * cheeks * .47 + nose * ridge)
        dz = jaw * chin * .68 + cheek * cheeks * .45 + nose * ridge
        const socket = bell((u - 1) / .71) * bell((y - .08) / .46) * front
        const temple = ramp(u, 1.62, 2.94) * .18
        const hairline = ramp(y, 1.52, 3.8) * .29
        const lower = ramp(-y, 2.9, 4.65) * .34
        const shade = 1 - .11 * socket - temple - hairline - lower
        const blush = cheeks * .074 + ridge * .07
        const lip = bell(x / .85) * bell((y + 2.02) / .28) * front
        const stubble = beard * ramp(-y, 1.6, 2.45) * ramp(z, -2.25, -.1) * (1 - lip)
        r = (shade + blush * .36) * (1 - stubble)
        g = (shade - blush - .34 * lip) * (1 - .78 * stubble)
        b = (shade - .71 * blush - .16 * lip) * (1 - .57 * stubble)
      } else if (m.name === 'Brows') {
        dy = -.065 + brow * (.52 + .72 * bell((u - 1.32) / .46)) + x * .027
        dz = .018
      } else if (m.name === 'Acc_moustache') {
        dy = (y + 1.88) * -.23 + .046 * bell(x / .55)
        dx = x * (cut - 1) * .35
        dy -= .12 * ramp(u, .7, 1.3)
        dz = .045
      } else {
        const ends = ramp(-y, 1, 9)
        const crown = ramp(y, 1.15, 5.2)
        const outer = ramp(u, 2.45, 4.9)
        dy = (cut - 1) * (crown * 1.32 + ends * (y + 1))
        if (id === 'look-hta-rachel') {
          dx += .36 * ends
          dz += .18 * bell(x / 1.5) * ramp(y, 1, 2.4)
        }
        dx = (cut - 1) * outer * x * .65 + warmth * .34 * crown
        dz = -.19 * ends + (cut - 1) * ramp(z, 1.2, 2.7) * .64
        // Taper the ends at the shoulders and round off the outer hair cards.
        dx -= ends * x * .12
        if (y > 1) {
          const h = Math.hypot(x, y - .55, z + 2.65)
          const tame = Math.max(0, h - 4.82) * .40 / h
          dx -= x * tame; dy -= (y - .55) * tame; dz -= (z + 2.65) * tame
        }
        const band = .76 + .52 * ramp(y, -1.6, 3.95) + .08 * Math.sin(x * 13 + y * .64)
        r = band * (1 + warmth * 1.49); g = band * (1 + warmth * .65); b = band * (1 + warmth * .22)
      }
      pos[i*3] = attr.getX(i) + dx * scale
      pos[i*3+1] = attr.getY(i) + dy * scale
      pos[i*3+2] = attr.getZ(i) + dz * scale
      rgb[i*3] = r; rgb[i*3+1] = g; rgb[i*3+2] = b
    }
    const geo = new THREE.BufferGeometry()
    geo.setIndex(src.index)
    for (const [key, a] of Object.entries(src.attributes)) geo.setAttribute(key, a)
    geo.morphAttributes = src.morphAttributes
    geo.morphTargetsRelative = src.morphTargetsRelative
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3))
    if (m.name.startsWith('Hair')) geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    cache.set(src, geo); m.geometry = geo
  })
  return {smile, brow}
}

// Separate the civilian outfits of lookalikes. Kit regions on players and supporters keep their club colours.
const wardrobe: Record<string, [string, string]> = {
  'look-hta-rachel': ['#453346', '#594359'],
  'look-hta-kobi': ['#58443a', '#544136'],
  'look-hta-neighbour': ['#72615b', '#786463'],
  'look-hta-kiosk': ['#777374', '#656062']
}
export function tailor(id: string, m: THREE.MeshStandardMaterial) {
  const outfit = wardrobe[id]
  if (outfit && (m.name === 'tint_top' || m.name === 'tint_trim')) {
    m.color.set(outfit[m.name === 'tint_top' ? 0 : 1])
  }
}
