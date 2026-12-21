/**
 * LIFE · the entry probe, browser side (owner's report, Panathinaikos 21.12.2026: "the entry flickers and takes a long
 * time to load"). Bundled by scripts/life/city/entry-probe.mjs. Draws the real district with the game's own
 * `dressDistrict`, then the full city with `dressWideCity`, on a running frame loop, and records what an entry costs:
 * the longest main-thread task and the longest frame gap while the city comes in, when the facades' pictures and the
 * full city arrive, how the full city appears (a jump from nothing to all in one frame, or a fade), and how many shader
 * programs were built in frames that were on screen. Not the whole stage: no people, rooms, HUD or story.
 */
import * as THREE from 'three'
import type {District} from '@/lib/life/hood/district/build'
import type {Rect} from '@/lib/life/rush/level'
import {centred} from '@/lib/life/hood/district/level'
import {prepareFronts} from '@/lib/life/hood/district/footprints'
import {dressDistrict} from '@/lib/life/rush-render/look/district'
import {dressWideCity} from '@/lib/life/rush-render/look/wideCity'
import {bannedColour} from '@/lib/life/rush-render/colour'

type Opts = {/** draw no full city (the district's own cost, to compare) */ noWide?: boolean; club: string; town: 'tlv' | 'ath' | 'other'; year: number; lite: boolean; w: number; h: number; ms: number; policy: {hue: [number, number]; minSaturation: number; minValue: number}[]; rivals: string[]}
declare global { interface Window { __probe: {run(o: Opts): Promise<unknown>} } }

function seeded(s: number) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

window.__probe = {
  async run(o) {
    const longs: number[] = []
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) longs.push(Math.round(e.duration)) }).observe({type: 'longtask', buffered: false}) } catch { /* no long tasks API */ }
    const d = centred(await (await fetch(`/life/city/${o.club}.json`)).json() as District)
    const lots: Rect[] = d.rooms.map(r => ({x0: r.at.x - 6, x1: r.at.x + 6, z0: r.at.z - 6, z1: r.at.z + 6}))
    prepareFronts(d, lots)
    const renderer = new THREE.WebGLRenderer({antialias: false}); renderer.setSize(o.w, o.h); renderer.setPixelRatio(1)
    document.body.appendChild(renderer.domElement)
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#bcd3e6'); scene.fog = new THREE.FogExp2(scene.background, 0.0016)
    scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x4a4036, 1.1)); const sun = new THREE.DirectionalLight(0xfff1dc, 2.2); sun.position.set(120, 200, 80); scene.add(sun)
    const cam = new THREE.PerspectiveCamera(56, o.w / o.h, 0.3, 2200)
    const b = d.bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
    cam.position.set(cx, 60, b.z1 + 90); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld()
    const keep = <T extends {dispose(): void}>(x: T) => x
    const tex = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); tex.needsUpdate = true
    const t0 = performance.now()
    const dress = dressDistrict({scene, district: d, lots, night: false, lite: o.lite, keep, rnd: seeded(0xc17),
      roadMat: new THREE.MeshStandardMaterial({map: tex, roughness: 0.4}), paveMat: new THREE.MeshStandardMaterial({map: tex, roughness: 0.8}), facadeTex: tex,
      plaster: ['#e8dcc4', '#d9cbb0', '#efe6d4', '#cdbfa6'], banned: h => bannedColour(h, {policy: o.policy, rivals: o.rivals}), year: o.year, town: o.town})
    const buildMs = Math.round(performance.now() - t0)
    // the same compile the stage hands it (stage.ts compileSafe, without its traps' handling)
    const prepare = (obj: THREE.Object3D) => renderer.compileAsync(obj, cam, scene).then(() => undefined, () => undefined)
    renderer.render(scene, cam) // the first frame: everything there now compiles here
    const programs0 = (renderer.info.programs ?? []).length, start = performance.now()
    const wc = o.noWide ? {probe: () => null, dispose: () => undefined} : dressWideCity({group: dress.group, district: d, lite: o.lite, banned: () => false, prepare} as Parameters<typeof dressWideCity>[0])
    // the loop draws nothing (software GL's own frames would hide the build's cost): its gaps are the main thread blocked
    // by the build; the picture is drawn once when the full city is first shown (programs built then were built on screen)
    let facadeAt: number | null = null, wideAt: number | null = null, wideJump = false, compiledOnScreen = 0, maxGap = 0, frames = 0, last = performance.now(), firstWideOpacity: number | null = null, gaps50 = 0, facadeCompiles = 0, onScreenNames: string[] = []
    const gapList: [number, number][] = []
    await new Promise<void>(done => {
      const loop = () => {
        const now = performance.now(), gap = now - last; maxGap = Math.max(maxGap, gap); if (gap > 50) { gaps50++; gapList.push([Math.round(now - start - gap), Math.round(gap)]) } last = now; frames++
        if (facadeAt === null && dress.group.children.some(c => c.name.startsWith('district-facade-'))) {
          // the facades are the district's, not the city's: their programs are counted apart (in the game the stage's warmNew builds them hidden)
          facadeAt = Math.round(now - start); const before = (renderer.info.programs ?? []).length; renderer.render(scene, cam); facadeCompiles = (renderer.info.programs ?? []).length - before; last = performance.now()
        }
        const wide = dress.group.children.find(c => c.name === 'wide-city') as THREE.Mesh | undefined
        if (wide && wide.layers.isEnabled(0) && wideAt === null) {
          wideAt = Math.round(now - start); const m = wide.material as THREE.Material; firstWideOpacity = m.transparent ? m.opacity : 1; wideJump = firstWideOpacity > 0.5
          const before = (renderer.info.programs ?? []).length; renderer.render(scene, cam); const fresh = (renderer.info.programs ?? []).slice(before) as unknown as {name: string}[]; compiledOnScreen = fresh.length; onScreenNames = fresh.map(p => p.name)
          last = performance.now()
        }
        if (now - start < o.ms) requestAnimationFrame(loop); else done()
      }
      requestAnimationFrame(loop)
    })
    const probe = wc.probe()
    wc.dispose(); dress.dispose()
    return {buildMs, programsFirst: programs0, facadeAt, wideAt, wideAppears: wideAt === null ? 'never' : wideJump ? 'jump' : 'fade', firstWideOpacity, compiledOnScreen, onScreenNames, facadeCompiles, gaps: gapList.sort((a, b) => b[1] - a[1]).slice(0, 6),
      longTasks: longs.length, longestTask: Math.max(0, ...longs), maxFrameGap: Math.round(maxGap), gapsOver50ms: gaps50, frames, wide: probe}
  },
}
