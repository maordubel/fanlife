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

export type ThingWord = {id: string; /** the word, with whatever stood before it in group 1 */ re: RegExp; /** the same letters, another meaning */ not?: RegExp; /** what has to stand right before the word for it to be the thing */ after?: RegExp; /** how it is drawn; null: nothing draws it yet (the check lists it as open) */ art: Art | null}
/* (no regex here looks behind itself: an iPhone older than iOS 16.4 cannot read a file that does) */
const t = (id: string, words: string, art: Art | null, not?: string | null, after?: string): ThingWord => ({id, re: new RegExp(`(^|[^\\w-])(?:${words})(?![\\w-])`, 'gi'), ...(not ? {not: new RegExp(not, 'i')} : {}), ...(after ? {after: new RegExp(`(?:^|[^\\w-])(?:${after}) $`, 'i')} : {}), art})

/** the longer name first: "season card" is never a card, "ticket stub" never a ticket */
export const THINGS: readonly ThingWord[] = [
  t('season-card', 'season (?:cards?|tickets?)', {look: 'card', v: 'season'}),
  t('member-card', 'member(?:’s|s’|ship|s)? cards?', {look: 'card', v: 'member'}),
  t('press-pass', 'press (?:pass|card)(?:es)?|lanyards?|accreditation', {look: 'lanyard', v: 'press'}),
  t('half-ticket', 'half (?:a |the |his |your )?tickets?|ticket stubs?|stubs?|torn ticket|half of the ticket|ticket(?= from that night)', {look: 'stub', v: 'match'}),
  t('two-tickets', 'two tickets|both tickets|the tickets|tickets', {look: 'ticket', n: 2}, 'tickets? (?:office|window|desk|booth)|cinema tickets'),
  t('ticket', 'ticket', {look: 'ticket'}, 'ticket (?:office|window|desk|booth|queue|woman|man|price)|cinema ticket|keep a ticket back for you|like a ticket'),
  t('programme', 'programmes?', {look: 'programme'}, 'tv programme'),
  t('scarf', 'scar(?:f|ves)', {look: 'scarf'}),
  t('shirt', 'shirts?|jerseys?', {look: 'shirt'}),
  t('their-banner', '(?:their|another group’s|somebody else’s) (?:banners?|flags?)|the banner(?=, one thread)', {look: 'cloth', v: 'theirs'}),
  t('banner', 'banners?|cloths?', {look: 'cloth', v: 'banner'}, 'cloth (?:cap|bag|over|and dry)|(?:table|tea|wash|damp|soft|wet|face) ?cloth|soft as cloth|wrapped in a cloth|you a cloth|a cloth\\. you dry|cloth and dry|on the cloth|cloth for the first week|leave the banner and walk'),
  t('bedsheet', 'bed ?sheets?|sheet’s corner|old sheets?|(?:under|fighting|and) a sheet|on a sheet(?! of)|sheet(?= (?:some(?:body|one) painted|on your shoulder|in the cupboard))|(?:carry|take|aside:) the sheet|the sheet (?:went|goes) up (?:level|flat)|a sheet, three', {look: 'cloth', v: 'sheet'}),
  t('flag', 'flags?', {look: 'cloth', v: 'flag'}, 'flag (?:up|goes up)|offside flag|linesman'),
  t('mosaic-sheet', 'mosaic sheets?|coloured (?:sheets?|cards?)', {look: 'sheet'}),
  t('keys', 'keys', {look: 'key', v: 'ring'}, 'keys (?:e|w)\\b'),
  t('key', 'key', {look: 'key'}, 'key (?:pass|moment|player|word|bowl)|press a key|another key|key turns|every key'),
  t('photo', 'photos?|photographs?|snapshots?', {look: 'photo'}),
  t('picture', 'picture', {look: 'photo'}, '(?:in|into|out of|outside) the picture|picture (?:up|on the phone|did not|stopped|is back|wakes|stands|in your head|with its)|the whole picture|on the picture|lighter picture|see the picture|your picture', 'a|his|her|your|the|this|that|another'),
  t('aerial', 'aerials?', {look: 'radio'}),
  t('disc', 'record(?= (?:under|to the b))', {look: 'disc'}, null, 'his|a|the'),
  t('bucket', 'buckets?', {look: 'bucket'}, 'bucket list'),
  t('crate', 'crates?', {look: 'crate'}),
  t('shoes', 'shoes?', {look: 'shoes'}),
  t('slip', 'slip(?! of)', {look: 'paper', v: 'slip'}, 'slip (?:out|in|past|away|through|by|it|under)', 'the|a|his|your|order|betting|winning'),
  t('postcard', 'postcards?', {look: 'postcard'}),
  t('sticker', 'stickers?', {look: 'sticker'}, 'sticker album'),
  t('album', '(?:sticker )?albums?', {look: 'album'}),
  t('packet', '(?:sticker )?packets?', {look: 'packet'}),
  t('sticky-tape', 'sticky tape|pull the tape(?= across)|bit of tape|isn[’\']t much tape|and that was the tape|got the tape(?=\\? the box)|hand over the tape|roll of tape|with tape|(?:cut|wet) the tape|the tape(?= has gone)|the tape(?= on his watch)|tape(?=, wet cloth)|the tape(?=\\. then the watch)|the tape(?=, take)', {look: 'tape'}),
  t('cassette', 'cassettes?|tapes?|mixtapes?|(?:cassette|tape) player', {look: 'cassette'}, 'tape(?:d)? (?:it|the|them|up|down)|tape measure|watch tape'),
  t('radio', 'radios?|transistors?', {look: 'radio'}, 'radio (?:station|studio|show|voice)|louder than the radio'),
  t('battery', 'batter(?:y|ies)', {look: 'battery'}),
  t('coin', 'coins?|loose change|small change', {look: 'coin'}),
  t('money', 'notes? (?:of|from) (?:the|his|your) (?:wallet|till)|banknotes?|wallets?|purses?|cash', {look: 'wallet'}, 'cash (?:desk|book|box)'),
  t('envelope', 'envelopes?', {look: 'envelope'}),
  t('letter', 'letters?', {look: 'letter'}, 'letters and edges|letters? (?:high|tall|wide|each|nobody|is yours|upside|at the|once|and made|and make)|(?:cardboard|big|small|first|wrong|missing|one|your|every|white|red|down|lost|other|last|the|of|black|block|capital|in|kept your|crooked|those|\\d+|skip a|skipped a|at least a|corner of a|else’s|say) letters?|that letter'),
  t('notebook', 'notebooks?|diar(?:y|ies)|exercise books?|journals?', {look: 'book', v: 'diary'}),
  t('ledger', 'ledgers?|cash books?|logbooks?', {look: 'book', v: 'ledger'}),
  t('note', 'notes?|slips? of paper|scraps? of paper|piece of paper', {look: 'paper', v: 'note'}, 'notes? (?:of|in) (?:the )?(?:song|tune|voice)|two notes|three notes|leave a note at yours|(?:right|last|first|high|wrong|same|voice|each|long|low|every) notes?|middle of a note|holds? (?:the|a) note|take note|hit(?:s)? the note|note (?:hits|passed)|with the same note'),
  t('list', 'lists?|rota', {look: 'paper', v: 'list'}, 'listen'),
  t('receipt', 'receipts?|the bill', {look: 'receipt'}),
  t('ballot', 'ballots?|ballot slip|coupons?|forms?', {look: 'paper', v: 'slip'}, '(?:good|bad|in|on|of|same|our|their|his) form|(?:queues?|lines?|clouds?) forms?|form (?:a|an|up|the)|forms (?:a|an|up|the)'),
  t('clipping', 'clippings?|cuttings?|the headline', {look: 'clipping'}),
  t('newspaper', 'newspapers?|the papers?|sports pages?|sunday papers?', {look: 'newspaper'}, 'the papers? (?:cup|map|bag|sheet|ticket|strip|rolls?|into the shoe|stuck|was dry|got soft|by the till|tears|really say)|hold the paper|follow the paper|get the paper back|close on the paper|got the paper|paper round|something on the paper|under the papers|name on the paper|bench for the papers|read what the papers|office\\. the paper'),
  t('fanzine', 'fanzines?|zines?|first issue', {look: 'book', v: 'zine'}),
  t('poster', 'posters?', {look: 'poster'}),
  t('leaflet', 'leaflets?|flyers?', {look: 'paper', v: 'leaflet'}),
  t('map', 'maps?', {look: 'map'}, 'maps? (?:it|both|the|contributors)|overture maps'),
  t('calendar', 'calendars?|fixture lists?', {look: 'paper', v: 'calendar'}),
  t('drawing', 'drawings?|sketch(?:es)?', {look: 'sketch'}, 'drawing (?:a|the|on|it|with|lines|breath|two|himself)'),
  t('drum', 'drums?|drumsticks?', {look: 'drum'}, 'drum(?:s)? (?:roll )?(?:his|her|their|your) fingers'),
  t('megaphone', 'megaphones?', {look: 'megaphone'}),
  t('microphone', 'microphones?|mics?', {look: 'mic'}),
  t('headphones', 'headphones?|headsets?', {look: 'headphones'}),
  t('whistle-worn', 'whistle(?= round his neck)|whistle(?= back$)', {look: 'whistle'}),
  t('whistle', 'whistles?', {look: 'whistle'}, 'whistles? (?:goes|blows|went|at|through|past|from|in|to)|whistle’s (?:gone|gone off)|whistle has|only a whistle', 'a|his|your|grandpa’s|coach’s|tin|plastic|old|found'),
  t('bib', 'bibs?|hi-vis|vests?', {look: 'bib'}, 'in its vests'),
  t('badge', 'badges?|pins?', {look: 'badge'}, 'pins? (?:it|the|up|down|him|a|in)|crest|put the pin'),
  t('trophy', 'troph(?:y|ies)', {look: 'trophy'}),
  t('flask', 'flasks?|thermos', {look: 'flask'}),
  t('cup', 'mugs?|paper cups?|cups? of (?:tea|coffee)|coffees?|teas?|plastic cups?|the cup (?:off|from) (?:the|his) flask|glasses of tea|glass of tea', {look: 'cup', v: 'mug'}, 'tea (?:towel|hut|room|cloth|time|lady|break|stand)|coffee (?:house|shop|table)'),
  t('cups', 'cups(?! (?:final|he|we|they))', {look: 'cup', v: 'mug'}, 'cups (?:won|and leagues)', 'the|two|three|his|your|coffee'),
  t('bottle', 'bottles?|cans? of (?:cola|drink|beer)|(?:the|of) empties|empties$', {look: 'bottle'}, 'bottle (?:caps?|tops?)'),
  t('pita', '(?:half a )?pitas?', {look: 'food', v: 'pita'}),
  t('sandwich', 'sandwich(?:es)?|toasties?|koulouri', {look: 'food'}),
  t('seeds', 'seeds|sunflower seeds|peanuts', {look: 'seeds'}),
  t('sweets', 'crisps|sweets|chewing gum|ice creams?|chocolate(?: bar)?', {look: 'packet', v: 'sweets'}),
  t('cake', 'cakes?', {look: 'cake'}),
  t('tin', '(?:biscuit |collection )?tins?', {look: 'box', v: 'tin'}, 'tins? (?:roof|sheet|can|of paint|whistle|mug)|two tins|paint(?:’s)? (?:tin|at the)|one tin is enough'),
  t('box', 'shoebox(?:es)?|cardboard box(?:es)?|the box|a box|your box', {look: 'box'}, 'a box could do|penalty|(?:in|into|inside|edge of|outside|to) the box (?:and|from|with a)|ticket box|phone box|box office|yard box|score box|six-yard|empty box on|voice in the box|nobody in the box|hear the box|passes (?:to|and) the box|the box opens|a box to fit|copy in the box|goes in the box\\. he will|^[“"]?the box\\.[”"]?$|\\bthe box\\. (?:his debut|headphones|earpiece)|shutters, the box'),
  t('shop-bag', '(?:shopping|paper|plastic|carrier|bin) bags?|a bag of (?:food|shirts)|two bags in each hand|too many bags|bags on the pavement|add to bag|bag of bread', {look: 'bag', v: 'shop'}, 'bin bags? (?:of )?noise'),
  t('bag', 'bags?|rucksacks?|backpacks?|kit bags?|satchels?', {look: 'bag'}, 'bags of (?:time|noise)'),
  t('suitcase', 'suitcases?', {look: 'suitcase'}),
  t('parcel', 'parcels?|gifts?', {look: 'parcel'}, 'gift (?:for|of) |(?:that is|that’s|accept) a gift'),
  t('wall-phone', 'phone in the hall|(?:wall|hall|kiosk|house|office) phones?|phones? (?:with a dial|on the wall)|the kiosk has a phone|contracts, a phone|phone’s free|by the phone', {look: 'phone', v: 'wall'}),
  t('receiver', 'receivers?', {look: 'radio'}, 'wide receiver|lifts? the receiver'),
  t('mobile', 'mobiles?|smartphones?', {look: 'phone', v: 'mobile'}),
  t('phone', 'phones?', {look: 'phone'}, 'phone (?:box|call|number|card)|phone-in|by phone|on the phone'),
  t('phonecard', 'phone ?cards?', {look: 'card', v: 'phone'}),
  t('camera', 'cameras?', {look: 'camera'}, 'tv camera|cameras? (?:pan|cut|stay|leave|bag)|security camera|on camera|the camera stays|switches the camera|invert camera|calms the camera|or to the camera'),
  t('television', 'televisions?|tvs?|the telly', {look: 'tv'}),
  t('clock', 'watch(?:es)? on (?:his|your|her) wrist|wristwatch(?:es)?|stopwatch(?:es)?|alarm clocks?|wall clock', {look: 'clock'}, 'mimes? a stopwatch'),
  t('paint', 'paint(?:brush(?:es)?)?|brush(?:es)?|spray cans?|rollers?|tins? of paint', {look: 'paint'}, 'paints? (?:it|the wall|over|a)|brush(?:es)? (?:past|off|the|it)|spare paint'),
  t('chalk', 'chalk', {look: 'chalk'}, 'chalked|chalk it up|chalk (?:line|goal)'),
  t('pen', 'pens?|pencils?|markers?|biros?', {look: 'pen'}, 'in pencil|in pen|marker(?:s)? (?:his|to)'),
  t('book', 'books?', {look: 'book', v: 'book'}, 'books? (?:it|him|a|the|two|us|on)|booked|(?:before|when|if|can|to) (?:i|you|we) book|on the books|in the books'),
  t('ball', 'balls?|footballs|(?:a|orange|old|flat|new|real) football', {look: 'ball'}, 'football (?:club|match|is|was|fan|supporter|ground|shirt|team|season|song|man|people|history|talk|on|pitch|boots|life)|paper ball|ball game|give you the ball back|crystal ball'),
  t('boots', 'boots?|trainers?|laces?|shoelaces?', {look: 'boots'}, 'boot of|(?:his|her|your|my|team) trainer|to boot'),
  t('coat', 'coats?|jackets?|raincoats?|jumpers?|hood(?:ie)?s?', {look: 'coat'}, 'the hood|coats? of (?:paint|white)'),
  t('cap', 'caps?|hats?|beanies?|paper hat', {look: 'cap'}, 'bottle caps?|lens cap|pull the cap|\\d+ caps|caps? (?:for|won|up)'),
  t('flare', 'flares?|smoke bombs?', {look: 'flare'}, 'flares? up'),
  t('torch', 'torch(?:es)?|flashlights?|(?:a|the|his|her) lighters?|match(?:es)? (?:box|stick)|matchbox(?:es)?|candles?', {look: 'torch'}, 'a lighter (?:picture|touch|heart|load|step)'),
  t('guitar', 'guitars?', {look: 'guitar'}),
  t('ring', 'two rings|the ring(?= from your hand)|wedding rings?', {look: 'rings'}),
  t('string', 'on a string', {look: 'thread', v: 'string'}),
  t('thread', 'threads?', {look: 'thread'}, 'thread of (?:the|a) (?:story|talk)|thread (?:the|it|your|of fence)|lost the thread|(?:held|lose|pick up) the thread|thread’s gone|out of thread|different thread'),
  t('tray', 'trays?', {look: 'tray'}, '(?:into the|in its|in the|its|matching|same|wrong|right|cash|paint|return|three|two|choose the|the) trays?(?= (?:with (?:its|what)|that carries)|, not my|, exact|\\. exact|\\. she timed|\\. she found|s straight|s and a stack|s and order)|(?:into the|its|matching|same|wrong|cash|paint|return|three|above three|two) trays?|in its tray'),
  t('passport', 'passports?', {look: 'card', v: 'passport'}),
  t('licence', '(?:driving )?licen[cs]es?', {look: 'card', v: 'licence'}),
  t('sign', 'sign(?! (?:of|on|up|it|that))', {look: 'sign'}, 'look at (?:his|her) sign', 'a|the|that|his|your|cardboard|shop|kiosk’s|coach|wooden|hand-painted|platform'),
  t('signs', '(?:cardboard|shop|kiosk’s|coach|wooden|hand-painted) signs', {look: 'sign'}),
  t('team-sheet', 'team ?sheets?|line-?up sheets?', {look: 'paper', v: 'list'}),
  t('sheet', 'sheets?(?: of (?:paper|card))?', {look: 'paper', v: 'sheet'}, 'sheet metal|team ?sheet|clean sheet|sheets of rain'),
  t('card', 'cards?', {look: 'card'}, '(?:yellow|red|birthday) cards?|cards? game|game of cards|play(?:ing|s)? cards|on the cards|your cards? is'),
  t('medal', 'medals?', {look: 'medal'}),
  t('glasses', 'glasses|spectacles|binoculars', {look: 'glasses'}, 'glasses (?:of|line up)|clink glasses|two glasses|wash the glasses'),
  t('blanket', 'blankets?|cushions?', {look: 'cloth', v: 'blanket'}),
  t('ladder', 'ladders?', {look: 'ladder'}, 'ladder of'),
  t('rope', 'ropes?|cables?', {look: 'thread', v: 'rope'}),
  t('scissors', 'scissors', {look: 'tools', v: 'scissors'}),
  t('needle', 'needles?', {look: 'tools', v: 'needle'}, 'needle finds|the needle (?:drops|jumps|down)'),
  t('tool', 'hammers?|screwdrivers?|pliers|spanners?', {look: 'tools'}, 'like a hammer'),
  t('laptop', 'laptops?|computers?|keyboards?|tablets?', {look: 'laptop'}),
  t('spoon', 'spoons?', {look: 'plate', v: 'spoon'}, 'last spoon'),
  t('plate', 'plates?|bowls?', {look: 'plate'}, 'number plates?|white as a plate|bowl of the (?:ground|stadium)|plate chipped'),
  t('pot', '(?:a|the|big|her|soup) pots?|pans?', {look: 'pot'}, 'pan(?:s)? (?:across|to)|flower pots?|a pot lid|from the pot'),
]

