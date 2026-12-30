/**
 * LIFE · an outfit goes on a body (lib/life/wardrobe → coat.ts, outfit.ts). Called by the troupe at the end of a build, in
 * the bind pose. A body is measured once and every garment cut once for it; the troupe owns what is made here (`keep`).
 */
import * as THREE from 'three'
import type {Outfit} from '../../wardrobe/types'
import {printFile} from '../../store/prints'
import {coat, coatOf, redHeld} from './coat'
import {detail} from './finish'
import {AFTER, shoe, shoeOf} from './shoes'
import {ankle, bareLeg, bucketHat, longSleeve, lowShoes, cropped, tuckedHem, measure, sewPieces, inShirt, skirt, snug, sock, trimBody, trimNeck, type Body} from './outfit'

export type Tailor = {
  lite: boolean; keep: <T extends {dispose(): void}>(d: T) => T
  mat: (key: string, src: THREE.Material, edit: (m: THREE.MeshStandardMaterial) => void) => THREE.Material
}
const TOP = /^tint_(top|trim|inner)$/, LEGS = /_clothes(_0)?$/
/** the mesh of what he wears over his clothes, and whether his short sleeves must be a garment of their own (his body came in long ones) */
export type Dressed = {worn: THREE.SkinnedMesh | null; shirt: boolean}
/** the kit's smooth white pair, by the name of its picture, and the rubber under the pair drawn on it */
export const PLAIN_PAIR = 'shoes05_diffuse', SOLE = '#a98d6c'
const SHORTS = new Set(['shorts', 'cargo-shorts', 'jean-shorts']), SKIRTS = new Set(['skirt', 'jean-skirt'])

