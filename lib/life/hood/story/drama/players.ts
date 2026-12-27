/**
 * LIFE · the hood — CHANCE MEETINGS with the club's own players (owner, 17.12.2026: real people and past players are
 * welcome; random encounters with each club's players; the worship of the team and its players). Pure.
 *
 * The players are the club's own record: THE ALBUM's cards (`things.cards`: name, years at the club, his sticker), so a
 * Celtic life meets Celtic men, a Panathinaikos life Panathinaikos men, each in the years he really wore the shirt. A
 * boy meets a hero at the gate; a teenager at the kiosk; a grown man after a match; and, later, an old player in the
 * stand who played when his father was young. Nothing is said about a real man's private life and no fact is invented:
 * he signs, he waves, he kicks the ball back, he listens. Each meeting leaves something (a signed scarf, a signed
 * sticker, a photo, a handshake his father remembers) and a man is met at most twice in a life.
 */
import {manOf} from '@/lib/life/hood/printings'
import {made as mk, nameOf} from '../../i18n/made'
import {bestBy, type CardThing} from '../../things'
import type {Effect} from '../types'
import type {DChoice, DLine, Drama} from './types'

export type MeetPlace = 'ground' | 'corner' | 'kiosk' | 'pitch' | 'hall'
type Band = 'kid' | 'teen' | 'grown' | 'old'
const metFlag = (id: string) => `met:${id}`
/** he signed something for the hero: when the man has THE ALBUM's own sticker (`club:slot`), the fan's real album gets it, signed (worker_life_signed_claim) */
export const signedFlag = (id: string) => `signed:${id}`
export const albumSticker = (id: string) => /^[a-z0-9-]+:\d+$/.test(id)
export const MEET_DAY = 'pl-day'
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }

type Signed = 'scarf' | 'sticker' | 'photo' | 'shirt'
const slug = (c: CardThing) => (c.code || c.id).toLowerCase().replace(/[^a-z0-9-]+/g, '-')
const signedKeep = (what: Signed, c: CardThing) => `w-${what}-${slug(c)}`
/** the season of the shirt he signed */
const signedShirt = (c: CardThing) => `signed-shirt:${slug(c)}`
const signedName = (what: Signed, player: string, shirt: number | null) => what === 'photo' ? mk('A photo with {player}', {player}) : what === 'shirt' ? mk('Your {shirt} shirt, signed by {player}', {shirt: String(shirt ?? ''), player})
  : what === 'sticker' ? mk('{player}’s sticker, signed on the back', {player}) : mk('Your scarf, signed by {player}', {player})
/** the names of what the club's men signed for him, from the club's own cards: a life opened again calls them the same */
export function signedKeepWords(cards: readonly CardThing[], s: {keeps: readonly string[]; flags: Readonly<Record<string, unknown>>}): Record<string, string> {
  const out: Record<string, string> = {}
  if (s.keeps.some(k => k.startsWith('w-'))) for (const c of cards) for (const what of ['scarf', 'sticker', 'photo', 'shirt'] as const) { const keep = signedKeep(what, c), y = Number(s.flags[signedShirt(c)])
    if (s.keeps.includes(keep) && (what !== 'shirt' || y)) out[`story.keep.${keep}`] = signedName(what, nameOf(c.name), y || null) }
  return out
}

