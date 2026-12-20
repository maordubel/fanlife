import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {PILOTS, ownerRoute, gamePath} from '@/lib/life/lock/pilots'
import {isLifePath} from '@/lib/life/lock/paths'
import {takeEntry, putEntry} from '@/lib/life/entry'

describe('Private LIFE districts', () => {
  it('only launches a real pilot after an explicit selection', () => {
    expect([...PILOTS]).toEqual(['hapoel-tel-aviv', 'panathinaikos'])
    for (const id of PILOTS) {
      const city = JSON.parse(readFileSync('public/life/city/' + id + '.json', 'utf8'))
      expect(city.club).toBe(id)
      for (const key of ['streets', 'rooms', 'route']) expect(city[key].length).toBeGreaterThan(0)
      const u = new URL(gamePath(id), 'https://example.org')
      expect(isLifePath(u.pathname)).toBe(true)
      expect(ownerRoute(u.pathname, null, false)).toBe(false)
      expect(ownerRoute(u.pathname, u.searchParams.get('launch'), false)).toBe(true)
      expect(ownerRoute(u.pathname, null, true)).toBe(true)
    }
    for (const path of ['/qa/life-rush','/qa/life-opening','/life/voxel','/life/town/play.html','/clubs/celtic/life','/life/aek-athens','/telegram/panathinaikos/life']) {
      expect(ownerRoute(path, '1', true)).toBe(false)
    }
  })
  it('does not resume across a reload even when session storage survives', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
    const sessionStorage = {}
    const reload = () => Object.defineProperty(globalThis, 'window', {configurable: true, value: {sessionStorage}})
    try {
      reload()
      putEntry({club: PILOTS[0], go: 'continue'})
      reload()
      expect(takeEntry(PILOTS[0])).toBeNull()
    } finally {
      if (original) Object.defineProperty(globalThis, 'window', original)
      else Reflect.deleteProperty(globalThis, 'window')
    }
  })
})
