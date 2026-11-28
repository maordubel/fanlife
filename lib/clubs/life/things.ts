import 'server-only'
import edition from '@/content/generated/album-edition-1.json'
import ledger from '@/content/generated/album-stickers.json'
import type {ClubData} from '@/lib/clubs/contract'
import {crestFor} from '@/lib/clubs/crest'
import {kitViews} from '@/lib/clubs/gate-content'
import {kitTypeKey} from '@/lib/clubs/kit-model'
import {kitArt} from '@/lib/clubs/kit-sources'
import type {QuizThing} from '@/lib/life/hood/slip'
import type {CardThing, HoodThings, KitThing} from '@/lib/life/hood/things'

/**
 * What a club already owns that LIFE plays with (owner, 28.11.2026): its crest (`lib/clubs/crest.ts`), its home shirts by
 * season as the studio-cut SVGs of the kit archive (`lib/clubs/kit-sources.ts`), and THE ALBUM's stickers with each man's
 * years (`content/generated/album-edition-1.json`, pressed in `album-stickers.json`). Read here once, on the server, and
 * handed to the game as plain data; the game never reads the archive itself.
 */
type Row = {slot: number; name: string; from?: number; to?: number; kit?: string | null}
type Pressed = {code?: string; file?: string; status?: string; portrait?: string | null}
const WINGS = (edition as unknown as {wings: Record<string, Row[]>}).wings
const STICKERS = (ledger as unknown as {stickers: Record<string, Pressed>}).stickers

export function lifeThings(club: ClubData): HoodThings {
  const id = club.identity.id
  const byYear = new Map<number, KitThing>()
  for (const k of kitViews(club)) {
    if (kitTypeKey(k.type) !== 'home') continue
    const year = Number(/^(\d{4})/.exec(k.season)?.[1])
    const src = kitArt(id, k.id, k.season, k.type, k.also)?.svg
    if (!Number.isFinite(year) || !src || byYear.has(year)) continue
    byYear.set(year, {year, season: k.season, src})
  }
  const cards: CardThing[] = (WINGS[id] ?? []).flatMap(r => {
    if (typeof r.from !== 'number') return []
    const p = STICKERS[`${id}:${r.slot}`]
    // a sticker with a face (a photograph, or a painted portrait); a bare silhouette is not a find
    const src = p?.file && (p.status === 'photo' || p.portrait === 'painted') ? p.file : null
    return [{id: `${id}:${r.slot}`, code: p?.code ?? '', name: r.name, from: r.from, to: typeof r.to === 'number' ? r.to : r.from, src, kit: r.kit ?? null}]
  })
  return {crest: crestFor(id), kits: [...byYear.values()].sort((a, b) => a.year - b.year), cards, quiz: lifeQuiz(club)}
}

/** how many questions of one decade the game carries (the page stays light; the slip needs three a day) */
const PER_DECADE = 14
const fnv = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/**
 * The kiosk's slip (`lib/life/hood/slip.ts`): one-answer questions of the club's own trivia bank, each with real wrong
 * answers of the same kind (its written alternatives, else its pool), and the decade it is about, so a boy is never
 * asked about a year that has not happened to him yet. A question about no decade is not carried: the slip cannot
 * place it in his life.
 */
export function lifeQuiz(club: ClubData): QuizThing[] {
  const pools = club.trivia.pools ?? {}
  const byDecade = new Map<number, QuizThing[]>()
  for (const q of club.trivia.questions) {
    if (q.type !== 'mcq' || typeof q.answer !== 'string' || !q.decades.length) continue
    const answer = q.answer, alt = q.distractors?.length ? q.distractors : q.pool ? pools[q.pool] ?? [] : []
    const wrong = [...new Set(alt.filter(x => x && x !== answer))].sort((a, b) => fnv(q.id + a) - fnv(q.id + b)).slice(0, 3)
    if (wrong.length < 3) continue
    const decade = Math.max(...q.decades)
    const list = byDecade.get(decade) ?? []
    list.push({id: q.id, prompt: q.prompt, answer, wrong, decade, explain: q.explanation})
    byDecade.set(decade, list)
  }
  return [...byDecade.entries()].sort((a, b) => a[0] - b[0]).flatMap(([, list]) => list.sort((a, b) => fnv(a.id) - fnv(b.id)).slice(0, PER_DECADE))
}