/** the words of the four meetings; `{player}` is filled with the man's own name when the meeting is built */
type Tpl = {at: MeetPlace[]; lines: [string, string][]; choices: [string, string, [string, string][], string][]}
const T: Record<Band, Tpl> = {
  kid: {
    at: ['ground', 'pitch'],
    lines: [['n', 'A car slows by the gate and a window comes down. It’s {player}. Him. In a tracksuit, with a sandwich, like anybody.'], ['player', 'You waiting for someone, little one?']],
    choices: [
      ['shirt', 'Hold out your {shirt} shirt for him to sign', [['player', 'That one? I wore that one. Turn round.'], ['n', 'He signs it across the shoulders, where the number would go.']], 'Your {shirt} shirt, signed by {player} across the shoulders.'],
      ['scarf', 'Hold out your scarf for him to sign', [['player', 'Hold it flat. There.'], ['n', 'His name across your scarf, a bit crooked. You will never wash it.']], 'Signed by {player}. In the Box for good.'],
      ['sticker', 'Show him his sticker from your album', [['player', 'Where did you find that one? That’s an old picture.'], ['n', 'He signs the back of it, slowly, so you can watch.']], 'His sticker, signed on the back.'],
      ['ball', 'Ask him to kick the ball back to you, once', [['player', 'Once. Then I have to go.'], ['n', 'He doesn’t take it easy. He never does.']], 'You played one ball with {player}.'],
      ['wave', 'Say nothing. Just wave.', [['n', 'He waves back with the sandwich. That is enough for a week.']], 'He waved at you. You told everybody.'],
    ],
  },
  teen: {
    at: ['kiosk', 'corner'],
    lines: [['n', 'At the kiosk, buying a paper with his own face on the back page: {player}.'], ['n', 'Three lads are already pretending not to look.']],
    choices: [
      ['photo', 'Ask for a photo, properly', [['player', 'Quick, before the whole street comes.'], ['n', 'One shot. Your mate’s thumb is in the corner. It is the best photo you own.']], 'A photo with {player}, thumb and all.'],
      ['season', 'Tell him you know his {season} by heart: {count}', [['player', 'You were counting?'], ['n', 'Nobody has said that number to his face in years. He says it back to you, slowly.']], 'You told {player} about his {season}. He didn’t know anybody kept count.'],
      ['moment', 'Tell him the moment of his you will never forget', [['n', 'He listens to the whole thing. Then he says it differently: how it felt from where he stood.']], 'You told {player} what his moment meant. He told you how it felt.'],
      ['saturday', 'Ask him about Saturday', [['player', 'Ask me after Saturday.'], ['n', 'He winks. The three lads go mad.']], 'He winked about Saturday.'],
      ['leave', 'Let him buy his paper in peace', [['n', 'He notices. On his way out he nods at you, only you.']], 'You let him be. He noticed.'],
    ],
  },
  grown: {
    at: ['ground', 'corner'],
    lines: [['n', 'After the match, at the bus stop, of all places: {player}, hood up, on his own.'], ['player', 'Don’t. Not tonight.']],
    choices: [
      ['respect', 'Just say: “We’re with you. Whatever.”', [['n', 'He takes his hood down for a second. “Thanks.” The bus comes.']], 'You told {player} you were with him on a bad night.'],
      ['quiet', 'Stand at the stop and say nothing', [['n', 'Two men waiting for a bus. That’s all. Months later he scores, and you know where he was that night.']], 'You shared a bus stop with {player} on his worst night.'],
      ['ask', 'Ask what went wrong', [['player', 'Read it in the paper tomorrow.'], ['n', 'Fair. You would have said the same.']], 'You asked. He didn’t want to say. Fair.'],
    ],
  },
  old: {
    at: ['ground', 'hall'],
    lines: [['n', 'Two rows down, an old man in a flat cap. Somebody behind you says his name: {player}.'], ['n', 'He played when your father was young.']],
    choices: [
      ['dad', 'Bring your father over to shake his hand', [['dad', 'You don’t know what you’ve done.'], ['n', 'Your father talks to him for twenty minutes, like a boy.']], 'Your father shook hands with {player}. He will tell it for years.'],
      ['thanks', 'Shake his hand and thank him', [['player', 'For what? I just played.'], ['n', 'He holds on a moment longer than he needs to.']], 'You thanked {player}. He held on a moment.'],
      ['season', 'Ask him about {season}', [['player', '{season}. Sit down, this takes a while.'], ['n', 'He tells you the goal nobody filmed, and the one everybody did, and which he likes more.']], 'He told you about {season}: the goal nobody filmed.'],
      ['story', 'Ask him for one story', [['n', 'One story, about a Tuesday nobody remembers. He laughs at the end. You will remember it.']], 'One story from {player}, about a Tuesday nobody remembers.'],
      ['watch', 'Sit and watch the match next to him', [['n', 'He watches the way players watch: the runs off the ball, never the ball.']], 'You watched a match beside {player}.'],
    ],
  },
}

/** the four meetings' words, as written (the master script prints them: scripts/life/master) */
export const PLAYER_MEETS: Readonly<Record<string, Tpl>> = T

