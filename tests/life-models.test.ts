/**
 * LIFE · the one index of the 3D models (docs/rules/life-models-one-index.md): every GLB the game owns is on the list,
 * the list has nothing that is not there, the page and the data agree with the files, and what the mini-games ask for exists.
 */
import {describe, expect, it} from 'vitest'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {findModels, MODELS, modelById} from '@/lib/life/models'

const ROOT = 'public/life'
const walk = (d: string): string[] => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.glb') ? [path.relative(ROOT, path.join(d, e.name)).split(path.sep).join('/')] : []))
const files = (m: (typeof MODELS)[number]) => [m.file, m.phone, m.far, m.hi, m.hiPhone, m.farPhone].filter((x): x is string => !!x).map(x => x.replace(/^\/?(public\/)?life\//, ''))

describe('the index of the 3D models', () => {
  it('is what the files say (run `node scripts/life/models/index.mjs` after a model changes)', () => { expect(() => execFileSync('node', ['scripts/life/models/index.mjs', '--check'], {stdio: 'pipe'})).not.toThrow() }, 60_000)
  it('holds every file once and nothing that is not there', () => {
    const listed = MODELS.flatMap(files), disk = walk(ROOT)
    expect(disk.filter(f => !listed.includes(f))).toEqual([]); expect(listed.filter(f => !disk.includes(f))).toEqual([])
    expect(new Set(MODELS.map(m => m.id)).size).toBe(MODELS.length)
  })
  it('every row can be asked for by a word', () => { expect(MODELS.filter(m => !m.tags.length).map(m => m.id)).toEqual([]) })
  it('answers by word, year and club: never the wrong years, never another club’s own', () => {
    const buses = findModels({tag: 'bus', kind: 'vehicle', year: 1986}); expect(buses.length).toBeGreaterThan(0)
    for (const b of buses) expect((b.from ?? 0) <= 1986 && 1986 <= (b.to ?? 9999)).toBe(true)
    for (const m of findModels({club: 'panathinaikos'})) expect(m.club === null || m.club === 'panathinaikos').toBe(true)
    const t = findModels({tag: 'terrace'}); expect(t.map(x => x.tris)).toEqual([...t.map(x => x.tris)].sort((a, b) => a - b)); expect(modelById('games/gate')?.kind).toBe('ground')
  })
  it('what the mini-games’ stage loads by name is on the list', () => {
    const src = ['arena', 'set'].map(f => fs.readFileSync(`lib/life/rush-render/acts/${f}.ts`, 'utf8')).join('\n'), ids = new Set(MODELS.map(m => m.id))
    const named = [...src.matchAll(/put1\('([a-z0-9/-]*[a-z0-9])'[,)]/g)].map(m => m[1]!), sets = [...(src.match(/type SetId = ([^\n]+)/)?.[1] ?? '').matchAll(/'([a-z0-9-]+)'/g)].map(m => `games/${m[1]}`)
    expect(named.length).toBeGreaterThan(3); expect(sets.length).toBeGreaterThan(5)
    for (const id of [...named, ...sets]) expect([...ids].some(x => x === id || x.endsWith('/' + id)), id).toBe(true)
  })
})
