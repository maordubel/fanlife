/**
 * LIFE · the hood — THE THINGS THE STORY SPEAKS OF (owner, 24.12.2026: a check "that goes word by word and confirms there is
 * a graphic element" for every thing in the story). Pure: the one noun table, read by the check
 * (`scripts/life/story/props.ts`) and by the game (the first thing a line names is drawn beside it).
 *
 * THE WORKER's rule (its boxObjects.ts): the words of the sentence say what the object is, and the first one named decides.
 * It reads the English line, whatever language is on the glass: the words are one table, so a thing is the same thing in Hebrew.
 * `not` holds the ways the same word is not a thing in a hand (a penalty box, a note sung, a yellow card).
 */
import type {Art} from './keepArt'

export type ThingWord = {id: string; re: RegExp; /** the same letters, another meaning */ not?: RegExp; /** how it is drawn; null: nothing draws it yet (the check lists it as open) */ art: Art | null}
const t = (id: string, words: string, art: Art | null, not?: string): ThingWord => ({id, re: new RegExp(`(?<![\\w-])(?:${words})(?![\\w-])`, 'gi'), ...(not ? {not: new RegExp(not, 'i')} : {}), art})

/** the longer name first: "season card" is never a card, "ticket stub" never a ticket */
export const THINGS: readonly ThingWord[] = [
  t('season-card', 'season (?:cards?|tickets?)', {look: 'card', v: 'season'}),
  t('member-card', 'member(?:’s|s’|ship|s)? cards?', {look: 'card', v: 'member'}),
  t('press-pass', 'press (?:pass|card)(?:es)?|lanyards?|accreditation', {look: 'lanyard', v: 'press'}),
  t('half-ticket', 'half (?:a |the |his |your )?tickets?|ticket stubs?|stubs?|torn ticket|half of the ticket', {look: 'stub'}),
  t('two-tickets', 'two tickets|both tickets|the tickets|tickets', {look: 'ticket', n: 2}, 'ticket(?:s)? (?:office|window|desk|booth)'),
  t('ticket', 'ticket', {look: 'ticket'}, 'ticket (?:office|window|desk|booth|queue)'),
  t('programme', 'programmes?', {look: 'programme'}, 'tv programme'),
  t('scarf', 'scar(?:f|ves)', {look: 'scarf'}),
  t('shirt', 'shirts?|jerseys?', {look: 'shirt'}),
  t('banner', 'banners?|bedsheets?|cloths?', {look: 'cloth', v: 'banner'}, 'cloth (?:cap|bag|over)|(?:table|tea|wash|damp|soft|wet) ?cloth'),
  t('flag', 'flags?', {look: 'cloth', v: 'flag'}, 'flag (?:up|goes up)|offside flag|linesman'),
  t('mosaic-sheet', 'mosaic sheets?|coloured (?:sheets?|cards?)', {look: 'sheet'}),
  t('keys', 'keys', {look: 'key', v: 'ring'}, 'keys (?:e|w)\\b'),
  t('key', 'key', {look: 'key'}, 'key (?:pass|moment|player|word)'),
  t('photo', 'photos?|photographs?|snapshots?|(?<=(?:a|his|her|your|the|this|that) )picture', {look: 'photo'}, '(?:in|out of|outside) the picture|picture (?:up|on the phone)|the whole picture'),
  t('aerial', 'aerials?', {look: 'radio'}),
  t('disc', '(?<=(?:his|a|the) )record(?= (?:under|to the b))', {look: 'disc'}),
  t('bucket', 'buckets?', {look: 'bucket'}, 'bucket list'),
  t('crate', 'crates?', {look: 'crate'}),
  t('shoes', 'shoes?', {look: 'shoes'}),
  t('slip', '(?<=(?:the|a|his|your) )slip(?! of)', {look: 'paper', v: 'slip'}, 'slip (?:out|in|past|away|through|by|it|under)'),
  t('postcard', 'postcards?', {look: 'postcard'}),
  t('sticker', 'stickers?', {look: 'sticker'}, 'sticker album'),
  t('album', '(?:sticker )?albums?', {look: 'album'}),
  t('packet', '(?:sticker )?packets?', {look: 'packet'}),
  t('cassette', 'cassettes?|tapes?|mixtapes?', {look: 'cassette'}, 'tape(?:d)? (?:it|the|them|up|down)|sticky tape|roll of tape|tape measure|with tape'),
  t('sticky-tape', 'sticky tape|roll of tape|with tape', {look: 'tape'}),
  t('radio', 'radios?|transistors?', {look: 'radio'}, 'radio (?:station|studio|show|voice)'),
  t('battery', 'batter(?:y|ies)', {look: 'battery'}),
  t('coin', 'coins?|loose change|small change', {look: 'coin'}),
  t('money', 'notes? (?:of|from) (?:the|his|your) (?:wallet|till)|banknotes?|wallets?|purses?|cash', {look: 'wallet'}, 'cash (?:desk|book|box)'),
  t('envelope', 'envelopes?', {look: 'envelope'}),
  t('letter', 'letters?', {look: 'letter'}, 'letters? (?:high|tall|wide|each|nobody|is yours|upside|at the)|(?:cardboard|big|small|first|wrong|missing|one|your|every|white|red|down|lost|other|last|the|of|black|block|capital|in|kept your) letters?|that letter'),
  t('notebook', 'notebooks?|diar(?:y|ies)|exercise books?|journals?', {look: 'book', v: 'diary'}),
  t('ledger', 'ledgers?|cash books?|logbooks?', {look: 'book', v: 'ledger'}),
  t('note', 'notes?|slips? of paper|scraps? of paper|piece of paper', {look: 'paper', v: 'note'}, 'notes? (?:of|in) (?:the )?(?:song|tune|voice)|two notes|three notes|right note|last note|first note|high note|wrong note|holds? (?:the|a) note|take note|hit(?:s)? the note'),
  t('list', 'lists?|rota', {look: 'paper', v: 'list'}, 'listen'),
  t('receipt', 'receipts?|the bill', {look: 'receipt'}),
  t('ballot', 'ballots?|ballot slip|coupons?|forms?', {look: 'paper', v: 'slip'}, '(?:good|bad|in|on|of|same|our|their|his) form|form (?:a|an|up|the)|forms (?:a|an|up|the)'),
  t('clipping', 'clippings?|cuttings?|the headline', {look: 'clipping'}),
  t('newspaper', 'newspapers?|the papers?|sports pages?|sunday papers?', {look: 'newspaper'}, 'the paper (?:cup|map|bag|sheet|ticket)|paper round'),
  t('fanzine', 'fanzines?|zines?|first issue', {look: 'book', v: 'zine'}),
  t('poster', 'posters?', {look: 'poster'}),
  t('leaflet', 'leaflets?|flyers?', {look: 'paper', v: 'leaflet'}),
  t('map', 'maps?', {look: 'map'}),
  t('calendar', 'calendars?|fixture lists?', {look: 'paper', v: 'calendar'}),
  t('drawing', 'drawings?|sketch(?:es)?', {look: 'sketch'}, 'drawing (?:a|the|on|it|with|lines|breath)'),
  t('drum', 'drums?|drumsticks?', {look: 'drum'}, 'drum(?:s)? (?:roll )?(?:his|her|their|your) fingers'),
  t('megaphone', 'megaphones?', {look: 'megaphone'}),
  t('microphone', 'microphones?|mics?', {look: 'mic'}),
  t('headphones', 'headphones?|headsets?', {look: 'headphones'}),
  t('whistle', 'whistles?', {look: 'whistle'}, '(?:final|last|first|half-time|half time|before the|after the|until the|till the|to the|at the|by the|other|second|of the|with the|for the|and the|the|no|only a|they|he|you|to|or|one) whistle|whistles? (?:goes|blows|went|the|at|through|past|from|in|on|to)|whistle’s|whistle has'),
  t('bib', 'bibs?|hi-vis|vests?', {look: 'bib'}),
  t('badge', 'badges?|pins?', {look: 'badge'}, 'pins? (?:it|the|up|down|him)|crest'),
  t('trophy', 'troph(?:y|ies)', {look: 'trophy'}),
  t('flask', 'flasks?|thermos', {look: 'flask'}),
  t('cup', 'mugs?|(?<=(?:the|two|three|his|your) )cups(?! (?:final|he|we|they))|paper cups?|cups? of (?:tea|coffee)|coffees?|teas?|plastic cups?|the cup (?:off|from) (?:the|his) flask|glasses of tea|glass of tea', {look: 'cup', v: 'mug'}),
  t('bottle', 'bottles?|cans? of (?:cola|drink|beer)|empties', {look: 'bottle'}),
  t('sandwich', 'sandwich(?:es)?|pitas?|toasties?|koulouri', {look: 'food'}),
  t('seeds', 'seeds|sunflower seeds|peanuts', {look: 'seeds'}),
  t('sweets', 'crisps|sweets|chewing gum|ice creams?|chocolate(?: bar)?', {look: 'packet', v: 'sweets'}),
  t('cake', 'cakes?', {look: 'cake'}),
  t('box', 'shoebox(?:es)?|cardboard box(?:es)?|the box|a box|your box|biscuit tins?|tins?|the tin', {look: 'box'}, 'penalty|(?:in|into|inside|edge of|outside) the box (?:and|from|with a)|ticket box|phone box|box office|tin (?:roof|sheet)|yard box|score box|six-yard|empty box on'),
  t('bag', 'bags?|rucksacks?|backpacks?|kit bags?|satchels?', {look: 'bag'}, 'bags of (?:time|noise)'),
  t('suitcase', 'suitcases?', {look: 'suitcase'}),
  t('parcel', 'parcels?|gifts?|wrapped', {look: 'parcel'}, 'wrapped (?:round|around|in his|in the|his)|gift (?:for|of) '),
  t('phone', 'phones?|mobiles?|receivers?|screens?', {look: 'phone'}, 'phone (?:rings|box|call|number|card)|phone-in|by phone|on the phone|big screen|(?:the|café|tv) screen'),
  t('phonecard', 'phone ?cards?', {look: 'card', v: 'phone'}),
  t('camera', 'cameras?', {look: 'camera'}, 'tv camera|cameras? (?:pan|cut|stay)|security camera|on camera|the camera stays'),
  t('television', 'televisions?|tvs?|the telly', {look: 'tv'}),
  t('clock', 'watch(?:es)? on (?:his|your|her) wrist|wristwatch(?:es)?|stopwatch(?:es)?|alarm clocks?|wall clock', {look: 'clock'}),
  t('paint', 'paint(?:brush(?:es)?)?|brush(?:es)?|spray cans?|rollers?|tins? of paint', {look: 'paint'}, 'paints? (?:it|the wall|over|a)|brush(?:es)? (?:past|off|the|it)|spare paint'),
  t('chalk', 'chalk', {look: 'chalk'}, 'chalked'),
  t('pen', 'pens?|pencils?|markers?|biros?', {look: 'pen'}, 'in pencil|in pen|marker(?:s)? (?:his|to)'),
  t('book', 'books?', {look: 'book', v: 'book'}, 'books? (?:it|him|a|the|two|us)|booked'),
  t('ball', '(?:foot)?balls?', {look: 'ball'}, 'football (?:club|match|is|was|fan|supporter|ground|shirt|team|season|song|man|people|history|talk|on)|(?:about|of|watch(?:ing)?|play(?:ing|ed|s)?|love|and|no|the|to|at|than|for|like) football'),
  t('boots', 'boots?|trainers?|laces?|shoelaces?', {look: 'boots'}, 'boot of|(?:his|her|your|my|team) trainer|to boot'),
  t('coat', 'coats?|jackets?|raincoats?|jumpers?|hood(?:ie)?s?', {look: 'coat'}, 'the hood|coats? of (?:paint|white)'),
  t('cap', 'caps?|hats?|beanies?|paper hat', {look: 'cap'}, 'bottle caps?|\\d+ caps|caps? (?:for|won)'),
  t('flare', 'flares?|smoke bombs?', {look: 'flare'}, 'flares? up'),
  t('torch', 'torch(?:es)?|flashlights?|lighters?|match(?:es)? (?:box|stick)|matchbox(?:es)?|candles?', {look: 'torch'}),
  t('guitar', 'guitars?', {look: 'guitar'}),
  t('ring', '(?:two|the|a|wedding|her|his) rings?', {look: 'rings'}, 'ring(?:s)? (?:of|road|came|at|to|and|it|is)|key ring|ring you|first ring|same ring|last ring|agreed ring|one ring'),
  t('thread', 'threads?|a string|wool', {look: 'thread'}, 'string of|thread of (?:the|a) (?:story|talk)|tunes? a string|thread (?:the|it|your)|broken string|a string (?:broke|snap|go)'),
  t('tray', 'trays?', {look: 'tray'}),
  t('passport', 'passports?', {look: 'card', v: 'passport'}),
  t('licence', '(?:driving )?licen[cs]es?', {look: 'card', v: 'licence'}),
  t('sign', '(?<=(?:a|the|that|his|your) )sign(?! (?:of|on|up|it|that))|(?:cardboard|shop|kiosk’s|coach|wooden|hand-painted) signs?', {look: 'sign'}),
  t('sheet', 'sheets?(?: of (?:paper|card))?', {look: 'paper', v: 'sheet'}, 'sheet metal|team ?sheet|bed ?sheets?|clean sheet|sheets of rain'),
  t('team-sheet', 'team ?sheets?|line-?up sheets?', {look: 'paper', v: 'list'}),
  t('card', 'cards?', {look: 'card'}, '(?:yellow|red|birthday) cards?|cards? game|game of cards|play(?:ing|s)? cards|on the cards'),
  t('medal', 'medals?', {look: 'medal'}),
  t('glasses', 'glasses|spectacles|binoculars', {look: 'glasses'}, 'glasses of'),
  t('blanket', 'blankets?|cushions?', {look: 'cloth', v: 'blanket'}),
  t('ladder', 'ladders?', {look: 'ladder'}, 'ladder of'),
  t('rope', 'ropes?|cables?', {look: 'thread', v: 'rope'}),
  t('tool', 'hammers?|screwdrivers?|scissors|needles?|pliers|spanners?', {look: 'tools'}),
  t('laptop', 'laptops?|computers?|keyboards?|tablets?', {look: 'laptop'}),
  t('plate', 'plates?|bowls?|spoons?|(?:a|the|big|her|soup) pots?|pans?|lids?', {look: 'pot'}, 'pan(?:s)? (?:across|to)|number plates?|flower pots?|lid on|bowl of the (?:ground|stadium)|the lid'),
]

export type Found = {thing: ThingWord; at: number; word: string}
/** every thing a line names, in the order it names them, once each */
export function thingsIn(text: string): Found[] {
  const line = text.replace(/\{[^}]*\}/g, ' '), hits: Found[] = [], took: [number, number][] = []
  for (const thing of THINGS) for (const m of line.matchAll(thing.re)) {
    const at = m.index!, end = at + m[0].length
    if (took.some(([a, b]) => at < b && end > a)) continue
    // the other meaning is looked for round the word itself, never across the sentence
    if (thing.not) { const near = line.slice(Math.max(0, at - 22), end + 22), here = at - Math.max(0, at - 22), n = new RegExp(thing.not.source, 'gi'); if ([...near.matchAll(n)].some(x => x.index! < here + m[0].length && x.index! + x[0].length > here)) continue }
    took.push([at, end]); hits.push({thing, at, word: m[0]})
  }
  const seen = new Set<string>()
  return hits.sort((a, b) => a.at - b.at).filter(h => !seen.has(h.thing.id) && !!seen.add(h.thing.id))
}
/** the one thing a line is drawn with: the first it names that has a drawing */
export const thingIn = (text: string | null | undefined): Found | null => (text ? thingsIn(text).find(h => h.thing.art) ?? null : null)
