import {describe, expect, it} from 'vitest'
import fs from 'node:fs'
import {lifeMen} from '@/lib/clubs/life/things'

/** rule life-one-head */
describe('LIFE · one head for every screen that is his', () => {
  it('Hapoel’s album is written in Hebrew: every man of it', () => {
    const he = JSON.parse(fs.readFileSync('lib/life/hood/i18n/archive.he.json', 'utf8')) as Record<string, string>
    const names = [...new Set(lifeMen('hapoel-tel-aviv').map(m => m.name))]
    expect(names.length).toBeGreaterThan(200)
    expect(names.filter(n => !/[\u05d0-\u05ea]/.test(he[`arc.${n}`] ?? '')).length).toBe(0)
  }, 120_000)
  it('every man of both clubs’ albums is written in Hebrew and in Greek', () => {
    for (const [l, own] of [['he', /[\u05d0-\u05ea]/], ['el', /[\u0370-\u03ff]/]] as const) {
      const t = JSON.parse(fs.readFileSync(`lib/life/hood/i18n/archive.${l}.json`, 'utf8')) as Record<string, string>
      for (const id of ['hapoel-tel-aviv', 'panathinaikos']) expect(lifeMen(id).map(m => m.name).filter(n => { const said = t[`arc.${n}`] ?? ''; return !own.test(said) || /[A-Za-z]/.test(said) }), `${id} ${l}`).toEqual([])
    }
  }, 120_000)
  it('a man a passer-by names is said in his language, never as the archive files him', () => {
    expect(fs.readFileSync('lib/life/hood/streetTalk.ts', 'utf8')).not.toMatch(/(player|other): \w+\.name\b/)
    expect(fs.readFileSync('components/clubs/life/hood/ClubBreak.tsx', 'utf8')).not.toMatch(/\}\{m\.name\}|m\?\.name/)
  })
  it('each of the four wears the shared head', () => {
    for (const f of ['BagScreen', 'Cupboard', 'AlbumScreen', 'NotebookScreen']) expect(fs.readFileSync(`components/clubs/life/hood/${f}.tsx`, 'utf8'), f).toContain('<ScreenHead')
  })
})
