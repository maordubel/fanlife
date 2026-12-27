import 'server-only'
import edition from '@/content/generated/album-edition-1.json'
import ledger from '@/content/generated/album-stickers.json'
import albumClubs from '@/content/generated/album-clubs.json'
import roster from '@/content/generated/album-roster.json'
import decadePrints from '@/content/generated/album-decades.json'
import {manOf, printings} from '@/lib/life/hood/printings'
import lifeFaces from '@/content/generated/album-life-faces.json'
import {pressMark, stickerCode, type Pressed as Press} from '@/lib/album/view'
import type {ClubData} from '@/lib/clubs/contract'
import {crestFor} from '@/lib/clubs/crest'
import {clubKitIndex,displayKitMedia} from '@/lib/clubs/kit-index'
import {kitTypeKey} from '@/lib/clubs/kit-model'
import {clubBank} from '@/lib/clubs/trivia-deck'
import {normKey} from '@/lib/clubs/trivia-bank'
import {terraceQuestion} from '@/lib/trivia/editorial'
import type {QuizThing} from '@/lib/life/hood/slip'
import type {CardThing, HoodThings, KitThing, StickerWing} from '@/lib/life/hood/things'
import {archiveIndex, findRecord, seasonSquad} from '@/lib/archive-index'
import {kitsWorn} from '../kits-worn'
import {greatRows, lifeBorn} from './great'
import {greatToWire} from '@/lib/life/hood/story/drama/great'
import type {ArchiveRef} from '@/lib/life/universal/types'

/**
 * What a club already owns that LIFE plays with (owner, 28.11.2026): its crest (`lib/clubs/crest.ts`), its home shirts by
 * season as the studio-cut SVGs of the kit archive (`lib/clubs/kit-sources.ts`), and THE ALBUM's stickers with each man's
 * years (`content/generated/album-edition-1.json`, pressed in `album-stickers.json`). Read here once, on the server, and
 * handed to the game as plain data; the game never reads the archive itself.
 */
type Row = {slot: number; name: string; era?: string; from?: number; to?: number; kit?: string | null}
type Pressed = {code?: string; file?: string; status?: string; portrait?: string | null}
const WINGS = (edition as unknown as {wings: Record<string, Row[]>}).wings
const STICKERS = (ledger as unknown as {stickers: Record<string, Pressed>}).stickers
const CLUBS = albumClubs as unknown as Record<string, {name: string; primary: string; on: string; initials: string; code: string}>
/** THE ALBUM's wing of the club, exactly as `lib/album/server.ts → openWings` prints it */
export const lifeWing = (id: string): StickerWing => ({id, name: CLUBS[id]?.name ?? id, primary: CLUBS[id]?.primary ?? '#1b1b1b', on: CLUBS[id]?.on ?? '#FFFFFF', initials: CLUBS[id]?.initials ?? id.slice(0, 2).toUpperCase(), code: CLUBS[id]?.code ?? id.slice(0, 3).toUpperCase(), crest: crestFor(id)})

/** the club's stickers in THE ALBUM as LIFE's men: THE ALBUM's own sticker, the same id, the same face at the same address
 *  (`view.ts → wingView`), the same code. A man with no year on file has no season to be met in */
export function wingCards(id: string): CardThing[] {
  const wing = lifeWing(id)
  return (WINGS[id] ?? []).flatMap(r => {
    if (typeof r.from !== 'number') return []
    const p = STICKERS[`${id}:${r.slot}`]
    const src = p?.file ? `${p.file}?v=${pressMark(p as unknown as Press)}` : null
    return [{id: `${id}:${r.slot}`, code: stickerCode(wing.code, r.slot), name: r.name, from: r.from, to: typeof r.to === 'number' ? r.to : r.from, src, kit: r.kit ?? null, era: r.era ?? ''}]
  })
}
/** every man LIFE's own album can hold for a club, without the shirts: what THE ALBUM needs to read a fan's life (lib/album/life.ts) */
export function lifeMen(id: string, printed = true): CardThing[] { const cards = wingCards(id), men = [...cards, ...squadCards(id, cards)]; return printed ? printings(men, lifeBorn(id), DECADES) : men }
const DECADES = (decadePrints as unknown as {stickers: Record<string, {file: string; rev: string}>}).stickers

/** `born`: the hero's birth year (the great nights are sent for the years that life can live); the LIFE page's own by default.
 *  `lived`: the nights the life's scenes stand on (`lifeNights(...).all`): no great night is one of them (rule life-one-night-one-scene) */
