/**
 * LIFE · the look — THE STREET'S PAPER (lib/life/hood/boards.ts says where it hangs, lib/life/hood/bills.ts what it is,
 * look/billPaint.ts how it is drawn).
 *
 * The owner's fourth note (30.11.2026): the bills were hidden by the lamp posts and all showed the crest. Now the whole street's
 * paper is ONE instanced mesh of single-sided quads (two triangles each, one draw call) over ONE atlas texture painted on a
 * canvas at load: the town's own sheets (cinema, concert, circus, market, lottery, sale, notice, rent) in its script and its
 * decade's print, and at most one bill in five of the club's (this season's shirt, a sticker he found), the crest once on the
 * kiosk. The atlas is painted a few cells a frame and each club picture is pasted when it arrives: a cell not yet painted is
 * transparent and the alpha test leaves the wall bare there; nothing is waited for. The paper keeps a little light of its own
 * at dusk (emissive from the picture itself, faded by day with the rest, `daylight.ts`). The old per-post frames are gone: two
 * meshes a post (about 86 draws) became one.
 */
import * as THREE from 'three'
import type {Level} from '../../rush/level'
import {BILL, billSpots, type BillFront, type BillSpot} from '@/lib/life/hood/boards'
import {assignSlots, billsFor, eraOf, hashSeed, kindOfVariant, TOWN_SCRIPT, VARIANTS, type BillPlan} from '@/lib/life/hood/bills'
import type {LifeTown} from '@/lib/life/flowArtSpec'
import {paintTown, pasteClub} from './billPaint'

export type Boards = {
  /** the club's pictures now pasted up (the order `boardsFor` gives) and its crest file, which only the kiosk wears */
  show(urls: readonly string[], crest?: string | null): void
  /** the building fronts the street now has (the paper hangs on their party walls) */
  fronts(list: readonly BillFront[]): void
  /** what already stands on the kerb (trees, bins, stops): the paper keeps clear of them */
  blockers(list: readonly {x: number; z: number; r: number}[]): void
  /** the town and the year he is living: its script and its decade's paper */
  paper(o: {town: LifeTown; year: number | null}): void
  readonly count: number
  /** QA probe: spots laid, instances drawn, atlas cells filled, and the first three spots */
  probe(): {spots: number; drawn: number; filled: number; kinds: Record<'party' | 'hoarding' | 'post' | 'board' | 'kiosk', number>; first: {x: number; y: number; z: number; face: string; kind: string}[]}
  dispose(): void
}

