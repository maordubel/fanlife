import {readFileSync} from 'node:fs'
import {describe, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
// the shelf is asked with the album's door open; a closed door answers null (openWing)
vi.mock('@/lib/features-server', async o => ({...(await o<object>()), door: async () => ({open: true, preview: true})}))
import {clubShelf, menByRecord, menByShirt, menOfTheDay} from '@/lib/album/spot'
import edition from '@/content/generated/album-edition-1.json'

/** docs/rules/album-spots.md */
const wings = (edition as unknown as {wings: Record<string, {slot: number; record_id: string; kit: string | null; name: string}[]>}).wings
describe('THE ALBUM on other pages', () => {
  const pool = Array.from({length: 40}, (_, i) => i)
  it('five men a day: the same all day, others tomorrow, never one man twice', () => {
    const a = menOfTheDay(pool, 5, 'celtic:2026-12-24')
    expect(a).toEqual(menOfTheDay(pool, 5, 'celtic:2026-12-24'))
    expect(a).not.toEqual(menOfTheDay(pool, 5, 'celtic:2026-12-25'))
    expect(new Set(a).size).toBe(5)
  })
  it('a shelf holds five pressed men of its own club, in their numbers', async () => {
    const s = await clubShelf('celtic')
    expect(s!.items).toHaveLength(5)
    for (const i of s!.items) { expect(i.id.startsWith('celtic:')).toBe(true); expect(i.image).toMatch(/^\/album\/(stickers|roster)\/celtic\//) }
    expect(await clubShelf('no-such-club')).toBeNull()
  })
  it('a shirt names only the men whose sticker wears it, a record only its own man', async () => {
    const shirts = await menByShirt('celtic')
    for (const [url, men] of Object.entries(shirts!.men)) for (const m of men) expect(m.kit).toBe(url)
    const r = wings.celtic![3]!, one = await menByRecord('celtic', new Set([r.record_id]))
    expect(Object.values(one!.men).map(m => m.slot)).toEqual([r.slot])
  })
  it('no page draws a sticker of its own: the spot does, and a man not held is an empty frame', () => {
    const c = readFileSync('components/album/AlbumSpot.tsx', 'utf8')
    expect(c).toMatch(/open=\{mine\}/)
    for (const f of ['app/clubs/[slug]/page.tsx', 'app/clubs/[slug]/kit-archive/page.tsx', 'components/clubs/gates/archive/ArchiveSheet.tsx']) expect(readFileSync(f, 'utf8'), f).toMatch(/<AlbumSpot size=/)
  })
})
