/**
 * LIFE · CINE — the film player's picture. Its own renderer, scene and camera (the street's stage sleeps while a film
 * plays): the place (`ground.ts`), the crowd (`crowd.ts`), the match (`players.ts`) and the film's people — THE SAME
 * skinned bodies and looks as the street (`human/human.ts`, `hood/looks.ts`): the boy at his age, his father, his
 * friend. `frame(t)` reads the film at second t (`hood/cine/timeline.ts`) and draws it; seeking is free, so a test or
 * a contact sheet can ask any second.
 */
import {clubCloth} from '../colour'
import {createCloths} from '../../../kit/worn/cloth'
import type {Print} from '../../../kit/worn/paint'
import type {WornKit} from '../../../kit/worn/record'
import * as THREE from 'three'
import {capFor, onPhone, pictureCap, sendAt, sendUnder} from '../look/diet'
import {ceilingFor, pictureStream} from '../look/stream'
import {gpuHurt} from '../look/sharp'
import {createTroupe, humanOf, humanPoint, type HumanOptions, type Troupe} from '../human/human'
import {pose, makeFigure, kitTexture, HAIR, PANTS, SKIN_TONES, TOPS, type Pose} from '../figure'
import {lookIndex, type CastId, type LookRow} from '../human/kit'
import {heroBody} from '../human/age'
import {createStreetOutfits, type Worn} from '../streetOutfits'
import {IN_HAND} from '../../wardrobe/types'
import {wearerOf} from '../../wardrobe/pick'
import {loadKitBook} from '../../../kit/worn/book'
import {seedOf} from '@/lib/life/hood/streetWear'
import {lookFor} from '@/lib/life/hood/looks'
import {picturesHere} from '../human/pictures'
import {storyLook} from '../human/storyLook'
import {decadeOfYear} from '@/lib/life/prices'
import {groundSpec} from '@/lib/life/hood/cine/place'
import {frameAt, type Frame, type ActorNow} from '@/lib/life/hood/cine/timeline'
import {cineMatch} from '@/lib/life/hood/cine/films'
import type {ActorId, CastRow, CineFilm} from '@/lib/life/hood/cine/types'
import type {KitLook} from '@/lib/life/hood/kitWear'
import {buildGround} from './ground'
import {buildCrowd} from './crowd'
import {buildPlayers} from './players'

export type CineOpts = {
  canvas: HTMLCanvasElement; film: CineFilm; lite: boolean
  /** the club's two colours (through the colour policy) and the supporters' palette */
  colours: {p: string; s: string}; ours: string[]; theirs: string[]
  /** the film's people's tops and trousers, already through the colour policy (`hood/cine/dress.ts`) */
  people?: {tops: readonly string[]; pants: readonly string[]}
  /** the club's colour policy: with it the film's people are dressed from the wardrobe, for the film's own year */
  banned?: (hex: string) => boolean
  /** the two sides' kits of the night (ours from the kit archive, theirs a plain change kit) */
  kits: [KitLook, KitLook]
  /** words painted in the world from the club's own data: the ground's name over the gate, his end's name */
  signs: {ground: string | null; end: string | null}
  club: string; year: number | null
  /** what he has on: the shirt (its colour, and its record in the kit book) */
  heroTop?: {top: string; trim?: string; worn?: WornKit; print?: Print | null} | null
}
export type CineView = {ready: Promise<void>; frame(t: number, dt: number, draw?: boolean): Frame; stats(): {calls: number; tris: number; people: number}; resize(w: number, h: number): void; dispose(): void}

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const DUSK = {bg: '#46405a', fog: '#5a4d5c', fogD: 0.0075, hemiSky: '#9a94b4', hemiGround: '#3a3028', hemi: 1.1, key: '#ffb488', keyI: 1.5, fill: 0.5}
const NIGHT = {bg: '#0a0e17', fog: '#141b28', fogD: 0.0042, hemiSky: '#3a4a6c', hemiGround: '#1c2016', hemi: 0.85, key: '#fff4e6', keyI: 2.6, fill: 1.3}

