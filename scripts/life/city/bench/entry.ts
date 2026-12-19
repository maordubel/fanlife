/**
 * LIFE · the city bench, browser side. Bundled by scripts/life/city/bench.mjs (esbuild) and opened in headless Chromium:
 * draws the real district with the game's own `dressDistrict` (same code as the stage's city branch), from a set of
 * viewpoints along the walk, and reports build time, draw calls, triangles and programs per view.
 * Not the whole stage: no people, rooms, HUD or story. It answers "how does the city look and how heavy is it" in seconds.
 */
import {dressStand} from '@/lib/life/rush-render/look/stand'
import {mountGate} from '@/lib/life/rush-render/look/gateExterior'
import {standPlan, standHeight} from '@/lib/life/hood/places/stand'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import * as THREE from 'three'
import type {District} from '@/lib/life/hood/district/build'
import type {Rect} from '@/lib/life/rush/level'
import {centred} from '@/lib/life/hood/district/level'
import {prepareFronts} from '@/lib/life/hood/district/footprints'
import {cityGlowTexture, dressDistrict} from '@/lib/life/rush-render/look/district'
import {standWide} from '@/lib/life/rush-render/look/wideCity'
import {loadWide} from '@/lib/life/hood/district/wide'
import {bannedColour} from '@/lib/life/rush-render/colour'

type View = {name: string; x: number; y: number; z: number; tx: number; ty: number; tz: number}
type Opts = {walk:{x:number;z:number}[]; club: string; town: 'tlv' | 'ath' | 'other'; year: number; night: boolean; lite: boolean; w: number; h: number; policy: {hue: [number, number]; minSaturation: number; minValue: number}[]; rivals: string[]}

declare global { interface Window { __bench: {run(o: Opts): Promise<unknown>; shot(i: number): Promise<{view: string; stats: unknown}>; done?: boolean} } }

function seeded(s: number) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
function noise(c: string): THREE.Texture {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')!
  g.fillStyle = c; g.fillRect(0, 0, 64, 64); const r = seeded(7)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 64, r() * 64, 1, 1) }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t
}

/** viewpoints: the home door, every third route point, each room's door, a high look over the whole district */
function views(d: District): View[] {
  const out: View[] = [], eye = 1.7
  const at = (name: string, p: {x: number; z: number}, q: {x: number; z: number}) => {
    const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1
    out.push({name, x: p.x - dx / L * 6, y: eye + 2.2, z: p.z - dz / L * 6, tx: p.x + dx / L * 20, ty: eye, tz: p.z + dz / L * 20})
  }
  const route = d.route ?? []
  for (let i = 0; i + 1 < route.length; i += Math.max(1, Math.floor(route.length / 6))) at(`route-${i}`, route[i]!, route[Math.min(route.length - 1, i + 4)]!)
  for (const r of d.rooms) at(`door-${r.id}`, {x: r.door.x + r.face.x * 9, z: r.door.z + r.face.z * 9}, r.door)
  const b = d.bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
  out.push({name: 'over', x: cx, y: 260, z: b.z1 + 120, tx: cx, ty: 0, tz: cz})
  return out
}

let updateStand: ((v:View,i:number)=>void)|undefined
let renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, list: View[] = []

