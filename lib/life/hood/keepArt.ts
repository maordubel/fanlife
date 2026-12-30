/**
 * LIFE · the hood — WHAT A KEPT THING LOOKS LIKE (owner, 24.12.2026: "like the match ticket, like its stub, and everything we
 * have in the story"). Pure. Every thing the life keeps or carries has a row here: what it is and what the sentence says
 * happened to it (torn, folded, signed, in pencil). `components/clubs/life/hood/KeepObject.tsx` draws the row.
 *
 * THE WORKER met the same fault first (its lib/life/boxObjects.ts: 138 endings, one folded paper) and its two rules hold:
 *   - a row is read off the sentence the player reads, never "a paper for everything";
 *   - **nothing is a kind.** "The telling", "Home at his pace": the sentence says there is no object, so none is drawn: four
 *     photo corners with nothing in them, and the sentence.
 * A printed thing carries no price, seat, gate or date of its own: `row` is the archive's own line, handed in by the caller.
 * No club, crest or sponsor is named: the colours are the livery the screen already wears.
 */
import {thingsIn} from './thingWords'

export type Look =
  | 'ticket' | 'stub' | 'card' | 'programme' | 'photo' | 'scarf' | 'shirt' | 'key' | 'postcard' | 'paper' | 'letter' | 'envelope' | 'receipt' | 'clipping' | 'newspaper'
  | 'sticker' | 'album' | 'packet' | 'cassette' | 'phone' | 'lanyard' | 'whistle' | 'bib' | 'cloth' | 'thread' | 'coin' | 'wallet' | 'cup' | 'trophy' | 'medal'
  | 'map' | 'badge' | 'sketch' | 'poster' | 'box' | 'book' | 'sign' | 'chalk' | 'wall' | 'chip' | 'sheet' | 'coat' | 'headphones' | 'adaptor' | 'tray' | 'radio' | 'battery' | 'bag'
  | 'suitcase' | 'bottle' | 'food' | 'seeds' | 'cake' | 'paint' | 'tape' | 'cutout' | 'patch' | 'rings' | 'seat' | 'clock' | 'bracket' | 'drum' | 'megaphone' | 'mic' | 'ball' | 'boots'
  | 'cap' | 'flare' | 'torch' | 'guitar' | 'pen' | 'camera' | 'tv' | 'laptop' | 'flask' | 'parcel' | 'glasses' | 'tools' | 'pot' | 'plate' | 'ladder' | 'bucket' | 'crate' | 'disc' | 'shoes'
  | 'nothing'
/** how a ticket was made in its years: paper with a printed number, card with a bar code, a code on a phone */
export type Era = 'paper' | 'barcode' | 'phone'
export type Art = {look: Look; /** which one of its kind */ v?: string; /** how many, side by side */ n?: number; /** what a hand put on it */ mark?: 'pencil' | 'signed' | 'signed-twice' | 'names' | 'circled' | 'tally' | 'stamp'; /** what the years did to it */ wear?: 'fold' | 'crack' | 'crease' | 'roll' | 'smear' | 'fresh'; /** a thing whose make is fixed by the story, whatever the year */ era?: Era}

const a = (look: Look, v?: string, o: Omit<Art, 'look' | 'v'> = {}): Art => ({look, ...(v ? {v} : {}), ...o})
const NOTHING: Art = {look: 'nothing'}

