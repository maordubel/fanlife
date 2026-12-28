import { describe, expect, it } from 'vitest'
import { loadClubBase } from '@/lib/clubs/resolver'
import { clubKitIndex } from '@/lib/clubs/kit-index'

// 23.12.2026: the picture was hidden because its cut-out had lost the collar. 28.12.2026: whole again, so it is shown again.
describe('Hapoel 2026/27 away shirt', () => {
  it('is shown by its photograph in the club’s shirt index', async () => {
    const pack = await loadClubBase('hapoel-tel-aviv')
    const row = clubKitIndex(pack!.data).byId.get('hapoel-tel-aviv:hta-fka-496704')
    expect(row?.photo?.split('?')[0]).toBe('/kits/fka-2026-27-away.webp')
  }, 120_000)
})
