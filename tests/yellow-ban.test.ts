import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { WORKER_HOST, YELLOW_BANNED_CLUB, yellowBanned } from '@/lib/brand/yellowBan'
import { clubTheme, forbiddenColor } from '@/lib/clubs/theme'

/**
 * Rule yellow-hapoel-only (owner, 1.12.2026 11:27): "חוק הבלי צהוב חל אך ורק על הפועל תל אביב".
 * One function answers WHO the no-yellow rule is for; every runtime check asks it with the club it draws for.
 */
describe('yellowBanned — the no-yellow rule is Hapoel Tel Aviv\'s only', () => {
  it('is true for Hapoel Tel Aviv: its club id, its pages\' host, THE WORKER\'s host, art, brand and shell', () => {
    expect(YELLOW_BANNED_CLUB).toBe('hapoel-tel-aviv')
    expect(yellowBanned('hapoel-tel-aviv')).toBe(true)
    expect(yellowBanned({ clubId: 'hapoel-tel-aviv' })).toBe(true)
    expect(yellowBanned({ host: WORKER_HOST })).toBe(true)
    expect(yellowBanned({ host: 'theworker.dubelteam.com:443' })).toBe(true)
    expect(yellowBanned({ host: 'THEWORKER.dubelteam.com' })).toBe(true)
    for (const surface of ['worker-art', 'worker-brand', 'worker-shell'] as const) expect(yellowBanned({ surface }), surface).toBe(true)
    // THE WORKER's host is Hapoel's whatever club a page names
    expect(yellowBanned({ clubId: null, host: WORKER_HOST })).toBe(true)
  })

  it('is false for every other club and for the hub with no club', () => {
    for (const id of ['aek-athens', 'olympiacos', 'panathinaikos', 'fenerbahce', 'partizan-belgrade', 'celtic', 'hapoel-petah-tikva', 'zrinjski-mostar'])
      expect(yellowBanned(id), id).toBe(false)
    expect(yellowBanned({ clubId: 'aek-athens' })).toBe(false)
    // a club-less hub page: the magazine, the home page, the shop, the legends hub
    expect(yellowBanned(null)).toBe(false)
    expect(yellowBanned(undefined)).toBe(false)
    expect(yellowBanned({})).toBe(false)
    expect(yellowBanned({ clubId: null, host: 'fanlife.dubelteam.com' })).toBe(false)
    // a near miss is not Hapoel
    expect(yellowBanned('hapoel-tel-aviv-b')).toBe(false)
    expect(yellowBanned({ host: 'evil-theworker.dubelteam.com.example' })).toBe(false)
  })

  it('leaves the club colour policies exactly as they were: Hapoel\'s legacy yellow rule stays, AEK keeps its yellow', () => {
    const hta = clubTheme({ id: 'hapoel-tel-aviv', primary: '#B02D10' }), aek = clubTheme({ id: 'aek-athens', primary: '#F3C613' })
    expect(forbiddenColor(hta, '#f2c500')).toBe(true)
    expect(forbiddenColor(aek, '#f2c500')).toBe(false)
  })

  it('the browser sweep knows THE WORKER\'s host as the function does, and only the club-less home page is let off', () => {
    const sweep = readFileSync(join(process.cwd(), 'scripts/brand/qa-sweep.mjs'), 'utf8')
    expect(sweep).toContain(`const WORKER_HOST = '${WORKER_HOST}'`)
    expect(sweep).toContain("const HUB_ROUTES = new Set(['/'])")
  })
})