export function createTailor(t: Tailor) {
  const bodies = new Map<string, Body | null>(), cuts = new Map<string, THREE.BufferGeometry | null>(), space = new THREE.Matrix4()
  const pieceMat = t.keep(new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: 0.86, side: THREE.DoubleSide})); pieceMat.name = 'outfit_pieces'; detail(pieceMat, t.lite, 'cloth')
  const plain = t.keep(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.88, side: THREE.DoubleSide})); plain.name = 'outfit_cloth'
  const tones = new Map<string, THREE.Color>(), tone = (hex: string) => { let c = tones.get(hex); if (!c) { c = new THREE.Color(hex); c.convertLinearToSRGB().lerp(new THREE.Color(1, 1, 1), 0.05).convertSRGBToLinear(); /* a bright red leaves the film tone map orange (coat.ts) */ redHeld(c); tones.set(hex, c) } return c }
  const once = (key: string, make: () => THREE.BufferGeometry | null) => { let g = cuts.get(key); if (g === undefined) { g = make(); if (g) t.keep(g); cuts.set(key, g) } return g }
  // the store's pictures: the cloth's own colour until each arrives, one texture for everybody who wears it
  const pics = new Map<string, THREE.Texture>()
  const pic = (url: string, hex: string): THREE.Texture => { let x = pics.get(url); if (x) return x
    const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); if (g) { g.fillStyle = hex; g.fillRect(0, 0, 4, 4) }
    x = t.keep(new THREE.Texture(c)); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.MirroredRepeatWrapping; x.anisotropy = t.lite ? 2 : 4; x.needsUpdate = true; pics.set(url, x); const made = x
    const im = new Image(); im.decoding = 'async'; im.onload = () => { made.dispose(); made.image = im; made.needsUpdate = true }; im.src = url; return x }
  /** the cloth of an outfit's top on any mesh of it */
  const topMat = (o: Outfit, src: THREE.Material, neck: number, inner: boolean, both = false, under?: number, arm?: number) => t.mat(`coat|${src.uuid}|${o.print ?? ''}|${both}|${inner ? 'in|' + o.top.b : [o.top.cut, o.top.a, o.top.b, o.top.c, o.top.no ?? ''].join('|')}|${neck.toFixed(3)}|${under?.toFixed(3) ?? ''}|${arm ?? ''}`, src, m => {
    if (both) m.side = THREE.DoubleSide
    detail(m, t.lite, 'cloth'); if (o.top.cut === 'biker' && !inner) m.roughness = 0.74 /* a worn hide: polished, it mirrored the road and read as a sheer jumper */; coat(m, {kind: 'top', cut: inner ? 'tee' : o.top.cut, a: inner ? o.top.b : o.top.a, b: o.top.b, c: o.top.c, no: inner ? undefined : o.top.no, neck, under, arm, inside: inner, ...(o.print ? {print: {body: pic(printFile(o.print, 'body'), o.top.a), arm: pic(printFile(o.print, 'arm'), o.top.a)}} : {})}) })
  const legMat = (o: Outfit, src: THREE.Material, knee: number, waist = 0, hip?: number) => t.mat(`leg|${src.uuid}|${o.bottom.cut}|${o.bottom.a}|${o.bottom.b}|${knee.toFixed(3)}|${waist.toFixed(3)}|${hip?.toFixed(3) ?? ''}`, src, m => { if (knee) m.side = THREE.DoubleSide; detail(m, t.lite, 'cloth'); coat(m, {kind: 'leg', cut: o.bottom.cut, a: o.bottom.a, b: o.bottom.b, knee, waist, hip}) })

  const hatMat = (id: string) => t.mat(`hat|${id}`, plain, m => { m.map = pic(printFile(id, 'body'), '#7d6d58'); m.side = THREE.DoubleSide; detail(m, t.lite, 'cloth') })

  /** where a skirt's waist lies on the top it is worn over (metres of a grown man, up from the hem) */
  const under = (B: Body, o: Outfit): number | undefined => SKIRTS.has(o.bottom.cut) ? (B.y.waist - 0.02 * B.k - B.frame.hem) / B.k : undefined

  /** @param who the body's own key (its sculpted shape); `head` his head bone, taken back to its own size while he is measured
   *  @param jersey the top is a garment of its own (jersey.ts): only the rest is dressed here
    */
  return {
    topMat, plain,
    /**
     * The kit's plain white pair (PLAIN_PAIR) is one smooth shape with no sole, no laces and no seam: in the street the boy
     * read as barefoot (seen in Athens, 30.12.2026). Whoever has no pair of his own chosen gets the tennis pair drawn on it.
     */
    shod(model: THREE.Object3D, who: string, height: number, a: string, b: string) {
      const inv = model.matrixWorld.clone().invert()
      model.traverse(n => { const m = n as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.geometry.getAttribute('aShoe')) return
        const src = m.material as THREE.MeshStandardMaterial; if (!src.name?.endsWith('_shoes') || src.map?.name !== PLAIN_PAIR) return
        m.renderOrder = AFTER; m.geometry = once(`${who}|shod|${m.geometry.uuid}`, () => shoeOf(m, height / 1.75, space.copy(inv).multiply(m.matrixWorld), 'court'))!
        m.material = t.mat(`shoe|${src.uuid}|court|${a}|${b}|${SOLE}`, src, c => { detail(c, t.lite, 'leather'); shoe(c, 'court', tone(a), tone(b), tone(SOLE)) }) })
    },
    frame: (who: string) => bodies.get(who)?.frame ?? null,
    under: (who: string, o: Outfit) => { const B = bodies.get(who); return B ? under(B, o) : undefined },
    dress(model: THREE.Object3D, who: string, height: number, o: Outfit, head: THREE.Object3D | undefined, jersey: boolean): Dressed {
      const hs = head?.scale.x ?? 1; if (head && hs !== 1) head.scale.setScalar(1); model.updateMatrixWorld(true)
      const inv = model.matrixWorld.clone().invert(), bones: THREE.Bone[] = []; model.traverse(n => { if ((n as THREE.Bone).isBone) bones.push(n as THREE.Bone) })
      let B = bodies.get(who); if (B === undefined) { B = measure(model, height / 1.75, bones.map(b => b.name), bones.map(b => inv.clone().multiply(b.matrixWorld))); bodies.set(who, B) }
      const meshes: THREE.SkinnedMesh[] = []; model.traverse(n => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(n as THREE.SkinnedMesh) })
      if (!B) { if (head && hs !== 1) head.scale.setScalar(hs); return {worn: null, shirt: false} }
      const on = (p: 'top' | 'bottom') => !o.only || !!o.parts?.[p]
      const body = B, whole = !!o.print || !!o.whole, shirt = !jersey && (whole && !/heavy/.test(who) || !whole && on('top') && !o.top.long && o.top.cut !== 'vest' && body.sleeve >= 0.8), skel = new THREE.Skeleton(bones, body.rest.map(m => m.clone().invert())), add = (g: THREE.BufferGeometry | null, m: THREE.Material, name: string) => { if (!g) return null; const sm = new THREE.SkinnedMesh(g, m); sm.name = name; sm.frustumCulled = false; sm.castShadow = sm.receiveShadow = !t.lite; sm.bind(skel, new THREE.Matrix4()); model.add(sm); return sm }
      const short = on('bottom') && SHORTS.has(o.bottom.cut) || body.short, skirted = on('bottom') && SKIRTS.has(o.bottom.cut), knee = short && !body.short ? body.y.knee / body.k + 0.035 : 0
      let legs = false, topSrc: THREE.Material | null = null, skin: THREE.Material | null = null
      for (const m of meshes) {
        const src = m.material as THREE.MeshStandardMaterial, nm = src.name, coated = (keyed = m.name) => once(`${who}|${keyed}|${m.geometry.uuid}`, () => coatOf(m, body.frame, space.copy(inv).multiply(m.matrixWorld)))!
        if (m.name === 'Body') skin = src
        if (nm.endsWith('_shoes') && o.shoe) { const s = o.shoe; m.renderOrder = AFTER; m.geometry = once(`${who}|shoe|${s.cut}|${m.geometry.uuid}`, () => shoeOf(m, body.k, space.copy(inv).multiply(m.matrixWorld), s.cut))!
          m.material = t.mat(`shoe|${src.uuid}|${s.cut}|${s.a}|${s.b}|${s.c}`, src, c => { detail(c, t.lite, 'leather'); shoe(c, s.cut, tone(s.a), tone(s.b), tone(s.c)) }); continue }
        const over1 = TOP.test(nm) || m.name.startsWith('Look_')
        if (o.only && !(over1 && (o.print || on('top')) || on('bottom') && LEGS.test(nm))) continue
        if (/^(Look_|KneeSocks)/.test(m.name)) { m.visible = false; continue }
        if (TOP.test(nm)) { topSrc ??= src; const long = !jersey && o.top.long && body.sleeve < 0.8; m.geometry = long ? once(`${who}|snug|${m.name}|${m.geometry.uuid}`, () => snug(coatOf(m, body.frame, space.copy(inv).multiply(m.matrixWorld)), body))! : coated(); m.material = topMat(o, src, (body.frame.neck - body.frame.hem) / body.k, nm === 'tint_inner', false, under(body, o), long ? 0.26 : undefined) }
        else if (LEGS.test(nm) || /_clothes2/.test(nm) && !body.short) { legs = true // (the heavy woman's trousers are her second garment; a girl's is a skirt)
          if (skirted) { m.visible = false; continue }
          m.geometry = once(`${who}|leg|${m.name}|${m.geometry.uuid}`, () => { const g = coatOf(m, body.frame, space.copy(inv).multiply(m.matrixWorld)), at = g.getAttribute('aCoat') as THREE.BufferAttribute; for (let i = 0; i < at.count; i++) { const x = at.getX(i) * body.k, y = at.getY(i) * body.k + body.frame.hem, l = body.legs[x >= 0 ? 0 : 1]!, low = y < l.b.y, a = low ? l.b : l.a, b = low ? l.c : l.b, f = Math.min(1.1, Math.max(0, (a.y - y) / (a.y - b.y))); at.setXYZW(i, x / body.k, y / body.k, (at.getZ(i) * body.k + body.frame.cz - a.z - (b.z - a.z) * f) / body.k, (Math.abs(x) - Math.abs(a.x + (b.x - a.x) * f)) / body.k) } return g })!
          m.material = legMat(o, src, knee, jersey || shirt ? body.y.hip / body.k + 0.03 : 0, body.y.hip / body.k); if (short) m.castShadow = false }
        else if (/_clothes2/.test(nm)) { m.geometry = coated(); m.material = legMat({...o, bottom: {cut: 'skirt', a: o.bottom.a, b: o.bottom.b}}, src, 0) } // a girl's own skirt, in the set's colour
        else if (nm.endsWith('_shoes') && o.shoes) m.material = t.mat(`shoes|${src.uuid}|${o.shoes}`, src, c => { detail(c, t.lite, 'leather'); const base = c.onBeforeCompile, key = c.customProgramCacheKey(), u = {shoeC: {value: tone(o.shoes!)}}; c.onBeforeCompile = (sh, r) => { base.call(c, sh, r); Object.assign(sh.uniforms, u); sh.fragmentShader = 'uniform vec3 shoeC;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float l = dot(diffuseColor.rgb, vec3(.3333)); diffuseColor.rgb = shoeC * clamp(.62 + l * 1.1, .6, 1.12); }') }; c.customProgramCacheKey = () => key + '-shoe' })
      }
      if (!jersey && topSrc && o.top.long && body.sleeve < 0.8) for (const s of [0, 1] as const) add(once(`${who}|sleeve|${s}`, () => longSleeve(body, s, t.lite)), topMat(o, plain, (body.frame.neck - body.frame.hem) / body.k, false, false, under(body, o)), 'outfit_sleeve')
      const stout = /heavy/.test(who) // (the heavy woman's trousers reach over her top's hem: and so does her skirt: there is nothing to fill)
      if (cropped(body) && topSrc && !jersey && !shirt && !stout) for (const m of meshes) if (m.name === 'Body') { const at = space.copy(inv).multiply(m.matrixWorld).clone(), h = new THREE.SkinnedMesh(once(`${who}|hem|${m.geometry.uuid}`, () => tuckedHem(m, body, at, coatOf(m, body.frame, at)))!, topMat(o, plain, (body.frame.neck - body.frame.hem) / body.k, false, false, under(body, o)))
        h.name = 'outfit_hem'; h.frustumCulled = false; h.receiveShadow = !t.lite; h.bind(m.skeleton, m.bindMatrix); h.position.copy(m.position); h.quaternion.copy(m.quaternion); h.scale.copy(m.scale); m.parent!.add(h) }
      const bare = legs && (short || skirted) && !!skin && (!body.bareLegs || jersey || shirt), sleeved = jersey || shirt && !whole || !on('top') && !o.print ? 0 : o.top.long && body.sleeve < 0.8 ? 0.93 : body.sleeve < 0.8 ? body.sleeve - 0.09 : shirt || o.top.cut === 'vest' ? 0 : Math.min(0.94, body.sleeve - 0.05) // a body that came in long sleeves has a shoulder under them too: it came through his jacket
      // under a skirt his own thigh, under long trousers everything over the ankle: no knee comes through the cloth
      const over = legs && skirted && body.bareLegs ? body.y.knee - 0.005 * body.k : legs && !skirted && !short ? 0.17 * body.k : Infinity
      if (bare || sleeved > 0.1 || over < Infinity) for (const m of meshes) if (m.name === 'Body') m.geometry = once(`${who}|body|${bare}|${over.toFixed(2)}|${sleeved.toFixed(2)}|${stout}|${m.geometry.uuid}`, () => trimBody(m, body, space.copy(inv).multiply(m.matrixWorld), {shins: bare, arm: sleeved, over, belly: stout && legs}))!
      if (!o.only && o.top.cut !== 'vest') for (const m of meshes) if (m.name === 'Head') m.geometry = once(`${who}|neck|${m.geometry.uuid}`, () => trimNeck(m, body, space.copy(inv).multiply(m.matrixWorld)))!
      if (bare && skin) for (const s of [0, 1] as const) { add(once(`${who}|shin|${s}|${short}`, () => bareLeg(body, s, t.lite, body.short ? 0.36 : short ? 0.43 : 0.47, short ? 0.875 : 1.02)), skin, 'outfit_leg'); if (short) add(once(`${who}|sock|${s}`, () => sock(body, s, t.lite)), topMat({...o, top: {...o.top, b: '#d9d5cb'}}, plain, 1, true), 'outfit_sock') }
      if (o.shoe && !skirted && (o.shoe.cut === 'ankle' || short && (o.shoe.cut === 'high' || o.shoe.cut === 'boot'))) for (const s of [0, 1] as const) add(once(`${who}|ankle|${s}|${o.shoe!.cut === 'ankle'}`, () => ankle(body, s, t.lite, o.shoe!.cut === 'ankle')), topMat({...o, top: {...o.top, b: o.shoe.cut === 'boot' ? o.shoe.b : o.shoe.a}}, plain, 1, true), 'outfit_ankle')
      if (legs && !skirted && (bare || !short)) for (const m of meshes) if (m.name === 'Shoes') m.geometry = once(`${who}|low|${short}|${m.geometry.uuid}`, () => lowShoes(m, body, space.copy(inv).multiply(m.matrixWorld), short ? 0.1 : 0.14))!
      if (legs && skirted) add(once(`${who}|skirt`, () => skirt(body, t.lite, 0, stout)), legMat(o, plain, 0), 'outfit_skirt')
      const p = add(once(`${who}|pieces|${o.top.cut}|${jersey || shirt}|${o.pieces.map(q => q.id + q.a + q.b + (q.id === 'newspaper' ? o.bottom.a : '')).join('|')}`, () => sewPieces(body, o, tone, t.lite, jersey || shirt, /father_heavy/.test(who) && !jersey && !shirt)), pieceMat, 'outfit_pieces')
      if (o.hatPrint) add(once(`${who}|bucket`, () => bucketHat(body)), hatMat(o.hatPrint), 'outfit_hat')
      if (head && hs !== 1) { head.scale.setScalar(hs); model.updateMatrixWorld(true) }
      return {worn: p, shirt}
    },
    /** what he wears over his shirt, sewn again on the shirt that is really on him (jersey.ts) */
    resew(who: string, worn: THREE.SkinnedMesh, o: Outfit, shirt: THREE.BufferGeometry): void { const B = bodies.get(who); if (!B) return
      const g = once(`${who}|pieces|on ${shirt.uuid}|${o.pieces.map(q => q.id + q.a + q.b + (q.id === 'newspaper' ? o.bottom.a : '')).join('|')}`, () => sewPieces(inShirt(B, shirt, B.bones), o, tone, t.lite)); if (g) worn.geometry = g },
    /** a garment that is not the body's own (the short-sleeved jersey under a plain cut): measured for its cloth */
    coated(key: string, m: THREE.SkinnedMesh, who: string, model: THREE.Object3D): THREE.BufferGeometry { const B = bodies.get(who); return B ? once(`${who}|worn|${key}`, () => coatOf(m, B.frame, space.copy(model.matrixWorld).invert().multiply(m.matrixWorld)))! : m.geometry },
  }
}