/** the meeting the club's record has for him here, today (at most one a day, a man at most twice), or null */
export function playerMeet(o: {club: string; cards: readonly CardThing[]; born: number | null; place: MeetPlace; /** the years of the shirts he owns (the club's kit collection) */ shirts?: readonly number[]; state: {age: number; week?: number; day?: number | string; flags: Readonly<Record<string, unknown>>}; /** stickers he has pasted */ have: readonly string[]}):
  {drama: Drama & {openFx: Effect[]}; words: Record<string, string>; keepWords: Record<string, string>} | null {
  const s = o.state, today = `${s.week ?? 0}:${s.day ?? ''}`
  if (o.born === null || s.flags[MEET_DAY] === today) return null
  // not every day: a meeting is an event (one day in three, by the day and the place)
  if (hash(`${o.club}:${today}:${o.place}`) % 3 !== 0) return null
  const year = o.born + s.age
  const band: Band = s.age <= 12 ? 'kid' : s.age <= 19 ? 'teen' : 'grown'
  // (one man once: at the turn of a decade he has two stickers, printings.ts)
  const now = o.cards.filter((c, i, l) => c.from <= year && year <= c.to + 1 && l.findIndex(x => manOf(x.id) === manOf(c.id) && x.from <= year && year <= x.to + 1) === i && (Number(s.flags[metFlag(c.id)] ?? 0) || 0) < 2)
  const old = s.age >= 28 ? o.cards.filter(c => c.to <= year - 12 && (Number(s.flags[metFlag(c.id)] ?? 0) || 0) < 1) : []
  const bands: [Band, readonly CardThing[]][] = [[band, now], ...(old.length ? [['old', old] as [Band, readonly CardThing[]]] : [])]
  const fit = bands.filter(([b, cs]) => cs.length && T[b].at.includes(o.place))
  if (!fit.length) return null
  const [b, cs] = fit[hash(`${today}:${o.place}:b`) % fit.length]!
  const card = cs[hash(`${today}:${o.place}:c`) % cs.length]!
  const id = `pl-${card.id}-${b}-${s.age}`, k = (x: string) => `pl.${id}.${x}`
  // the shirt of his years that the hero owns, the latest; and his best documented season (the archive index's numbers)
  const shirt = (o.shirts ?? []).filter(y => y >= card.from && y <= card.to).sort((a, z) => z - a)[0] ?? null
  const bs = bestBy(card, year), count = bs ? (bs.goals > 0 ? mk(bs.goals === 1 ? '{n} goal on the record' : '{n} goals on the record', {n: String(bs.goals)}) : mk('{n} starts on the record', {n: String(bs.starts)})) : ''
  const name = nameOf(card.name), fill = (t: string) => mk(t, {player: name, shirt: shirt === null ? '' : String(shirt), season: bs?.label ?? '', count})
  const words: Record<string, string> = {[k('title')]: name}
  const lines: DLine[] = T[b].lines.map(([w, t], i) => { words[k(`l${i}`)] = fill(t); return {who: w === 'player' ? `player:${card.id}` : w, text: '', key: k(`l${i}`)} })
  const keepWords: Record<string, string> = {}
  const choices: DChoice[] = T[b].choices.filter(([cid]) => (cid !== 'sticker' || o.have.includes(card.id)) && (cid !== 'shirt' || shirt !== null) && (cid !== 'season' || bs !== null)).map(([cid, label, said, note]) => {
    words[k(`c.${cid}`)] = fill(label); words[k(`c.${cid}.note`)] = fill(note)
    const fx: Effect[] = []
    const signs = cid === 'scarf' || cid === 'sticker' || cid === 'photo' || cid === 'shirt'
    if (signs && albumSticker(card.id)) fx.push({flag: signedFlag(card.id)})
    if (signs) { const keep = signedKeep(cid, card); fx.push({keep}); if (cid === 'shirt') fx.push({flag: signedShirt(card), v: String(shirt)}); keepWords[`story.keep.${keep}`] = signedName(cid, name, shirt) }
    if (cid === 'dad') fx.push({bond: 'dad', n: 2})
    if (cid === 'respect' || cid === 'quiet' || cid === 'leave') fx.push({rep: 1})
    if (cid === 'season') fx.push({flag: `knew:${card.id}`, v: bs?.label ?? true})
    return {id: cid, label: '', key: k(`c.${cid}`), noteKey: k(`c.${cid}.note`), note: '', fx, aff: 0, trust: 0, ...(cid === 'ball' ? {act: 'first-touch' as const} : cid === 'photo' ? {act: 'one-exposure' as const} : {}),
      lines: said.map(([w, t], i) => { words[k(`c.${cid}.l${i}`)] = fill(t); return {who: w === 'player' ? `player:${card.id}` : w, text: '', key: k(`c.${cid}.l${i}`)} })}
  })
  const openFx: Effect[] = [{flag: MEET_DAY, v: today}, {flag: metFlag(card.id), v: (Number(s.flags[metFlag(card.id)] ?? 0) || 0) + 1}]
  return {drama: {id, origin: [`archive:album-card#${card.id}`], who: `at:${o.place}`, from: s.age, to: s.age, title: card.name, titleKey: k('title'), lines, choices, openFx}, words: {...words, [`dr.who.player:${card.id}`]: name}, keepWords}
}
/** the face of a player: his own sticker, when THE ALBUM has one */
export const playerFace = (cards: readonly CardThing[], who: string): string | null => who.startsWith('player:') ? cards.find(c => c.id === who.slice(7))?.src ?? null : null