export function lifeThings(club: ClubData, born: number | null = lifeBorn(club.identity.id), now?: number, lived: Readonly<Record<string, ArchiveRef>> = {}): HoodThings {
  const id = club.identity.id
  const byYear = new Map<number, KitThing>(), sure = new Set<number>(), book = kitsWorn(id)
  for (const {kit: k, id: kitId, assets} of clubKitIndex(club).records) {
    const src = displayKitMedia(assets.find(asset=>asset.kind==='svg-reconstruction'&&!asset.approximate)??null)?.url
    if (kitTypeKey(k.type) !== 'home') continue
    const year = Number(/^(\d{4})/.exec(k.season)?.[1])
    // the season's first home shirt, unless another home shirt of that season was checked against its original (lib/kit/worn)
    const drawing = src && /\/svg\/([^/]+)\.svg/.exec(src)?.[1], checked = !!drawing && !!book?.checked.includes(drawing)
    if (!Number.isFinite(year) || !src || (byYear.has(year) && (sure.has(year) || !checked))) continue
    byYear.set(year, {id: kitId, year, season: k.season, src, book: `${id}/${drawing}`}); if (checked) sure.add(year)
  }
  // the owner's own drawings of home shirts the archive has no card of (the owner is a source)
  for (const k of book?.added ?? []) if (k.slot === 'home' && !sure.has(k.year)) { byYear.set(k.year, {id: `${id}:${k.id}`, year: k.year, season: k.season, src: k.src, book: `${id}/${k.id}`}); sure.add(k.year) }
  const wing = lifeWing(id)
  const cards = wingCards(id)
  const kits = [...byYear.values()].sort((a, b) => a.year - b.year)
  return {crest: crestFor(id), kits, cards: withBest(id, printings([...cards, ...squadCards(id, cards)], lifeBorn(id), DECADES)), quiz: lifeQuiz(club), wing, great: greatToWire(greatRows(club, born, now, lived))}
}

/**
 * Each man's documented seasons (owner, 17.12.2026: the adoration of the players and the club's great moments): the
 * season the connected archive index credits him with most goals, then most starts, in recorded matches. Only what the
 * index holds; a man it cannot place for certain (two records for one name) gets nothing.
 */
export function withBest(id: string, cards: CardThing[]): CardThing[] {
  const idx = archiveIndex(id)
  if (!idx) return cards
  return cards.map(c => {
    const eid = c.id.includes(':p:') ? `${id}:${manOf(c.id).split(':p:')[1]}` : c.id.includes(':n:') ? null : (() => { const f = findRecord(id, c.name); return f.length === 1 ? f[0]! : null })()
    const k = foldName(c.name)
    const runs: [number, string, number, number][] = []
    for (const s of idx.seasons) {
      const m = eid ? s.men.find(x => x.eid === eid) : s.named.find(x => foldName(x.name) === k)
      if (m && m.g + m.l > 0) runs.push([s.year, s.label, m.g, m.l])
    }
    return runs.length ? {...c, runs} : c
  })
}

/** how many men a season's page holds at most: a matchday squad and a few more, so a page is a page and the payload stays light */
export const SQUAD_PAGE = 22
const foldName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
/** a pressed face outside the wing: the squad stickers cut from the owner's cards, then the men painted for LIFE */
interface SquadFace {club: string; eid: string; code: string; file: string; rev?: string}
const faces = new Map<string, Map<string, SquadFace>>()
export function squadFaces(id: string): Map<string, SquadFace> {
  const hit = faces.get(id)
  if (hit) return hit
  const out = new Map<string, SquadFace>()
  // painted first, so a face from a card always wins over it
  for (const book of [lifeFaces, roster] as unknown as {stickers: Record<string, SquadFace>}[])
    for (const f of Object.values(book.stickers)) if (f.club === id) out.set(f.eid.startsWith(`${id}:`) ? f.eid : `${id}:${f.eid}`, f)
  faces.set(id, out)
  return out
}

/**
 * THE ALBUM's wing is 36 stickers across a club's whole history, so a season page held three to seven men (owner, 29.11.2026:
 * "with everything we collected this cannot be"). The connected archive index (`lib/archive-index`) knows every man the
 * archive puts in a season, so each season's page is filled from it up to SQUAD_PAGE: a man with a face from a card first,
 * then the best-documented. Never invented: a man is here only because his own record places him in that season. A name
 * printed in a line-up that no record answers ("Meir", a spelling of somebody else) is not a man, and gets no sticker.
 */