export type Found = {thing: ThingWord; at: number; word: string}
/** the line says it is not there: "no ticket", "without the photo", "you never had a scarf". Nothing is drawn for a thing he has not got */
const ABSENT = /(?:^|[^\w’'-])(?:(?:no|instead of|nor|neither)(?: (?!but |only )[\w’'-]+){0,2}|without(?: [\w’'-]+){0,3}|not (?:taking|having|bringing|carrying) (?:a|an|the|any)|(?:not|never) (?:a|an|the|one|any|even|his|her|your|my|their)(?: [\w’'-]+)?|(?:not|never|nobody|[a-z]+n[’']t|cannot) (?:have|has|got|find|take|took|had|own|bring|buy|found|bought|taken|need)(?: [\w’'-]+){0,3}) $/i
/** the line only compares: "I wore it like a medal", "heavy as a box". The other thing is not there */
const SIMILE = /(?:^|[^\w-])(?:like|as) (?:a|an)(?: [\w’'-]+)? $/i
/** the same said after the word: "the picture you didn’t take", "“I’ve got a ticket.” (you haven’t)" */
const NEVER_WAS = /^ (?:you|he|she|they|we|I) (?:did|do|does|have|has)n[’']t |^[.”"]* \((?:you|he|she|they|we) (?:have|has)n[’']t\)/i
/** every thing a line names, in the order it names them, once each */
export function thingsIn(text: string): Found[] {
  const line = text.replace(/\{[^}]*\}/g, ' '), hits: Found[] = [], took: [number, number][] = []
  for (const thing of THINGS) for (const m of line.matchAll(thing.re)) {
    const at = m.index! + m[1]!.length, end = m.index! + m[0].length, before = line.slice(0, at)
    if (took.some(([a, b]) => at < b && end > a)) continue
    if (thing.after && !thing.after.test(before)) continue
    // the other meaning is looked for round the word itself, never across the sentence
    if (thing.not) { const from = Math.max(0, at - 26), near = line.slice(from, end + 26), here = at - from, n = new RegExp(thing.not.source, 'gi'); if ([...near.matchAll(n)].some(x => x.index! < here + (end - at) && x.index! + x[0].length > here)) continue }
    took.push([at, end]); if (ABSENT.test(before) || SIMILE.test(/^an? /i.test(line.slice(at, end)) ? `${before}a ` : before) || NEVER_WAS.test(line.slice(end))) continue
    hits.push({thing, at, word: line.slice(at, end)})
  }
  const seen = new Set<string>()
  return hits.sort((a, b) => a.at - b.at).filter(h => !seen.has(h.thing.id) && !!seen.add(h.thing.id))
}
/** the one thing a line is drawn with: the first it names that has a drawing */
export const thingIn = (text: string | null | undefined): Found | null => {
  if (!text) return null
  // the street asks again on every frame a line is up; a line is read once
  let f = READ.get(text); if (f === undefined) { f = thingsIn(text).find(h => h.thing.art) ?? null; READ.set(text, f) }
  return f
}
const READ = new Map<string, Found | null>()
