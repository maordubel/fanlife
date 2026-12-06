import {readFileSync, readdirSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {STREET_THINGS, mayShow, streetKit, eraGrade} from '@/lib/life/hood/era'
import {dressEra} from '@/lib/life/rush-render/era'
import {hoodLevel} from '@/lib/life/hood/level'

const YEARS = [1985, 1995, 2005, 2020]
const walk = (o: THREE.Object3D): string[] => { const out: string[] = []; o.traverse(x => { const e = x.userData.era; if (typeof e === 'string') out.push(e); else if (Array.isArray(e)) out.push(...e as string[]) }); return out }

describe('LIFE · the street\'s years (lib/life/hood/era.ts): nothing in the street before or after its time', () => {
  it('the kit of 1985, 1995, 2005 and 2020 holds only things of that year', () => {
    for (const y of YEARS) for (const id of streetKit(y).ids) { expect(STREET_THINGS[id], id).toBeDefined(); expect(mayShow(id, y), `${y}: ${id}`).toBe(true) }
  })
  it('the owner\'s examples: no e-scooter before about 2010, and an 80s bus is not a 2000s bus', () => {
    for (const y of [1985, 1995, 2005]) { expect(streetKit(y).ids).not.toContain('e-scooter'); expect(streetKit(y).parked).toBe('bicycle') }
    expect(streetKit(2020).parked).toBe('e-scooter')
    expect(streetKit(1985).bus).toBe('bus-80s'); expect(streetKit(1995).bus).toBe('bus-90s'); expect(streetKit(2005).bus).toBe('bus-00s'); expect(streetKit(2020).bus).toBe('bus-10s')
    expect(streetKit(1985).car).toBe('car-boxy'); expect(streetKit(2005).car).toBe('car-round')
    expect(streetKit(1985).ids).not.toContain('satellite-dish'); expect(streetKit(2020).ids).not.toContain('payphone')
    expect(streetKit(1985).acRate).toBeLessThan(streetKit(2005).acRate)
  })
  it('the era pass, built into a real scene for each year, places nothing outside its years', () => {
    for (const y of YEARS) {
      const level = hoodLevel({id: 'olympiacos', skin: {strings: {}}, cast: {}, born: y - 9} as never, 7)
      expect(level.hood!.year).toBe(y)
      const scene = new THREE.Scene(), kept: {dispose(): void}[] = []
      dressEra({scene, keep: <T extends {dispose(): void}>(x: T) => { kept.push(x); return x }, level, night: false, lite: false})
      const tags = walk(scene)
      expect(tags.length, String(y)).toBeGreaterThan(0)
      for (const id of tags) expect(mayShow(id, y), `${y}: ${id}`).toBe(true)
      kept.forEach(k => k.dispose())
    }
  })
  it('every era tag the renderer writes is a registry id, and the parked scooter is asked of the year', () => {
    const dir = 'lib/life/rush-render/look', files = [...readdirSync(dir).map(f => `${dir}/${f}`), 'lib/life/rush-render/era.ts'].filter(f => f.endsWith('.ts'))
    for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/userData\.era = '([a-z0-9-]+)'/g)) expect(STREET_THINGS[m[1]!], `${f}: ${m[1]}`).toBeDefined()
    for (const m of readFileSync('lib/life/rush-render/era.ts', 'utf8').matchAll(/tag\([^;]*?'([a-z0-9-]+)'\)/g)) expect(STREET_THINGS[m[1]!], m[1]).toBeDefined()
    const dusk = readFileSync(`${dir}/dusk.ts`, 'utf8')
    expect(dusk).toMatch(/kit\.parked === 'e-scooter' \? scooterGeometry\(\) : bicycleGeometry\(\)/)
  })
  it('the grade of the years: the 80s warmer, softer and fuller in colour than the 2010s (measured off THE WORKER\'s plates)', () => {
    expect(eraGrade(1985).warm).toBeGreaterThan(eraGrade(2020).warm); expect(eraGrade(1985).sat).toBeGreaterThan(eraGrade(2020).sat); expect(eraGrade(1985).con).toBeLessThan(1)
  })
})
