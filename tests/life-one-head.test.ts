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
  it('each of the four wears the shared head', () => {
    for (const f of ['BagScreen', 'Cupboard', 'AlbumScreen', 'NotebookScreen']) expect(fs.readFileSync(`components/clubs/life/hood/${f}.tsx`, 'utf8'), f).toContain('<ScreenHead')
  })
})