window.__bench = {
  async run(o) {
    const raw = await (await fetch(`/life/city/${o.club}.json`)).json() as District
    const d = centred(raw)
    // Room directions are vectors. Preserve their unshifted components.
    d.rooms.forEach((r,i)=>{r.face=raw.rooms[i]!.face})
    const door=d.rooms.find(r=>r.id==='ground')!.door
    const plan=standPlan(door.z)
    const lots: Rect[] = d.rooms.map(r => ({x0: r.at.x - 6, x1: r.at.x + 6, z0: r.at.z - 6, z1: r.at.z + 6}))
    lots.push({x0:plan.pitch.x0-12,x1:plan.pitch.x1+12,z0:plan.far.z0-plan.far.rows*plan.far.depth-6,z1:plan.wallZ+2})
    prepareFronts(d, lots)
    renderer = new THREE.WebGLRenderer({antialias: !o.lite, preserveDrawingBuffer: true})
    renderer.setSize(o.w, o.h); renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.shadowMap.enabled = !o.lite
    document.body.appendChild(renderer.domElement)
    scene = new THREE.Scene(); scene.background = new THREE.Color(o.night ? '#0b1020' : '#bcd3e6'); scene.fog = new THREE.FogExp2(scene.background, 0.0026)
    scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x4a4036, o.night ? 0.35 : 1.1))
    const sun = new THREE.DirectionalLight(0xfff1dc, o.night ? 0.1 : 2.2); sun.position.set(120, 200, 80); sun.castShadow = !o.lite; scene.add(sun)
    camera = new THREE.PerspectiveCamera(55, o.w / o.h, 0.3, 2200)
    const keep = <T extends {dispose(): void}>(x: T) => x
    const t0 = performance.now()
    const dress = dressDistrict({scene, glowTex:keep(cityGlowTexture()), district: d, lots, night: o.night, lite: o.lite, keep, rnd: seeded(0xc17),
      roadMat: new THREE.MeshStandardMaterial({map: noise('#4a4c50'), roughness: 0.4, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2}),
      paveMat: new THREE.MeshStandardMaterial({map: noise('#b9b2a5'), roughness: 0.8}), facadeTex: noise('#ffffff'),
      plaster: ['#e8dcc4', '#d9cbb0', '#efe6d4', '#cdbfa6'], banned: h => bannedColour(h, {policy: o.policy, rivals: o.rivals}),
      year: o.year, town: o.town})
    const build = performance.now() - t0
    // the whole real city past the district (rule life-full-city), as the stage stands it up once the street is open
    const wide = await loadWide(o.club); const wideStats = wide ? standWide({group: dress.group, district: d, lite: o.lite, banned: h => bannedColour(h, {policy: o.policy, rivals: o.rivals})}, wide) : null
    dress.update(0)
    list = views(d).filter(v=>v.name!=='door-ground' && !v.name.startsWith('route-'))
    const ath=o.town==='ath'
    const std=(color:THREE.ColorRepresentation,options:THREE.MeshStandardMaterialParameters={})=>new THREE.MeshStandardMaterial({color,...options})
    const skin={p:ath?'#14643f':'#a9222e',s:'#f2eee4',initials:ath?'PAO':'HTA'} as VoxelSkin
    mountGate(scene,plan,plan.wallZ,new THREE.BoxGeometry(),keep,std,skin.p,o.club)
    const stand=dressStand({scene,plan,skin,keep,lite:o.lite,night:o.night,rnd:seeded(88),std,floor:m=>m,
      pilotClub:o.club,calendar:()=>o.year,banned:h=>bannedColour(h,{policy:o.policy,rivals:o.rivals})})
    const shell=dress.group.getObjectByName('district-stadium-exterior')
    updateStand=(v,i)=>{
      const inside=v.z<plan.wallZ && Math.abs(v.x)<3 && v.z>plan.pitch.z1
      if(shell)shell.visible=!inside
      dress.group.visible=!inside || (v.tz>v.z && v.z>plan.walkway.z0)
      stand.update(i*.25,.35,v.z,{x:v.x,y:v.y-1.7,z:v.z})
    }
    const offset=raw.rooms.find(r=>r.id==='ground')!.door.x
    const path=o.walk.map(p=>new THREE.Vector3(p.x-offset,0,p.z))
    const line=new THREE.CurvePath<THREE.Vector3>()
    for(let i=1;i<path.length;i++)line.add(new THREE.LineCurve3(path[i-1]!,path[i]!))
    const len=line.getLength()
    const samples:View[]=[]
    for(let metres=0;metres<len-1;metres+=len-metres>55?18:3){
      const p=line.getPoint(metres/len),q=line.getPoint(Math.min(1,(metres+8)/len))
      samples.push({name:'walk-'+Math.round(metres),x:p.x,y:1.72+(standHeight(plan,p.x,p.z)??0),z:p.z,tx:q.x,ty:1.51+(standHeight(plan,q.x,q.z)??0),tz:q.z})
    }
    samples.push({name:'stand',x:0,y:1.7+(standHeight(plan,0,door.z-31)??0),z:door.z-31,tx:0,ty:plan.pitch.y+2,tz:plan.pitch.z1-28})
    list.unshift(...samples)
    await new Promise(r => setTimeout(r, 1500)) // textures arrive
    return {build: Math.round(build), views: list.map(v => v.name), buildings: d.buildings.length, streets: d.streets.length, wide: wideStats && {buildings: wideStats.buildings, triangles: wideStats.triangles, ground: wideStats.ground}}
  },
  async shot(i) {
    const v = list[i]!; updateStand?.(v,i)
    const fog = scene.fog as THREE.FogExp2; fog.density = v.name === 'over' ? 0.0006 : 0.0026
    camera.position.set(v.x, v.y, v.z); camera.lookAt(v.tx, v.ty, v.tz); camera.updateMatrixWorld()
    renderer.info.reset(); renderer.info.autoReset = false
    const t0 = performance.now(); renderer.render(scene, camera); const first = performance.now() - t0
    if(v.name.startsWith('walk-'))return {view:v.name,stats:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}}
    renderer.info.reset()
    const t1 = performance.now(); for (let k = 0; k < 5; k++) renderer.render(scene, camera); const avg = (performance.now() - t1) / 5
    const r = renderer.info.render
    return {view: v.name, stats: {calls: Math.round(r.calls / 5), triangles: Math.round(r.triangles / 5), programs: renderer.info.programs?.length ?? 0, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, firstMs: Math.round(first), submitMs: Math.round(avg * 10) / 10}}
  },
}