/** what the life keeps (`story.keep.<id>`), a row each */
export const KEEP_ART: Readonly<Record<string, Art>> = {
  // ── tickets: whole, torn, two, three from a row ──
  ticket: a('stub', 'match'), 'first-stub': a('stub', 'match', {wear: 'fresh'}), 'turnstile-stub': a('stub', 'match', {wear: 'fresh'}), 'debut-stub': a('stub', 'match', {mark: 'names'}), 'their-half-ticket': a('stub', 'match', {wear: 'fresh'}),
  'same-step-stub': a('stub', 'pile'), 'three-seats': a('stub', 'row', {n: 3}), 'two-tickets': a('stub', 'pair', {n: 2}), 'away-ticket': a('stub', 'halves'), 'hand-torn-stub': a('stub', 'halves', {wear: 'crease', era: 'paper'}),
  'final-ticket': a('ticket', 'cup'), 'final-stub': a('ticket', 'cup', {wear: 'crease'}), 'first-new-ticket': a('ticket', 'gate', {wear: 'fresh'}), 'spare-ticket': a('ticket', 'match', {wear: 'fold'}), 'folded-ticket': a('ticket', 'match', {wear: 'fold'}),
  'cracked-ticket': a('ticket', 'match', {wear: 'crack'}), 'march-ticket-open': a('ticket', 'match', {wear: 'crease'}), 'home-leg-ticket': a('ticket', 'match'), 'cup-final-ticket': a('ticket', 'cup'), 'far-side-ticket': a('ticket', 'away', {wear: 'crease'}), 'one-button-coat': a('coat'), 'cup-ticket': a('ticket', 'cup', {wear: 'crease'}),
  'hug-ticket': a('ticket', 'match', {wear: 'fold'}), 'europe-tickets': a('ticket', 'europe', {n: 2}), 'two-away-tickets': a('ticket', 'away', {n: 2}), 'away-tickets': a('ticket', 'away', {n: 2}), 'the-last-ticket': a('ticket', 'match', {mark: 'pencil'}),
  'debut-ticket': a('ticket', 'match', {mark: 'names'}), 'one-way-ticket': a('ticket', 'one-way'), 'screening-ticket': a('ticket', 'film'), 'w-ticket-europe2001': a('ticket', 'europe'), 'w-cup2010-ticket': a('ticket', 'cup'), 'w-qualifier2010-ticket': a('ticket', 'europe'),
  // ── cards ──
  'season-card': a('card', 'season'), 'dads-card': a('card', 'season', {wear: 'crease'}), 'member-card': a('card', 'member', {mark: 'names'}), licence: a('card', 'licence'), 'liaison-card': a('card', 'business'), 'quiz-card': a('card', 'quiz'),
  'recipe-card': a('card', 'recipe'), 'named-card': a('card', 'name', {mark: 'names'}), 'swap-card': a('card', 'swap'), 'exhibition-card': a('card', 'exhibit'), 'one-evening-card': a('card', 'evening'), 'two-zeros-card': a('card', 'zeros'),
  'card-signed-twice': a('card', 'black', {mark: 'signed-twice'}), 'poster-card': a('card', 'cut'),
  // ── the match on paper ──
  programme: a('programme', 'match'), 'cold-programme': a('programme', 'match', {wear: 'crease'}), 'cup-programme': a('programme', 'cup'), 'white-side-programme': a('programme', 'white'), 'signed-programme': a('programme', 'match', {mark: 'signed-twice'}),
  'half-programme': a('programme', 'half'), 'blade-of-grass': a('programme', 'grass'), 'fridge-list': a('paper', 'fixtures'), 'calendar-page': a('paper', 'calendar'), 'two-scores': a('paper', 'scores'), 'six-squares': a('paper', 'squares'),
  'w-table2017-personal-copy': a('paper', 'table'), 'empty-scorebox': a('paper', 'scorebox'), 'last-square': a('paper', 'squares'), 'margin-number': a('paper', 'margin'), 'cardboard-bracket': a('bracket'),
  // ── photos ──
  'photo-beside': a('photo', 'two'), 'after-photo': a('photo', 'crowd'), 'touchline-photo': a('photo', 'pitch'), 'coat-photo': a('photo', 'coat', {mark: 'names'}), 'board-photo': a('photo', 'board'), 'closed-door-photo': a('photo', 'door', {mark: 'names'}),
  'the-picture': a('photo', 'group'), 'reunion-print': a('photo', 'group'), panorama: a('photo', 'panorama'), 'two-views': a('photo', 'view', {n: 2}), 'w-ussishkin2004-photo': a('photo', 'hall'), 'w-ussishkin-door-photo': a('photo', 'door'),
  'w-ussishkin-loss-photo': a('photo', 'hall', {wear: 'crease'}), 'w-founding-group-photo': a('photo', 'group'), 'w-group-photo-2010': a('photo', 'group'), 'w-benfica2010-photo': a('photo', 'lights'), 'w-basket2012-photo': a('photo', 'hall'),
  'w-basket2012-received-photo': a('photo', 'hall', {mark: 'names'}), 'w-eurocup2025-photo': a('photo', 'hall'), 'w-finale2026-actual-party-photo': a('photo', 'crowd'), 'w-received-friends-photo': a('photo', 'group', {mark: 'names'}),
  'w-abroad-first-home-photo': a('photo', 'view'), 'w-team-actual-roster-photo': a('photo', 'team'),
  // ── cloth ──
  scarf: a('scarf'), 'lent-scarf': a('scarf'), 'torn-scarf': a('scarf', 'torn'), 'wedding-scarf': a('scarf', 'stitched'), 'the-knot': a('scarf', 'knot'), 'scarf-thread': a('thread', 'club'), 'banner-thread': a('thread', 'theirs'), 'fence-thread': a('thread', 'fence'),
  shirt: a('shirt'), 'second-shirt': a('shirt', 'swapped'), 'small-shirt': a('shirt', 'small'), 'giant-shirt': a('shirt', 'giant'), 'rolled-cuffs': a('shirt', 'cuffs'), 'gift-shirt': a('shirt', 'chair'), 'window-shirt': a('shirt', 'hanger'),
  'rare-shirt': a('shirt', 'old'), 'tournament-shirt': a('shirt', 'number'), 'team-shirt': a('shirt', 'number'), 'practice-shirt': a('shirt', 'plain'), 'trial-bib': a('bib', 'trial'), 'steward-bib': a('bib', 'steward'), 'the-coat': a('coat'),
  'banner-corner': a('cloth', 'corner'), 'banner-offcut': a('cloth', 'offcut'), 'patched-banner': a('cloth', 'patched'), 'their-flag': a('cloth', 'theirs'), 'sleeve-patch': a('patch'), 'the-colour': a('cloth', 'swatch'), 'tifo-sheet': a('sheet'),
  // ── keys ──
  'the-key': a('key', 'string'), 'hall-key': a('key', 'big'), 'second-key': a('key', 'plain'), 'spare-key': a('key', 'car'), 'car-keys': a('key', 'car'), 'own-key': a('key', 'plain', {wear: 'fresh'}), 'hosts-key': a('key', 'tag'),
  'boardroom-key': a('key', 'tag'), 'kept-key': a('key', 'string'), 'lent-key': a('key', 'plain'), 'kiosk-keys': a('key', 'ring'),
  // ── post and handwriting ──
  postcard: a('postcard', 'front'), 'first-postcard': a('postcard', 'front'), 'second-postcard': a('postcard', 'stand'), 'signed-postcard': a('postcard', 'back', {mark: 'signed'}), 'fourth-postcard': a('postcard', 'back'), 'postcard-two-hands': a('postcard', 'back', {mark: 'signed-twice'}),
  'two-sided-postcard': a('postcard', 'both'), 'album-postcard': a('postcard', 'album'), letter: a('letter'), 'mandate-letter': a('letter', 'official', {mark: 'signed'}), 'paired-clippings': a('clipping', 'letter'),
  'blank-note': a('paper', 'note', {mark: 'signed-twice'}), 'circled-note': a('paper', 'note', {mark: 'circled'}), 'away-note': a('paper', 'note', {wear: 'fold'}), 'evening-note': a('paper', 'note'), 'favour-note': a('paper', 'note', {wear: 'fold'}),
  'warmup-note': a('paper', 'note', {mark: 'pencil'}), 'w-guest-note-2002': a('paper', 'note', {mark: 'signed'}), 'w-rehearsal-note': a('paper', 'note'), 'bulletin-note': a('paper', 'note', {mark: 'pencil'}), 'what-you-wrote': a('paper', 'page'),
  'the-napkin': a('paper', 'napkin'), 'the-scrap': a('paper', 'scrap'), 'late-slip': a('paper', 'late'), 'ballot-slip': a('paper', 'ballot', {wear: 'fold'}), 'two-slips': a('paper', 'slip', {n: 2}), 'away-shirt-deposit': a('receipt', 'deposit'),
  'first-list': a('paper', 'list', {mark: 'pencil'}), 'coach-list': a('paper', 'list', {mark: 'circled'}), 'pencil-list': a('paper', 'list', {mark: 'pencil'}), 'the-list': a('paper', 'list'), 'the-plan': a('paper', 'plan'), setlist: a('paper', 'set'), 'paid-setlist': a('paper', 'set', {mark: 'stamp'}),
  'three-yeses-in-ink': a('paper', 'yeses'), 'rota-sheet': a('paper', 'rota'), 'door-token': a('paper', 'raffle'), 'creased-page': a('paper', 'page', {wear: 'crease'}), 'page-piece': a('paper', 'scrap'), 'the-open-page': a('book', 'open'),
  leaflet: a('paper', 'leaflet'), 'first-leaflet': a('paper', 'leaflet', {mark: 'circled'}), 'caption-credit': a('paper', 'caption'), 'two-captions': a('paper', 'caption', {n: 2}),
  'service-receipt': a('receipt'), 'receipt-tally': a('receipt', 'back', {mark: 'tally'}), 'receipt-copy': a('receipt', 'copy'), 'founding-receipt': a('receipt', 'stamped', {mark: 'stamp'}), 'cab-receipt': a('receipt', 'cab'),
  // ── print ──
  clipping: a('clipping', 'fold', {wear: 'fold'}), 'friends-first-page': a('newspaper'), 'last-copy': a('book', 'zine'), 'first-issue': a('book', 'zine'), poster: a('poster', 'rolled', {wear: 'roll'}), 'the-poster': a('poster', 'folded', {wear: 'fold'}),
  'smeared-poster': a('poster', 'down', {wear: 'smear'}), 'crooked-print': a('poster', 'crooked'), 'studio-print': a('poster', 'bold'), 'credited-print': a('poster', 'credit', {mark: 'signed'}), 'test-print': a('poster', 'test'),
  'w-first-verified-article': a('clipping'), 'w-earned-team-profile': a('clipping', 'profile'), 'w-double2010-personal-page': a('book', 'open'), 'w-europe2010-page': a('book', 'open'),
  // ── drawings ──
  'goal-sketch': a('sketch', 'goal'), 'drawer-drawing': a('sketch', 'thing'), 'match-drawing': a('sketch', 'envelope'), 'match-sketch': a('sketch', 'moves'), 'first-sketch': a('sketch', 'shirt'), 'mark-sketch': a('sketch', 'mark'), 'two-drawings': a('sketch', 'ground', {n: 2}),
  'third-drawing': a('sketch', 'ground'),
  // ── the album ──
  album: a('album'), 'album-page': a('album', 'page'), 'first-page': a('album', 'first'), 'double-page': a('album', 'halves'), 'favourite-sticker': a('sticker'), 'double-sticker': a('sticker', 'pair', {n: 2}), 'shelf-double': a('sticker', 'pair', {n: 2}),
  'swap-square': a('sticker', 'square'), 'shelf-piece': a('sticker'), 'bucket-sticker': a('sticker', 'round'),
  // ── voices ──
  'the-tape': a('cassette'), 'the-edit': a('cassette', 'cut'), 'rough-cassette': a('cassette', 'rough'), 'dads-stories': a('cassette', 'voice', {mark: 'names'}), 'two-recordings': a('phone', 'wave', {n: 2}), 'w-earned-interview-clip': a('phone', 'wave'),
  'dead-radio': a('radio', 'dead'), headphones: a('headphones'),
  // ── small things ──
  'foreign-coin': a('coin', 'foreign'), 'flask-cup': a('cup', 'flask'), 'halftime-cup': a('cup', 'paper'), 'w-armchair-mug-memory': a('cup', 'mug'), 'draw-prize': a('trophy', 'tin'), 'their-badge': a('badge', 'theirs'), 'the-mark': a('badge', 'mark'),
  'press-pass': a('lanyard', 'press'), 'duty-badge': a('lanyard', 'duty'), 'venue-lanyard': a('lanyard', 'venue'), 'the-first-whistle': a('whistle'), 'shahor-ball': a('ball', 'tennis'), 'coach-whistle': a('whistle', 'cord'), 'socket-adaptor': a('adaptor'), 'two-rings': a('rings'),
  'two-clocks': a('clock', 'two', {n: 2}), 'paint-chip': a('chip'), chalk: a('chalk', 'stick'), 'chalk-tally': a('chalk', 'tally'), 'yard-chalk': a('chalk', 'posts'), 'closed-board': a('chalk', 'board', {wear: 'smear'}), 'double-board': a('chalk', 'double'),
  'the-wall-piece': a('wall'), 'kiosk-sign': a('sign', 'kiosk'), 'coach-sign': a('sign', 'coach'), 'old-set-board': a('sign', 'board'), 'cardboard-letter': a('cutout'), 'seat-number': a('seat'), 'vendors-tray': a('tray'),
  box: a('box'), 'tin-of-stubs': a('box', 'stubs'), 'dads-rail': a('shirt', 'rail', {n: 3}), 'paper-map': a('map'), 'map-with-a-mark': a('map', 'mark'), 'road-map': a('map', 'road'),
  'the-diary': a('book', 'diary'), 'w-europe2002-diary': a('book', 'diary'), 'cash-book': a('book', 'ledger'), 'coach-ledger': a('book', 'ledger'), 'what-if-ledger': a('book', 'ledger', {mark: 'pencil'}), 'scout-notebook': a('book', 'spiral'), 'kit-log': a('book', 'log'),
  // "something he gave you", "a thing you made", "something from the road": the sentence does not say what, so it stays wrapped
  'w-thing': a('parcel'), keepsake: a('parcel', 'open'), 'last-keepsake': a('parcel', 'open'), 'road-thing': a('parcel', 'small'), 'thing-from-there': a('parcel', 'small'), 'from-the-other-years': a('parcel', 'old'), 'first-wage-thing': a('parcel', 'shop'), 'thing-you-made': a('parcel', 'open'),
  // ── nothing to hold: the sentence is the thing ──
  'the-usual': NOTHING, 'the-telling': NOTHING, 'the-tune': NOTHING, 'what-stayed': NOTHING, 'empty-shelf': NOTHING, 'my-place': NOTHING, 'dads-pace': NOTHING, 'debut-seen': NOTHING, 'yard-debut': NOTHING, 'drawer-memory': NOTHING, 'night-ticket': NOTHING,
  'the-evening-we-chose': NOTHING, 'the-road-home': NOTHING, 'the-last-away': NOTHING, 'the-moment': NOTHING, 'other-whistle': NOTHING, 'hand-signal': NOTHING, 'his-version': NOTHING,
  'w-memory-first-call-2010': NOTHING, 'w-cl2010-first-memory': NOTHING, 'w-cups2011-2012-memory': NOTHING, 'w-new-hall-first-memory': NOTHING, 'w-bloomfield2019-memory': NOTHING, 'w-basket2022-memory': NOTHING, 'w-derby2023-score-memory': NOTHING,
  'w-eurocup2025-trip': NOTHING, 'w-finale2026-memory': NOTHING, 'w-child-first-match-memory': NOTHING, 'w-ordinary-evening-memory': NOTHING,
}

