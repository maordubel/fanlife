import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
// @ts-expect-error a plain script, shared with the gate
import {judge, LIMITS} from '../scripts/qa/life-phone-limits.mjs'

const frame = (o: object = {}) => ({t: 1000, programs: 7, shapes: 7e6, pictures: 8e6, draws: 378, ...o})
const run = (o: object = {}) => ({frames: [frame()], reached: true, errors: [], held: 97, lost: null, wasLost: false, sorry: false, ...o})

describe('LIFE · an update that would crash a phone is refused (28.12.2026)', () => {
  it('the repaired street goes up, the street that crashed does not', () => {
    expect(judge(run())).toEqual([])
    expect(judge(run({frames: [frame({programs: 22}), frame({shapes: 39.3e6})]}))).toHaveLength(2)
  })
  it('refuses a street that never opens, a silent measurement, a full card, a page error and the crash page', () => {
    for (const bad of [{reached: false}, {frames: []}, {held: 191}, {errors: ['x']}, {sorry: true}, {frames: [frame({draws: 1129})]}, {wasLost: true}, {frames: [frame({pictures: 23e6})]}]) expect(judge(run(bad)).length, JSON.stringify(bad)).toBeGreaterThan(0)
    expect(judge(run({wasLost: true, lost: 5000}))).toEqual([]); expect(judge(run({wasLost: true, lost: 5000, held: 150}))).toHaveLength(1)
  })
  it('refuses an opening film that was not played, and one that fills the card beside the street', () => {
    expect(judge(run({filmDue: true, film: 27, filmHeld: 150}))).toEqual([]); expect(judge(run({filmDue: true, film: 0, filmHeld: null}))).toHaveLength(1); expect(judge(run({filmDue: true, film: 27, filmHeld: 220}))).toHaveLength(1)
  })
  it('the films he sees on the way are measured too: one that never opened, or was too much, refuses the update', () => {
    const five = ['won', 'packet', 'shirt', 'mood', 'day'].map(name => ({name, film: name, mb: 97, textures: 200}))
    expect(judge(run({films: five}))).toEqual([]); expect(judge(run({films: five.slice(1)}))).toHaveLength(1)
    expect(judge(run({films: five.map((f, i) => (i ? f : {...f, film: null}))}))).toHaveLength(1)
    expect(judge(run({films: five.slice(3, 4), asked: 1}))).toEqual([]); expect(judge(run({films: [], asked: 1}))).toHaveLength(1)
    expect(readFileSync('scripts/qa/life-phone-gate.mjs', 'utf8')).toContain("{name: 'hapoel-films', club: 'hapoel-tel-aviv', plays: true}")
  })
  it('what is new in a quarter is tried on the phone as well: walked up to, stroked, and the card taken under his hand', () => {
    const src = readFileSync('scripts/qa/life-phone-gate.mjs', 'utf8'); expect(src).toMatch(/stop: 'kypseli', dog: true\}/); expect(src).toMatch(/stop: 'kypseli', dog: true, lose: 'stroke'\}/)
  })
  it('the limits only go down, and the gate stands before every merge', () => {
    expect(LIMITS.programs).toBeLessThanOrEqual(14); expect(LIMITS.shapes).toBeLessThanOrEqual(11e6); expect(LIMITS.pictures).toBeLessThanOrEqual(16e6); expect(LIMITS.draws).toBeLessThanOrEqual(900); expect(LIMITS.held).toBeLessThanOrEqual(190)
    const ci = readFileSync('.github/workflows/ci.yml', 'utf8')
    // (its halves are all of it: nothing is left to a part that never runs)
    expect(ci.slice(ci.indexOf('\n  phone:'), ci.indexOf('\n  doctor:'))).toContain("part: ['1/2', '2/2']"); expect(readFileSync('scripts/qa/life-phone-gate.mjs', 'utf8')).toContain('i % parts === part - 1')
    expect(ci).toMatch(/run: npm run life:phone-gate/); expect(ci).toMatch(/needs: \[[^\]]*\bphone\b[^\]]*\]/)
    expect(ci.slice(ci.indexOf('\n  phone:'), ci.indexOf('\n  doctor:'))).not.toMatch(/continue-on-error|\n    if:/)
  })
  it('a card lost while a cut is being laid is rebuilt in portions, not in one frame', () => {
    const src = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    // a computer's cut asks how large each picture is seen before it is sent, and weighs what will really go (393 MB on the card where 380 is the limit)
    { const owes = src.slice(src.indexOf('const lensOwes ='), src.indexOf('const sendCut = async')); expect(owes).toContain('cold?.want(m)'); expect(owes).toContain('stream.due(t)')
      // (what the card would not take is asked for once: without it the street was held for hundreds of frames)
      expect(owes).toContain('!onCard(t) && !refused.has(t)'); expect(src).toContain('if (w && !onCard(t)) refused.add(t)'); expect(src).toMatch(/const forgetCard = .*refused = new WeakSet/) }
    for (const lays of ['const layNow = async', 'const sendCut = async']) expect(src.slice(src.indexOf(lays)).split('\n')[0], lays).toMatch(/const run = layRun = \+\+restRun; resting = true/)
    // … and lost a second time while the street is coming back (his phone lost it three times in one sitting, report 20261229105556)
    // (each piece of it: a card that comes home while the street is laid was empty; the last return opens the loading; the map keeps the street still)
    expect(src).toMatch(/const again = \(\) => \{ if \(restRun < 0\) return; emptied = true; forgetCard\(\)/); expect(src).toMatch(/if \(mine !== backs \|\| lostRest\) return; away = null/)
    expect(src).toMatch(/!lostRest && layRun !== restRun\) \{ done\(\); return \}/); expect(src).toMatch(/if \(on\) \{ resting = true;[^\n]+lostRest = false; return Promise/)
    expect(src).toMatch(/const run = layRun = \+\+restRun; void hush\(run\)\.then\(\(\) => comeBack\(run\)\)/); expect(src).toMatch(/const run = \+\+restRun; if \(!on\) layRun = run/)
    expect(src).toMatch(/if \(!resting \|\| lightRest \|\| layRun === restRun\) \{ \+\+restRun; lightRest = false; resting = lostRest = true \}/)
  })
  it('a second fall in a row leaves the card alone for half a minute: the third one closes the page (30.12.2026)', () => {
    const two = {wasLost: true, lost: 3000, again: 3000, loading: true, twice: true}
    expect(judge(run(two))).toEqual([]); expect(judge(run({...two, again: null}))).toHaveLength(1)
    expect(judge(run({...two, frames: [frame(), frame({t: 9000})]}))).toHaveLength(1); expect(judge(run({...two, frames: [frame(), frame({t: 36000})]}))).toEqual([])
    expect(readFileSync('scripts/qa/life-phone-gate.mjs', 'utf8')).toContain("{name: 'hapoel-card-twice', club: 'hapoel-tel-aviv', lose: 'twice'}")
  })
  it('plays once without the reader of the packed pictures, on the desk\'s own files, under the same limits (30.12.2026)', () => {
    const src = readFileSync('scripts/qa/life-phone-gate.mjs', 'utf8')
    expect(src).toContain("{name: 'hapoel-plain-pictures', club: 'hapoel-tel-aviv', plain: true}"); expect(src).toContain("if (plain) await p.route('**/life/lib/basis/**', r => r.abort())")
  })
  it('refuses a loading card that goes while the graphics card is away', () => {
    expect(judge(run({wasLost: true, lost: 1, held: 90, early: true}))).toHaveLength(1)
    expect(judge(run({wasLost: true, lost: 1, held: 90, early: false, loading: true}))).toHaveLength(0)
  })
})
