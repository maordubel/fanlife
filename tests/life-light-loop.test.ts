/** LIFE · what the card is handed when the street opens (29.12.2026): the lamps as one loop, a face in half floats, and a
 *  computer that gets its programs by the handful */
import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {asLoop, lampsInOneLoop, LOOP} from '@/lib/life/rush-render/look/lightLoop'
import {half, halves, lighten, lightFaces} from '@/lib/life/rush-render/look/morphCard'

const files = (d: string): string[] => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : [] })
const back = (h: number) => THREE.DataUtils.fromHalfFloat(h)

describe('the lamps are one loop', () => {
  it('fits the three that is installed, and a second time changes nothing', () => {
    lampsInOneLoop()
    const now = THREE.ShaderChunk.lights_fragment_begin
    expect(now).toContain(LOOP)
    expect(now).not.toMatch(/unroll_loop_start\s*for \( int i = 0; i < NUM_POINT_LIGHTS/)
    expect(asLoop(now)).toBe(now)
    // the sun and the spot stay as three writes them: there is one of each
    expect(now).toContain('NUM_DIR_LIGHTS')
  })
  it('says so when three writes its lamps another way', () => { expect(() => asLoop('for ( int i = 0; ; ) {}')).toThrow() })
  it('no small lamp of the game casts a shadow picture: the loop has no room for one', () => {
    for (const f of files('lib/life')) { const s = readFileSync(f, 'utf8')
      for (const [, name] of s.matchAll(/(?:const|let)\s+(\w+)\s*=\s*(?:keep\()?new THREE\.PointLight\(/g)) expect(s, `${f}: ${name}`).not.toMatch(new RegExp(`\\b${name}\\.castShadow\\s*=\\s*true`)) }
  })
})

describe('a face in half floats', () => {
  it('holds a point to a few hundredths of a millimetre', () => {
    for (const v of [0, 1, -1, 0.05, -0.0312, 0.0007, 1.8, -0.00002, 6e-8]) expect(Math.abs(back(half(v)) - v), String(v)).toBeLessThan(Math.max(3e-8, Math.abs(v) / 2000))
    expect(back(half(1e9))).toBe(65504)
    expect([...halves(new Float32Array([0, 1]))]).toEqual([0, 0x3c00])
  })
  it('reads the floats when the card asks, and lets them go once they are there', () => {
    const raw = new Float32Array(8), t = new THREE.DataArrayTexture(raw as never, 2, 1, 1); t.type = THREE.FloatType
    expect(lighten(t)).toBe(true)
    raw[4] = 0.5 // three fills it after it has made it
    const data = (t.image as unknown as {data: Uint16Array | null}).data!
    expect(data).toBeInstanceOf(Uint16Array); expect(back(data[4]!)).toBe(0.5); expect(t.type).toBe(THREE.HalfFloatType)
    const sent = t.onUpdate as unknown as (x: THREE.Texture) => void; sent(t)
    expect((t.image as unknown as {data: unknown}).data).toBeNull()
  })
  it('leaves every other array of pictures as it is', () => {
    lightFaces()
    const t = new THREE.DataArrayTexture(new Uint8Array(4) as never, 1, 1, 1); t.needsUpdate = true
    expect(t.type).toBe(THREE.UnsignedByteType); expect(t.version).toBeGreaterThan(0)
    const m = new THREE.DataArrayTexture(new Float32Array(4) as never, 1, 1, 1); m.type = THREE.FloatType; m.needsUpdate = true
    expect(m.type).toBe(THREE.HalfFloatType); expect(m.version).toBeGreaterThan(0)
  })
})

describe('a computer opens like a phone does', () => {
  const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
  it('never sends the whole town to its compiler in one breath, and never waits for it without an end', () => {
    expect(s).toContain('const states = onHand || deskHood ? []')
    expect(+/DESK_COMPILE_MS = ([\d_]+)/.exec(s)![1]!.replace('_', '')).toBeLessThanOrEqual(20_000)
    expect(s).toMatch(/if \(deskHood\) void joinLater\(await spreadCompile\(/)
  })
  it('its first picture goes to the card in portions behind the loading', () => { expect(s).toMatch(/deskHood && first && !away[\s\S]{0,200}lay\.lay\(null/) })
  it('on a phone what people wear goes up in portions as well, never all of it in the frame that first draws them', () => {
    expect(s).toMatch(/worn = crowdOwes\(\) \+ \(body > BODIES \? body : 0\); n \+= worn\s+(?:\/\/[^\n]+\s+)*if \(n > BREATH && \(jump \|\| \(\(view\.film \|\| view\.arena\) && \(worn > BREATH/)
    expect(s).toMatch(/while \(wornDue\.length\)[\s\S]{0,200}PORTION\.bytes/)
  })
  it('in his own street the picture never stands still for somebody or something new: it steps in when it is ready (30.12.2026)', () => {
    expect(s).toMatch(/if \(quiet\) newcomers\(\); else/)
    const f = s.slice(s.indexOf('const newcomers ='), s.indexOf('const settled = new WeakSet')); expect(f).toContain('PORTION.bytes'); expect(f).toContain('wornPrograms(r) : compileSafe(r, cam, scene)'); expect(f).not.toContain('layNow')
    // whoever stepped out of a picture is back right after it
    // (the last one out is the first one back: stepped out twice, he gets his own layers again and not none)
    expect(s).toMatch(/composer\.render\(\); const b[^\n]+\n(?:\s+\}\n)?\s+stepBack\(\)\n/); expect(s).toMatch(/stepBack = \(\) => \{ for \(let i = stepped\.length; i--;\)/)
  })
  it('a cut that falls while the street is being laid is cut to when it is back, never drifted to (31.12.2026)', () => {
    expect(s).toContain('if (resting && view.film?.cut) cutOwed = `${view.film.id}:${view.film.shot}`')
    expect(s).toMatch(/cutOwed === `\$\{view\.film\.id\}:\$\{view\.film\.shot\}`\) view = \{\.\.\.view, film: \{\.\.\.view\.film, cut: true\}\}/)
  })
  it('nothing is drawn on first use on a phone, wherever it came from: the last look sends a portion and the rest steps out (30.12.2026)', () => {
    expect(s).toMatch(/if \(picCap && warmOn && !warming && !resting\) lastLook\(\)\n\s+\{ const a = performance\.now\(\); composer\.render\(\)/)
    const f = s.slice(s.indexOf('const lastLook ='), s.indexOf('const DESK_BREATH')); expect(f).toContain('if (w && sent && sent + w > PORTION.bytes) { left = true; stepOut(m); continue }'); expect(f).toContain('if (who && (who === hero || who.parent === hero || (lastIn.get(who) ?? -9) >= looks - 1)) { lastIn.set(who, looks); sent += w;') /* (who is in the picture, never in parts: hair and eyes without a face) */
    // (and who comes into it comes whole, so much a picture: a cut to another street brought 17.8 MB of people and shops in one frame, 31.12.2026)
    expect(f).toContain('if (c.w && sent && sent + c.w > TOGETHER) { left = true; who.traverse(stepOut); continue }'); expect(f).toContain('let sent = frameSent'); expect(s).toContain('bytes: quiet ? PORTION.bytes : TOGETHER'); expect(s).toContain('for (const o of mayWait(wait, troupe?.roots() ?? [])) stepOut(o)')
    // (and the picture that ends a laying is one as well)
    expect(s).toMatch(/i < 8 && lastLook\(\); i\+\+\) \{ stepBack\(\); await pause\(\)/)
  })
  it('a phone builds what is in reach first, on an empty card, and waits for the card only when something new was built (30.12.2026)', () => {
    const w = s.slice(s.indexOf('const warmUp = async')); expect(w.indexOf('await firstPrograms(k => onProgress?.(0.5 * k)')).toBeGreaterThan(0)
    expect(w.indexOf('await firstPrograms(')).toBeLessThan(w.indexOf('upload(uniq[i]!)'))
    expect(readFileSync('lib/life/rush-render/birthLive.ts', 'utf8')).toMatch(/if \(built\(\) === had\) \{ await d\.frame\(\); continue \}/)
  })
})