/** what he carries for a while (`story.item.<kind>`) */
export const ITEM_ART: Readonly<Record<string, Art>> = {
  battery: a('battery', undefined, {n: 2}), bag: a('bag'), cloth: a('cloth', 'swatch'), bottle: a('bottle', undefined, {n: 2}), ticket: a('ticket', 'match', {n: 2}), scarf: a('scarf'), sticker: a('sticker'), tape: a('tape'), sandwich: a('food'), paint: a('paint'),
  coin: a('coin'), paper: a('newspaper'),
}
/** the bag's own slots (bag.ts) */
const SLOT_ART: Readonly<Record<string, Art>> = {scarf: a('scarf'), 'dads-scarf': a('scarf', 'old'), ticket: a('ticket', 'match'), pass: a('lanyard', 'press'), bag: a('bag'), batteries: a('battery', undefined, {n: 2})}

/** the things named while playing: a player's signature (drama/players.ts), a great night's stub and its back page (drama/great.ts) */
const FAMILY: readonly (readonly [RegExp, Art])[] = [
  [/^w-photo-/, a('photo', 'two')], [/^w-shirt-/, a('shirt', undefined, {mark: 'signed'})], [/^w-sticker-/, a('sticker', 'back', {mark: 'signed'})], [/^w-scarf-/, a('scarf', undefined, {mark: 'signed'})],
  [/^gn-paper-/, a('newspaper', 'back')], [/^gn-/, a('stub', 'match', {wear: 'fresh'})],
]
/** a kept thing's row (null: nobody wrote one; `tests/life-props.test.ts` holds that to none) */
export const keepArt = (id: string): Art | null => KEEP_ART[id] ?? FAMILY.find(([re]) => re.test(id))?.[1] ?? null
/** by the bag's ids: a slot, `keep:<id>`, `carry:<kind>` */
export const bagArt = (id: string): Art | null => id.startsWith('keep:') ? keepArt(id.slice(5)) : id.startsWith('carry:') ? ITEM_ART[id.slice(6)] ?? null : SLOT_ART[id] ?? null