export function createCine(o: CineOpts): CineView {
  // the film opens over a city that is still on the card, with its own people uploaded a second time: on a phone it is always
  // the light film, its pictures cut to a phone's size (look/diet.ts), and it gives everything back the moment it ends
  // (measured 22.12.2026: the opening on High held 950 MB, and what the film took stayed after it)
  const phone = onPhone(), {canvas, film} = o, lite = o.lite || phone, picCap = pictureCap(phone, gpuHurt()), cut = new WeakSet<object>()
  const own: {dispose(): void}[] = []
  const keep = <T extends {dispose(): void}>(x: T) => { own.push(x); return x }
  const renderer = new THREE.WebGLRenderer({canvas, antialias: !lite, powerPreference: 'high-performance'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.75))
  const stream = pictureStream({onCard: t => !!(renderer.properties.get(t) as {__webglTexture?: unknown}).__webglTexture, init: t => renderer.initTexture(t), initAt: (t, side) => sendAt(t, side, () => renderer.initTexture(t)), cap: t => capFor(t, picCap), ceiling: ceilingFor(phone, phone)}); let planAt = 0
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.info.autoReset = false
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 600)
  scene.fog = new THREE.FogExp2(NIGHT.fog, NIGHT.fogD)
  const hemi = new THREE.HemisphereLight(NIGHT.hemiSky, NIGHT.hemiGround, NIGHT.hemi), key = new THREE.DirectionalLight(NIGHT.key, NIGHT.keyI), fill = new THREE.DirectionalLight('#cfd8ff', NIGHT.fill)
  key.position.set(40, 60, 50); fill.position.set(-50, 45, -40); scene.add(hemi, key, fill, key.target, fill.target)
  const spec = groundSpec(film.ground, o.year), rnd = rng(7)
  const people = new Map<ActorId, THREE.Object3D>()
  // nobody of the crowd stands where the film's people stand at any moment of it
  const clear = film.shots.flatMap(s => Object.values(s.acts).flatMap(a => a!.path.map(p => ({x: p[1], z: p[2], r: 1.0}))))
  // nor where the lens stands, nor between the lens and whoever it is close on (the crowd is round them, never over the lens)
  { const ms0 = cineMatch(film); let at = 0
    for (const s of film.shots) { for (const k of [0, 0.25, 0.5, 0.75, 1]) { const f = frameAt(film, ms0, at + Math.min(k * s.dur, s.dur - 1e-3)), [ex, , ez] = f.cam.eye, [lx, , lz] = f.cam.look, d = Math.hypot(lx - ex, lz - ez)
      clear.push({x: ex, z: ez, r: 2.0}); if (d < 9) for (const u of [0.3, 0.55, 0.8]) clear.push({x: ex + (lx - ex) * u, z: ez + (lz - ez) * u, r: 0.8}) } at += s.dur } }
  // another club's ground (the away end, a final's bowl) carries no name: nothing of ours is painted on it
  const ground = buildGround({spec, keep, colours: o.colours, signs: spec.kind === 'home' ? o.signs : {ground: null, end: null}, lite, rnd})
  const crowd = buildCrowd({spec, keep, ours: o.ours, theirs: o.theirs, scarf: [o.colours.p, o.colours.s], lite, rnd, farTheirs: spec.farTheirs || film.id === 'derby', flares: film.flares, clear}, {color: new THREE.Color(NIGHT.fog), density: NIGHT.fogD})
  const players = buildPlayers({keep, kits: o.kits, keeper: ['#3a3f4c', '#2a2d34']})
  scene.add(ground.group, crowd.group, players.group)
  const ms = cineMatch(film)

  /* the film's own people: the troupe's skinned bodies, dressed in their looks */
  const troupe: Troupe = createTroupe({max: 8, lite, ownFaces: true, year: () => o.year, cloth: hx => clubCloth(hx, o.colours.p, o.banned ?? (() => false))})
  scene.add(troupe.shadows)
  const fallback = (top: string, child: boolean, scale: number) => () => makeFigure({primary: top, secondary: o.colours.s, trim: o.colours.s, pattern: 'plain'}, keep(kitTexture({primary: top, secondary: o.colours.s, trim: o.colours.s, pattern: 'plain'})), {child, scale, noBlob: true})
  const scarf = {p: o.colours.p, s: o.colours.s}
  const cloths = keep(createCloths({lite})), worn = o.heroTop?.worn ?? null, shirt = worn ? cloths.of(worn, o.heroTop?.print) : null
  /** everybody but the player wears what the street wears that year (lib/life/wardrobe); a film has its own props, so their hands are empty */
  const asks = new Map<THREE.Object3D, CastRow>()
  const wear = (row: CastRow, w: Worn | null): Partial<HumanOptions> => {
    if (!w?.outfit || row.coat && !w.outfit.top.long) return {scarf: row.scarf ? scarf : null}
    const f = w.outfit, pieces = f.pieces.filter(p => !IN_HAND.has(p.id) && !(row.scarf && /^(scarf|neckerchief|mask|lanyard|camera|whistle|headphones|chest|sling)/.test(p.id)))
    return {...w, outfit: {...f, pieces, scarf: false, key: f.key + '|film'}, scarf: row.scarf || f.scarf ? scarf : null}
  }
  const outfits = o.banned ? createStreetOutfits({club: o.club, p: o.colours.p, s: o.colours.s, lite: true, banned: o.banned, year: () => o.year, match: () => true, put: (fig, w) => { const h = humanOf(fig), row = asks.get(fig); if (h && row) troupe.recast(fig, h.cast, wear(row, w)) }}) : null
  if (outfits) own.push(outfits)
  const make = (row: CastRow, i: number): THREE.Object3D => {
    const b = heroBody(row.age), grey = row.age >= 55
    const cast: CastId = row.role === 'father' ? (row.age >= 72 ? 'grandfather' : 'father') : row.role === 'stranger' ? (i % 2 ? 'father_heavy' : 'father') : b.cast
    const height = row.role === 'father' ? (row.age >= 72 ? 1.74 : 1.8) : row.role === 'stranger' ? 1.76 : b.height
    // the people's colours only through the club's policy (`o.people`); without it, the palette's six neutral greys
    const tops = o.people?.tops.length ? o.people.tops : TOPS.slice(0, 6), pantsL = o.people?.pants.length ? o.people.pants : PANTS.slice(0, 5)
    const top = row.id === 'hero' ? (o.heroTop?.top ?? '#7b8088') : row.coat ? '#2f3442' : row.role === 'father' ? tops[0]! : row.role === 'friend' || row.role === 'child' ? o.colours.p : tops[(i * 3) % tops.length]!
    const ask = !outfits || row.id === 'hero' ? null : row.role === 'father' ? {who: 'dad', age: row.age, seed: 1, fits: 'man' as const, fan: true} : row.role === 'friend' ? {who: 'mate', age: row.age, seed: 1, fits: 'man' as const, fan: true}
      : {seed: seedOf(i, film.id.length, 0x51e), fits: wearerOf({child: b.child && row.role !== 'stranger', grey: /^grand/.test(cast), teen: cast === 'teen'}), fan: true}
    const worn1 = ask ? outfits!.of(ask) : null
    const f = troupe.make(cast, {top, height, child: b.child && row.role !== 'father' && row.role !== 'stranger', scarf: row.scarf ? scarf : null, rank: row.id === 'hero' || row.id === 'dad' ? 0 : 1, hair: grey ? HAIR[4] : HAIR[i % HAIR.length], pants: pantsL[i % pantsL.length], skin: SKIN_TONES[(i * 2) % SKIN_TONES.length], noBlob: false,
      ...(row.id === 'hero' && shirt && worn ? {jersey: {neck: worn.neck, tex: shirt}, kitKey: worn.id} : {}), trim: row.id === 'hero' ? o.heroTop?.trim : undefined, ...(ask ? wear(row, worn1) : {})}, fallback(top, b.child, b.child ? b.height / 1.5 : 1))
    if (ask) { asks.set(f, row); outfits!.on(f, ask, worn1) }
    scene.add(f); return f
  }
  film.cast.forEach((row, i) => people.set(row.id, make(row, i)))
  const decade = o.year ? decadeOfYear(o.year) : null
  const looks = lookIndex().then((ix: LookRow[]) => {
    for (const row of film.cast) {
      const f = people.get(row.id); if (!f) continue
      const role = row.role === 'hero' ? 'hero' : row.role === 'father' ? 'father' : row.role === 'friend' ? 'friend' : null
      if (!role) continue
      // Ofir grows up as Ofir, as in the street
      const look = (role === 'friend' ? storyLook('mate', row.age, o.club, ix) : null) ?? lookFor(ix, {role, club: o.club, decade, age: row.age})
      if (look) troupe.wear(f, look)
    }
  }).catch(() => undefined)

  // the archive's shirts of that year, once the book is here: on before the first picture
  const shirts = outfits ? loadKitBook(o.club).then(() => { for (let i = asks.size; i > 0; i--) outfits.tick(() => true) }, () => undefined) : Promise.resolve()

  /* the props a gesture holds: a transistor radio, a rolled programme */
  const radio = new THREE.Mesh(keep(new THREE.BoxGeometry(0.16, 0.1, 0.05)), keep(new THREE.MeshStandardMaterial({color: '#2b2622', roughness: 0.6}))), prog = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 8)), keep(new THREE.MeshStandardMaterial({color: '#e8e2d4', roughness: 0.9})))
  radio.visible = prog.visible = false; scene.add(radio, prog)

  /* the sky: a dome graded from the horizon up, one per hour */
  const skyTex = (top: string, mid: string, low: string) => { const c = document.createElement('canvas'); c.width = 2; c.height = 128; const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, top); gr.addColorStop(0.62, mid); gr.addColorStop(1, low); g.fillStyle = gr; g.fillRect(0, 0, 2, 128); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t }
  const skyDusk = keep(new THREE.MeshBasicMaterial({map: skyTex('#2a2f52', '#7b5f7c', '#e0946a'), side: THREE.BackSide, fog: false, depthWrite: false}))
  const skyNight = keep(new THREE.MeshBasicMaterial({map: skyTex('#03050b', '#0c1322', '#273350'), side: THREE.BackSide, fog: false, depthWrite: false}))
  const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(480, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2 + 0.1)), skyNight); sky.renderOrder = -1; scene.add(sky)

  let lightNow: 'dusk' | 'night' | null = null
  const setLight = (l: 'dusk' | 'night') => {
    if (l === lightNow) return; lightNow = l
    const L = l === 'dusk' ? DUSK : NIGHT
    scene.background = new THREE.Color(L.bg); (scene.fog as THREE.FogExp2).color.set(L.fog); (scene.fog as THREE.FogExp2).density = L.fogD
    hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = L.hemi; key.color.set(L.key); key.intensity = L.keyI; fill.intensity = L.fill
    if (l === 'dusk') key.position.set(-80, 18, 30); else key.position.set(40, 60, 50)
    sky.material = l === 'dusk' ? skyDusk : skyNight; ground.light(l === 'night')
  }

  /* what each gesture is as a body's pose (figure.ts → Pose; the skinned body plays the captured clips) */
  const v1 = new THREE.Vector3()
  const toPose = (a: ActorNow, all: ActorNow[], t: number): Pose => {
    const p: Pose = {speed: a.speed, mood: a.mood, joy: a.mood === 'laugh' ? 1 : a.mood === 'smile' || a.mood === 'proud' ? 0.6 : 0.3, gaze: !!a.eyes}
    const fx = Math.sin(a.face), fz = Math.cos(a.face), rx = Math.cos(a.face), rz = -Math.sin(a.face)
    if (a.on && a.gest !== 'lifted' && a.gest !== 'hugged') { p.ride = true; p.speed = 0; if (a.gest === 'arms') { p.gesture = 'cheer'; p.celebrate = true } else if (a.gest === 'look') p.lookDown = -0.5; else if (a.gest === 'down') p.lookDown = 0.55; return p }
    switch (a.gest) {
      case 'carry': p.gesture = 'carryKid'; break
      case 'lifted': p.celebrate = true; p.joy = 1; break
      case 'hugged': case 'hug': p.gesture = 'hug'; break
      case 'hold': p.gesture = 'hold'; break
      case 'held': p.gesture = 'held'; break
      case 'arms': p.celebrate = true; p.joy = 1; break
      case 'scarf': p.scarfUp = true; p.joy = 1; break
      case 'point': p.gesture = 'point'; break
      case 'down': p.lookDown = 0.6; break
      case 'look': p.lookDown = -0.45; break
      case 'bend': p.bend = 0.8; p.lookDown = 0.6; { const sw = Math.sin(t * 5) * 0.18; p.reach = {x: a.x + fx * 0.45 + rx * sw, y: a.y + 0.12, z: a.z + fz * 0.45 + rz * sw}; p.kneel = 0.9 } break
      case 'clap': { const s = 0.06 + Math.abs(Math.sin(t * 6)) * 0.12, h = a.y + 1.25; p.reach = {x: a.x + fx * 0.35 - rx * s, y: h, z: a.z + fz * 0.35 - rz * s}; p.reachL = {x: a.x + fx * 0.35 + rx * s, y: h, z: a.z + fz * 0.35 + rz * s} } break
      case 'radio': p.reach = {x: a.x - rx * 0.2 + fx * 0.05, y: a.y + 1.6, z: a.z - rz * 0.2 + fz * 0.05}; p.lookDown = 0.1; break
      case 'programme': p.reach = {x: a.x + fx * 0.2 - rx * 0.2, y: a.y + 2.05, z: a.z + fz * 0.2 - rz * 0.2}; break
      case 'lift': { const kid = all.find(x => x.on === a.id); if (kid) { p.reach = {x: kid.x - rx * 0.14, y: kid.y + 0.62, z: kid.z - rz * 0.14}; p.reachL = {x: kid.x + rx * 0.14, y: kid.y + 0.62, z: kid.z + rz * 0.14} } p.celebrate = !kid; p.joy = 1 } break
      case 'shoulder': { const other = all.filter(x => x.id !== a.id && !x.on).sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0]; if (other) { const h = humanPoint(people.get(other.id), 'shoulderL', v1); p.reach = h ? {x: h.x, y: h.y, z: h.z} : {x: other.x, y: other.y + 1.4, z: other.z}; p.gesture = 'shoulder' } } break
      default: break
    }
    return p
  }

  let prevShot = -1, calls = 0, tris = 0
  const ready = Promise.all([crowd.ready, looks, shirts])
    // no film opens on the plain figure that stands in for a body still on its way; a body that never comes does not hold it
    .then(() => Promise.race([troupe.dressing(), new Promise<void>(r => setTimeout(r, 4000))]))
    .then(() => picturesHere(4000))
  function frame(t: number, dt: number, draw = true): Frame {
    const f = frameAt(film, ms, t, prevShot); prevShot = f.shot
    setLight(f.light)
    cam.position.set(f.cam.eye[0], f.cam.eye[1], f.cam.eye[2]); cam.lookAt(f.cam.look[0], f.cam.look[1], f.cam.look[2])
    if (cam.fov !== f.cam.fov) { cam.fov = f.cam.fov; cam.updateProjectionMatrix() }
    players.update(f.match)
    if (f.match) ground.net(f.match.net.k, f.match.net.y, f.match.net.z); else ground.net(0, 0, 0)
    const street = f.cam.eye[0] > 84.5
    crowd.update({t, cam: cam.position, ours: f.crowd.ours, theirs: f.crowd.theirs, since: f.crowd.since, street, light: f.light === 'dusk' ? 0.85 : 0.75})
    // the film's people: whoever the shot casts stands where it says; everyone else is off the picture
    const here = new Set(f.actors.map(a => a.id))
    for (const [id, fig] of people) fig.visible = here.has(id)
    radio.visible = prog.visible = false
    // a scarf given in the film is not there before its second (the first match: Dad puts it on at the ground)
    for (const row of film.cast) if (row.scarfAt !== undefined) { const fig = people.get(row.id), sc = (fig?.userData as {scarf?: THREE.Object3D[]} | undefined)?.scarf; sc?.forEach(o => { o.visible = t >= row.scarfAt! }) }
    for (const a of f.actors) {
      const fig = people.get(a.id); if (!fig) continue
      fig.position.set(a.x, a.y, a.z)
      if (f.cut) fig.rotation.y = a.face; else { let d = a.face - fig.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); fig.rotation.y += d * Math.min(1, dt * 8) }
      const p = toPose(a, f.actors, t)
      pose(fig, p, t, f.cut ? 0 : dt)
      if (a.gest === 'radio' && p.reach) { radio.visible = true; radio.position.set(p.reach.x, p.reach.y, p.reach.z); radio.rotation.y = a.face }
      if (a.gest === 'programme' && p.reach) { prog.visible = true; prog.position.set(p.reach.x, p.reach.y + 0.1, p.reach.z) }
    }
    troupe.update(cam.position)
    if (!draw) return f
    sendUnder(scene, cut, t => { try { stream.put(t) } catch { /* drawn on first use instead */ } })
    { const now = performance.now() / 1000; if (now > planAt) { planAt = now + 0.5; stream.plan(now) } stream.step(now, 3) }
    renderer.info.reset(); renderer.render(scene, cam); calls = renderer.info.render.calls; tris = renderer.info.render.triangles
    return f
  }
  return {
    ready, frame,
    stats: () => ({calls, tris, people: crowd.count()}),
    resize(w, h) { renderer.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix() },
    dispose() { troupe.dispose(); for (const d of own) d.dispose(); renderer.dispose(); try { renderer.forceContextLoss() } catch { /* already closed */ } },
  }
}