export function dressBoards(o: {scene: THREE.Scene; level: Level; lite: boolean; banned?: (hex: string) => boolean; town?: LifeTown; year?: number | null}): Boards {
  const {scene, level, lite} = o, max = lite ? BILL.lite : BILL.max
  const CW = lite ? 192 : 256, CH = lite ? 264 : 352, COLS = lite ? 5 : 8, ROWS = lite ? 4 : 5, AW = CW * COLS, AH = CH * ROWS
  const CLUB = lite ? 8 : 12
  const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH
  const g = cv.getContext('2d')!
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = lite ? 2 : 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter
  const geo = new THREE.PlaneGeometry(1, 1), cellAttr = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); cellAttr.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aCell', cellAttr)
  // a dark frame round the bills that are objects (a post's frame, an A-board), so they read as things and not as stains
  const frameAttr = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); geo.setAttribute('aFrame', frameAttr)
  const mat = new THREE.MeshStandardMaterial({map: tex, roughness: 0.92, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.55, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})
  const uAtlas = {value: new THREE.Vector4(CW / AW, CH / AH, 0, 0)}
  mat.onBeforeCompile = sh => {
    sh.uniforms.uAtlas = uAtlas
    sh.vertexShader = 'attribute vec2 aCell;\nattribute float aFrame;\nvarying vec2 vQ;\nvarying float vF;\nuniform vec4 uAtlas;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvQ = uv; vF = aFrame;\n#ifdef USE_MAP\nvMapUv = uv * uAtlas.xy + aCell;\n#endif')
    sh.fragmentShader = 'varying vec2 vQ;\nvarying float vF;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif (vF > 0.5) { vec2 d = min(vQ, 1.0 - vQ); if (min(d.x, d.y * 0.72) < 0.035) diffuseColor = vec4(0.09, 0.1, 0.12, 1.0); }')
    // (the emissive is the picture's own colour, not a flat white: so the paper glows as itself)
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;')
  }
  mat.customProgramCacheKey = () => 'life-bills-atlas'
  const mesh = new THREE.InstancedMesh(geo, mat, max); mesh.name = 'bills'; mesh.count = 0; mesh.frustumCulled = false; scene.add(mesh)

  const cellUV = (c: number): [number, number] => { const col = c % COLS, row = Math.floor(c / COLS); return [col * CW / AW, 1 - (row + 1) * CH / AH] }
  const inCell = (c: number, f: () => void) => { const col = c % COLS, row = Math.floor(c / COLS); g.save(); g.translate(col * CW, row * CH); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); f(); g.restore() }

  let fronts: readonly BillFront[] = [], blockers: readonly {x: number; z: number; r: number}[] = [], urls: readonly string[] = [], crest: string | null = null
  let town: LifeTown = o.town ?? 'eur', year: number | null = o.year ?? null, gone = false
  let spots: BillSpot[] = [], plan: BillPlan[] = [], cells: number[] = []
  const clubCell = new Map<string, number>(), clubDone = new Set<string>(), loaded = new Set<string>(), failed = new Set<string>()
  const painted = new Set<number>()
  let paperKey = ''
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3()

  const ban = o.banned ?? (() => false)
  // the town's paper needs no download: every sheet a bill uses is painted at once, so no bill is ever blank
  const paintVariant = (v: number, seed: number) => inCell(CLUB + v, () => paintTown(g, CW, CH, {kind: kindOfVariant(seed, v), seed: hashSeed(seed, 1000 + v), era: eraOf(year), script: TOWN_SCRIPT[town], banned: ban}))

  const loadClub = (u: string) => {
    if (clubDone.has(u) || failed.has(u) || typeof Image === 'undefined') return
    clubDone.add(u)
    const img = new Image(); img.decoding = 'async'
    // (until it arrives its bill wears the town's paper; then the street is laid again with the picture on it)
    img.onload = () => { if (gone) return; const c = clubCell.get(u); if (c === undefined) return; inCell(c, () => pasteClub(g, CW, CH, img, c)); loaded.add(u); tex.needsUpdate = true; lay() }
    img.onerror = () => { failed.add(u) }
    img.src = u
  }

  function lay() {
    spots = billSpots(level, {fronts, blockers, lite, seed: 0})
    plan = billsFor({spots, urls, crest, seed: hashSeed(level.seed, year ?? 0), lite})
    const key = `${town}|${eraOf(year)}|${year ?? ''}`
    if (key !== paperKey) { paperKey = key; painted.clear() }
    const slots = assignSlots(plan, {clubCap: CLUB, variants: lite ? VARIANTS.lite : VARIANTS.high, club: clubCell, loaded})
    cells = slots.cells
    const seed = hashSeed(level.seed, year ?? 0); let fresh = false
    for (const v of slots.variants) if (!painted.has(v)) { painted.add(v); paintVariant(v, seed); fresh = true }
    plan.forEach(p => { if (p.what === 'club') loadClub(p.url) })
    spots.forEach((s, i) => {
      const [u, v] = cellUV(cells[i]!); cellAttr.setXY(i, u, v); frameAttr.setX(i, s.kind === 'post' || s.kind === 'board' ? 1 : 0)
      q.setFromEuler(e.set(0, Math.atan2(s.nx, s.nz), s.tilt, 'YZX'))
      mesh.setMatrixAt(i, m4.compose(p3.set(s.x, s.y, s.z), q, s3.set(s.w, s.h, 1)))
    })
    mesh.count = spots.length; mesh.instanceMatrix.needsUpdate = true; cellAttr.needsUpdate = true; frameAttr.needsUpdate = true
    if (fresh) tex.needsUpdate = true
  }

  lay()
  return {
    show(u, c = null) { urls = u; crest = c; lay() },
    fronts(l) { fronts = l; lay() },
    blockers(l) { blockers = l; lay() },
    paper(p) { town = p.town; year = p.year; lay() },
    get count() { return mesh.count },
    // (filled: the bills whose cell holds paper: a town sheet once painted, a club picture once pasted)
    probe: () => ({kinds: spots.reduce((k, b) => { k[b.kind]++; return k }, {party: 0, hoarding: 0, post: 0, board: 0, kiosk: 0}), spots: spots.length, drawn: mesh.count, filled: cells.filter(c => c >= CLUB ? painted.has(c - CLUB) : [...clubCell].some(([u, k]) => k === c && loaded.has(u))).length, first: spots.slice(0, 3).map(s => ({x: s.x, y: s.y, z: s.z, face: `${s.nx},${s.nz}`, kind: s.kind}))}),
    dispose() { gone = true; scene.remove(mesh); geo.dispose(); mat.dispose(); tex.dispose(); mesh.dispose() },
  }
}