/** the make of a ticket in a year: the bar code came to the turnstiles in the late nineties, the phone in the late tens */
export const eraOf = (year: number | null | undefined): Era => (!year || year < 1997 ? 'paper' : year < 2017 ? 'barcode' : 'phone')
/** a ticket in this street is bought at a window and torn at a gate, so it is printed in every year: a code on a phone only where the story says so (`era: 'phone'`). A phone itself is its year's */
export const eraFor = (art: Art, year: number | null | undefined): Era => art.era ?? (art.look !== 'phone' && eraOf(year) === 'phone' ? 'barcode' : eraOf(year))

/** this week's ticket: whole in his hand until the bar turns, its stub after (null: he has none) */
export const ticketNow = (o: {bought: boolean; through: boolean}): Art | null => (!o.bought ? null : o.through ? a('stub', 'match', {wear: 'fresh'}) : a('ticket', 'match', {wear: 'fresh'}))

/** what lands on the table with a card: what went in the Box, else the first thing the line itself names */
export type Insert = {id: string; art: Art; /** its name, when it has one (a kept thing) */ nameKey?: string; /** the year it was made, when it is not the street's */ year?: number | null}
/** two names of one thing: the card he is shown is the postcard he kept, the sheet in his hand is the sheet that came home */
const ONE_THING: readonly (readonly string[])[] = [['stub', 'ticket'], ['postcard', 'card'], ['sheet', 'paper:sheet'], ['key:string', 'thread:string']]
const sameThing = (x: Art, y: Art) => x.look === y.look || ONE_THING.some(g => { const is = (a: Art) => g.includes(a.look) || g.includes(`${a.look}:${a.v}`); return is(x) && is(y) })
export function insertOf(kept: readonly string[], line?: string | null, is: (id: string) => {look: Art | null; nameKey: string; year?: number | null} = id => ({look: keepArt(id), nameKey: `story.keep.${id}`})): Insert[] {
  const got = kept.flatMap((k): Insert[] => { const {look, nameKey, year} = is(k); return look ? [{id: k, art: look, nameKey, ...(year ? {year} : {})}] : [] })
  if (got.length >= 2) return got.slice(0, 2)
  // beside one kept thing, the first other thing the line names (never a second drawing of the same kind)
  const said = thingsIn(line ?? '').find(f => f.thing.art && !got.some(g => sameThing(g.art, f.thing.art!)))
  return said ? [...got, {id: said.thing.id, art: said.thing.art!}] : got
}

/** a thing's own small angle, off its id, never off a die: the shelf looks the same every time it is opened (THE WORKER) */
export const tiltOf = (id: string): number => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return ((Math.abs(h) % 9) - 4) * 1.1 }
/** the torn edge: a paper never tears straight, and this one always tore the same way. `n` points between two ends, each off by up to `amp` */
export function tearOf(id: string, n: number, amp: number): number[] {
  let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0
  let was = 0
  return Array.from({length: n}, () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; const r = ((h >>> 8) % 1000) / 500 - 1; was = was * 0.35 + r * 0.75; return Math.max(-1, Math.min(1, was)) * amp })
}