export function squadMen(id: string, stickers: readonly CardThing[]): {eid: string; name: string; from: number; to: number}[] {
  const idx = archiveIndex(id)
  if (!idx) return []
  const taken = new Set(stickers.map(c => foldName(c.name)))
  const real = new Set((Object.values(roster.stickers) as unknown as SquadFace[]).filter(f => f.club === id).map(f => f.eid.startsWith(`${id}:`) ? f.eid : `${id}:${f.eid}`))
  const perSeason = new Map<number, number>()
  const count = (from: number, to: number) => { for (let y = from; y <= to; y++) perSeason.set(y, (perSeason.get(y) ?? 0) + 1) }
  for (const c of stickers) count(c.from, c.to)
  const out = new Map<string, {eid: string; name: string; from: number; to: number}>()
  for (const s of idx.seasons) {
    const squad = seasonSquad(id, s.year, {records: true}).filter(m => m.eid)
    for (const m of [...squad.filter(m => real.has(m.eid!)), ...squad.filter(m => !real.has(m.eid!))]) {
      if ((perSeason.get(s.year) ?? 0) >= SQUAD_PAGE) break
      const k = foldName(m.name)
      if (taken.has(k) || out.has(m.eid!)) continue
      const man = idx.byEid.get(m.eid!)
      const from = man?.from ?? s.year, to = man?.to ?? s.year
      out.set(m.eid!, {eid: m.eid!, name: m.name, from, to})
      taken.add(k)
      count(from, to)
    }
  }
  return [...out.values()]
}

/** the season pages' own stickers. No face, no sticker (owner, 24.12.2026): a man nobody has pressed yet is not dealt. */
export function squadCards(id: string, stickers: readonly CardThing[]): CardThing[] {
  const pressed = squadFaces(id)
  return squadMen(id, stickers).flatMap(m => {
    const f = pressed.get(m.eid)
    return f ? [{id: `${id}:p:${m.eid.slice(id.length + 1)}`, code: f.code, name: m.name, from: m.from, to: m.to, src: `${f.file}?v=${f.rev ?? pressMark(f as unknown as Press)}`, kit: null}] : []
  })
}

/** how many questions of one decade the game carries (the page stays light; the slip needs three a day) */
const PER_DECADE = 14
const fnv = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

/** Include the latest year the player will actually read, including the end of a split season. */
function knownBy(text:string, decade:number):number {
  const years=Array.from(text.matchAll(/\b((?:19|20)\d{2})(?:[/-](\d{2})(?!\d))?\b/g), match=>{
    const year=Number(match[1])
    return match[2]===String((year+1)%100).padStart(2,'0') ? year+1 : year
  })
  return Math.max(decade, ...(years.length ? years : [decade+9]))
}

export function lifeQuiz(club: ClubData): QuizThing[] {
  const byDecade = new Map<number, QuizThing[]>()
  for (const q of clubBank(club).questions) {
    if (!terraceQuestion(q) || typeof q.answer !== 'string' || !q.decades.length || Math.min(...q.decades)<1960) continue
    const answer=q.answer, key=normKey(answer)
    if (normKey(q.prompt).includes(key)) continue
    const seen=new Set([key]), wrong:string[]=[]
    for (const group of [q.distractors ?? [], q.pool ? club.trivia.pools[q.pool] ?? [] : []]) {
      if(wrong.length===3) break
      for(const value of [...group].sort((a,b)=>fnv(q.id+a)-fnv(q.id+b))){
        const k=normKey(value)
        if(!k || seen.has(k)) continue
        seen.add(k); wrong.push(value)
        if(wrong.length===3) break
      }
    }
    if(wrong.length<3) continue
    const decade=Math.max(...q.decades), list=byDecade.get(decade) ?? []
    list.push({id:q.id,prompt:q.prompt,answer,wrong,decade,knownBy:knownBy(q.prompt+' '+q.explanation,decade),
      family:q.template, facts:q.factIds, difficulty:q.difficulty, explain:q.explanation})
    byDecade.set(decade,list)
  }
  // Deal across question families before filling the payload with a prolific one (usually shirts).
  return [...byDecade.values()].flatMap(list=>{
    const groups=new Map<string,QuizThing[]>()
    for(const q of list.sort((a,b)=>Number(!!b.family?.startsWith('fl-memory-'))-Number(!!a.family?.startsWith('fl-memory-'))||fnv(a.id)-fnv(b.id))){
      const family=q.family!, group=groups.get(family) ?? []
      group.push(q); groups.set(family,group)
    }
    const mixed:QuizThing[]=[]
    for(let i=0;mixed.length<PER_DECADE;i++){
      const next=[...groups.values()].flatMap(group=>group[i] ?? [])
      if(!next.length) break
      mixed.push(...next)
    }
    return mixed.slice(0,PER_DECADE)
  })
}
