import {readFileSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {loadClub} from '@/lib/clubs/resolver'
import {clubWardrobe} from '@/lib/clubs/kit-wardrobe'
import {kitFor} from '@/lib/clubs/rumble-kit'
import {lifeBorn} from '@/lib/clubs/life/great'
import {lifeMen, squadFaces} from '@/lib/clubs/life/things'
import {decadesOf} from '@/lib/life/hood/printings'
import {PILOTS} from '@/lib/life/lock/pilots'

/**
 * `node --require ./scripts/master/server-only.cjs --import tsx scripts/album/decades.ts` — LIFE (owner, 27.12.2026: "a player who
 * appears in several years needs a different sticker for each decade"). Writes the press list of `scripts/album/decades.py`:
 * every man whose seasons, inside the years a life is lived, cross from one decade to the next, once for each decade, in the
 * club's measured shirt nearest those years (rule club-shirt-only). A man of one decade keeps THE ALBUM's own sticker.
 */
type Row = {slot?: number; name: string; from?: number; to?: number; pos?: string[]; kit?: string | null; file?: string; eid?: string; code?: string; club?: string}
const ROOT = process.cwd(), gen = (f: string) => JSON.parse(readFileSync(path.join(ROOT, 'content/generated', f), 'utf8'))
async function main() {
  const wings = gen('album-edition-1.json').wings as Record<string, Row[]>, ledger = gen('album-stickers.json').stickers as Record<string, Row>, out = []
  for (const club of PILOTS) {
    const data = (await loadClub(club))?.data, w = data ? clubWardrobe(data) : null, born = lifeBorn(club); if (!w || born === null) continue
    for (const c of lifeMen(club, false)) {
      const slot = /^[^:]+:(\d+)$/.exec(c.id)?.[1], row = slot ? {...wings[club]!.find(r => r.slot === +slot)!, file: ledger[`${club}:${slot}`]?.file} : squadFaces(club).get(`${club}:${c.id.split(':p:')[1]}`) as unknown as Row
      const ds = decadesOf(c, born); if (ds.length < 2 || !row?.file) continue
      for (const d of ds) {
        const from = Math.max(c.from, d), to = Math.min(c.to, d + 9), worn = kitFor({fromYear: from, toYear: to}, 'us', w, {keeper: (row.pos ?? []).includes('GK')})
        out.push({id: `${c.id}@${d}`, club, decade: d, name: c.name, slot: Number(c.code.split('–')[1]), from, to, pos: row.pos ?? [], was: {file: row.file, kit: row.kit ?? null, from: c.from, to: c.to}, kit: worn.source === 'archive' && worn.kit.svg ? worn.kit.svg : row.kit ?? w.classic?.home ?? null, file: `/album/decades/${club}/${path.basename(row.file, '.webp')}-${d}.webp`})
      }
    }
  }
  writeFileSync(path.join(ROOT, 'content/generated/album-decade-list.json'), JSON.stringify({prints: out}, null, 1) + '\n'); console.log(out.length, 'prints')
}
void main()
