/**
 * LIFE · the hood — THE PEOPLE ARE THE WORKER'S PEOPLE (owner, 1.12.2026: "the characters must be based on the characters we
 * have in THE WORKER, in look, in personality and in characterisation; stick to the characterisation and the look there, for
 * every character"; rule life-cast-is-the-workers).
 *
 * Pure data and a few readers; no React, no three.js. One cast for every club:
 *   - on `hapoel-tel-aviv` they are THE WORKER's own people, by THE WORKER's names and plates, as they are (rule life-worker-art);
 *   - on every other club they are the same people (role, temperament, relationships, relative age, humour, the shape of the
 *     look), with the local first name the owner's directors' book (1.12.2026) casts for that club, else the club pack's own
 *     name, else `hood.cast.<town>.<who>`, else `hood.cast.<people>.<who>`; wearing
 *     their own club (`club` / `club2` in a look are the club's own colours, read from its skin by the renderer), never a Hapoel
 *     place, never a WORKER plate.
 * Sources, read from THE WORKER (maordubel/The-Worker): `lib/life/characters.ts` (the registry, provenance, forbidden ids),
 * `docs/life/LIFE-SCREENPLAY-BIBLE-2026-09-27.md` §5 (dramatic roles) and §6 (relationship memory), `docs/life/CAST-ACCURACY-
 * 2026-09-27.md`, `lib/life/world/castFigures.ts` (bodies and plates by year), `lib/life/content/*` (how each one talks) and the
 * plates in `public/life/art` (identical in FAN LIFE). The map, person by person: `docs/life/cast-from-the-worker.md`.
 * Only `fiction` rows are here: composite, real and open-history people are never a face, never in private talk, never on
 * another club (`CAST_NEVER`), and THE WORKER's forbidden ids never appear.
 */
import type {PersonId} from './types'
import type {StageId} from './story/types'
import {CLUB_TOWN, TOWN_PEOPLE, type LifePeople, type LifeTown} from '@/lib/life/flowArtSpec'
import {BOOK_CLUBS} from './cast-words'

/** THE WORKER's own club: the only one that gets THE WORKER's names, plates and canon looks */
export const WORKER_CLUB = 'hapoel-tel-aviv'

/** everybody of the hood's life who is one of THE WORKER's people */
export const CAST_WHO = ['hero', 'dad', 'mum', 'mate', 'kiosk', 'neighbour', 'elder', 'amit', 'efi', 'keren', 'ilan', 'yonatan'] as const
export type CastWho = (typeof CAST_WHO)[number]

/** a colour in a look: a hex, or the club's own first / second colour (resolved from the skin, so every club wears its own) */
export type CastColour = `#${string}` | 'club' | 'club2'
export type CastGarment = {piece: string; colour: CastColour}
export type CastLook = {
  /** his age at the start of this stage of the hero's life (the hero's own age + the person's offset) */
  age: number
  build: 'slight' | 'slim' | 'average' | 'stocky' | 'heavy'
  /** metres */
  height: number
  hair: {style: string; colour: `#${string}`}
  /** moustache, stubble, glasses … ; what THE WORKER's plate of these years shows */
  face: readonly string[]
  wears: readonly CastGarment[]
  /** what he is seldom without in these years */
  carries?: readonly string[]
}
export type CastPerson = {
  who: CastWho
  /** THE WORKER's registry id (`lib/life/characters.ts`) */
  worker: string
  /** THE WORKER's name for him; printed only on THE WORKER's club */
  workerName: string
  /** always fiction: anybody else is not in this table (`CAST_NEVER`) */
  provenance: 'fiction'
  sex: 'm' | 'f'
  /** the hood's own person id when he has a body and talk in the street; null: data for the next rounds */
  person: PersonId | null
  /** the key a club pack names this person by (`club-packs/<id>/life/cast.json → names`) */
  packRole: string | null
  /** the canon look the asset pipeline built for him on THE WORKER's club (`public/life/assets/manifest.json`, family canon) */
  canonLook: string | null
  /** bible §5, in a line */
  role: string
  temperament: string
  /** bible §5: what he is FOR in the story */
  does: readonly string[]
  /** bible §6: what he is to the others */
  bonds: readonly {to: CastWho; is: string}[]
  /** how he talks, read from THE WORKER's own lines (the tone, never a copied sentence) */
  voice: {register: string; habits: readonly string[]}
  /** his age minus the hero's (THE WORKER: Kobi 38 when Pogi is 8) */
  ageOffset: number
  /** THE WORKER's plate by the hero's age (Pogi was born in 1978: plate year − 1978); THE WORKER's club only */
  faces: readonly (readonly [fromHeroAge: number, plate: string])[]
  /** the look in each stage of the hero's life */
  looks: Readonly<Record<StageId, CastLook>>
}

/* palette: muted and never yellow (rule 8 on THE WORKER's club, and nobody needs it elsewhere) */
const DARK = '#2a1d16', BLACK = '#1b1b1f', BROWN = '#5a3a22', GREY = '#8a8a90', SILVER = '#c9c6c0', ASH = '#b8ada0'
const WHITE = '#ece7de', CREAM = '#efe6d6', DENIM = '#3e5674', NAVY = '#1f2a4a', SLACKS = '#3a3f48', BURGUNDY = '#7a3a46', FLORAL = '#5a2a30', SLATE = '#5a6472'
const g = (piece: string, colour: CastColour): CastGarment => ({piece, colour})

export const HOOD_CAST: Readonly<Record<CastWho, CastPerson>> = {
  hero: {
    who: 'hero', worker: 'pogi', workerName: 'Pogi', provenance: 'fiction', sex: 'm', person: null, packRole: 'hero', canonLook: 'hta-pogi-8',
    role: 'The boy whose life it is. He grows up on screen; everybody else is measured by whether he shows up.',
    temperament: 'Curious, a little loose, quick to run off for a better view and quick to come back.',
    does: ['the eyes', 'the choices', 'later: the one his father needs'],
    bonds: [{to: 'dad', is: 'the man who taught him where to stand'}, {to: 'mate', is: 'the street, the ball, the trips'}, {to: 'neighbour', is: 'the door that always opens, with food behind it'}],
    voice: {register: 'short, a boy’s', habits: ['answers with a question', 'says less than he feels']},
    ageOffset: 0,
    faces: [[0, 'facePogi'], [12, 'faceHero80'], [18, 'faceHero90'], [32, 'facePogi32'], [38, 'facePogi40'], [45, 'facePogi47']],
    looks: {
      child: {age: 6, build: 'slight', height: 1.3, hair: {style: 'dark straight-curly, over the forehead', colour: DARK}, face: [], wears: [g('t-shirt with a small badge', 'club'), g('long jeans', DENIM), g('trainers', WHITE)], carries: ['a backpack']},
      teen: {age: 13, build: 'slim', height: 1.62, hair: {style: 'curly, longer, deliberately untidy', colour: DARK}, face: [], wears: [g('faded club t-shirt or a plain long-sleeve', 'club'), g('jeans or tracksuit bottoms', DENIM), g('cheap trainers', WHITE)], carries: ['the scarf']},
      young: {age: 19, build: 'slim', height: 1.78, hair: {style: 'dark curls', colour: DARK}, face: ['clean-shaven'], wears: [g('track jacket over a white t-shirt', NAVY), g('jeans', DENIM)], carries: ['the scarf']},
      adult: {age: 31, build: 'average', height: 1.78, hair: {style: 'dark curls, first grey from forty', colour: DARK}, face: ['stubble'], wears: [g('plain shirt', SLATE), g('jeans', DENIM)], carries: ['the scarf, always, from forty']},
    },
  },
  dad: {
    who: 'dad', worker: 'kobi', workerName: 'Kobi', provenance: 'fiction', sex: 'm', person: 'dad', packRole: 'dad', canonLook: 'hta-kobi',
    role: 'Not an NPC called Dad: the human clock of the childhood (tickets, the way, a back to stand behind, “right, we’re going”), and later the one who needs his son.',
    temperament: 'Gruff and warm at once; patient and amused across the table; hoarse and furious only when he has lost the boy in a crowd.',
    does: ['tickets', 'the way', 'a back to stand behind', '“right, we’re going”', 'small surprises', 'later: the one who needs him'],
    bonds: [{to: 'hero', is: 'his son; keeps the place beside him'}, {to: 'mum', is: 'forty years of not being asked twice'}, {to: 'neighbour', is: 'she has known him since before the boy was born, and worries whether he eats'}, {to: 'elder', is: 'the same end of the ground for years'}],
    voice: {register: 'short, dry, a newspaper folded in his hand', habits: ['orders that are really care (“stand where you stand; just stand”)', 'a question back instead of an answer', 'never explains why it matters', 'remembers what was promised and says so once']},
    ageOffset: 30,
    faces: [[0, 'faceKobi'], [12, 'faceKobi90'], [32, 'faceKobi62'], [39, 'faceKobi72']],
    looks: {
      child: {age: 36, build: 'average', height: 1.76, hair: {style: 'thick dark curls', colour: DARK}, face: ['heavy dark moustache'], wears: [g('denim jacket', DENIM), g('open-collar shirt', WHITE), g('jeans', DENIM)], carries: ['the newspaper', 'a pencil behind the ear', 'the radio']},
      teen: {age: 43, build: 'average', height: 1.76, hair: {style: 'dark curls', colour: BLACK}, face: ['heavy moustache'], wears: [g('track jacket', 'club'), g('polo shirt', WHITE), g('jeans', DENIM)], carries: ['the newspaper', 'the tickets']},
      young: {age: 49, build: 'average', height: 1.75, hair: {style: 'curls going grey', colour: GREY}, face: ['grey moustache'], wears: [g('checked shirt', CREAM), g('slacks', SLACKS)], carries: ['the newspaper']},
      adult: {age: 61, build: 'stocky', height: 1.74, hair: {style: 'white curls', colour: SILVER}, face: ['grey moustache', 'glasses from about seventy'], wears: [g('dark jacket', BLACK), g('shirt', CREAM), g('slacks', SLACKS)], carries: ['the newspaper', 'a stick only when the story says']},
    },
  },
  mum: {
    who: 'mum', worker: 'rachel', workerName: 'Rachel', provenance: 'fiction', sex: 'f', person: null, packRole: 'mum', canonLook: 'hta-rachel',
    role: 'Life outside the club: bread, money at home, worry, expectations; later the mirror the household holds up.',
    temperament: 'Tired, not angry. Arms folded in the doorway, one eyebrow up; she has seen what time it is.',
    does: ['bread', 'money at home', 'worry', 'expectations', 'later: the household’s mirror'],
    bonds: [{to: 'hero', is: 'the one who asks where he was, and has a job for him if he is bored'}, {to: 'dad', is: 'married to the matchday and to him'}],
    voice: {register: 'practical, a list in a sentence', habits: ['answers boredom with a chore', '“the main thing is you came back together”', 'homework first, evenings after']},
    ageOffset: 28,
    faces: [[0, 'faceRachel'], [12, 'faceRachel90'], [32, 'faceRachel60']],
    looks: {
      child: {age: 34, build: 'average', height: 1.62, hair: {style: 'dark curls to the shoulder', colour: DARK}, face: [], wears: [g('blouse', CREAM), g('cardigan', BURGUNDY), g('skirt', NAVY)], carries: ['bangles', 'a necklace']},
      teen: {age: 41, build: 'average', height: 1.62, hair: {style: 'dark curls', colour: DARK}, face: [], wears: [g('floral dress', FLORAL)], carries: ['a wristwatch she looks at']},
      young: {age: 47, build: 'average', height: 1.61, hair: {style: 'curls, first grey', colour: BROWN}, face: [], wears: [g('floral blouse', FLORAL), g('skirt', NAVY)]},
      adult: {age: 59, build: 'average', height: 1.6, hair: {style: 'grey curls', colour: GREY}, face: [], wears: [g('dark floral blouse', FLORAL), g('cardigan', BURGUNDY)]},
    },
  },
  mate: {
    who: 'mate', worker: 'ofir', workerName: 'Ofir', provenance: 'fiction', sex: 'm', person: 'mate', packRole: 'friend', canonLook: 'hta-ofir',
    role: 'The life of the lads: the ball, the nonsense, the trips, the excuses; the callbacks of grown-up life.',
    temperament: 'Cocky, impatient, loyal; first to the corner and the last to admit he waited.',
    does: ['the ball', 'nonsense', 'trips', 'excuses', 'adulthood callbacks'],
    bonds: [{to: 'hero', is: 'the friend who is there before you arrive'}, {to: 'amit', is: 'the other half of the gang; the one who reads, the one who plays'}, {to: 'efi', is: 'the older boy he follows to the hall'}],
    voice: {register: 'quick, teasing, street', habits: ['“and…? you coming or not?”', 'puts you in goal', 'saw it with his own eyes and says so']},
    ageOffset: 0,
    faces: [[0, 'faceOfir'], [12, 'faceOfir90'], [32, 'faceOfir40']],
    looks: {
      child: {age: 6, build: 'slight', height: 1.3, hair: {style: 'buzz cut', colour: BLACK}, face: [], wears: [g('track jacket', 'club'), g('shorts', NAVY), g('trainers', WHITE)]},
      teen: {age: 13, build: 'slim', height: 1.64, hair: {style: 'short crop', colour: BLACK}, face: [], wears: [g('t-shirt', 'club'), g('jeans', DENIM)]},
      young: {age: 19, build: 'slim', height: 1.75, hair: {style: 'short crop', colour: BLACK}, face: [], wears: [g('t-shirt', 'club'), g('jeans', DENIM)]},
      adult: {age: 31, build: 'average', height: 1.75, hair: {style: 'shaved, receding', colour: BLACK}, face: ['stubble'], wears: [g('button shirt', SLATE), g('jeans', DENIM)]},
    },
  },
  kiosk: {
    who: 'kiosk', worker: 'shopkeeper', workerName: 'Rafi', provenance: 'fiction', sex: 'm', person: 'kiosk', packRole: 'kiosk', canonLook: 'hta-kiosk',
    role: 'The most constant man of the life outside the family: the counter, the crates, the errands, fifteen years of small work.',
    temperament: 'Gruff, protective, counts everything twice; tells the boy to go home when the place is no place for him.',
    does: ['work', 'the crates and the errands', 'the papers', 'the street’s news before the radio'],
    bonds: [{to: 'hero', is: 'his first boss; knows who held the place'}, {to: 'dad', is: 'sells him his paper every week'}],
    voice: {register: 'gruff, a shopkeeper’s', habits: ['orders with the job inside them (“hold the tray, don’t stand still”)', '“you still here?”', 'counts it in front of you']},
    ageOffset: 50,
    faces: [[0, 'faceOldMan']],
    looks: {
      child: {age: 56, build: 'heavy', height: 1.72, hair: {style: 'grey, thinning', colour: GREY}, face: ['grey moustache', 'reading glasses pushed up on the head'], wears: [g('white short-sleeved shirt over a vest', WHITE), g('dark slacks', SLACKS)]},
      teen: {age: 63, build: 'heavy', height: 1.72, hair: {style: 'grey, thinning', colour: GREY}, face: ['grey moustache', 'reading glasses pushed up'], wears: [g('white short-sleeved shirt over a vest', WHITE), g('dark slacks', SLACKS)]},
      young: {age: 69, build: 'heavy', height: 1.71, hair: {style: 'white, thin', colour: SILVER}, face: ['white moustache', 'reading glasses'], wears: [g('white short-sleeved shirt', WHITE), g('dark slacks', SLACKS)]},
      adult: {age: 81, build: 'stocky', height: 1.69, hair: {style: 'white, thin', colour: SILVER}, face: ['white moustache', 'reading glasses'], wears: [g('cardigan', SLATE), g('dark slacks', SLACKS)]},
    },
  },
  neighbour: {
    who: 'neighbour', worker: 'batya', workerName: 'Batya', provenance: 'fiction', sex: 'f', person: 'neighbour', packRole: 'neighbour', canonLook: 'hta-neighbour',
    role: 'The older friend from the neighbourhood: a fun, devoted supporter; food, shortcuts, loving curses, the players as her own children, and worry for the father.',
    temperament: 'Loud, funny, warm, bossy about food; nobody leaves her door hungry or argues with her twice.',
    does: ['food', 'shortcuts', 'loving curses', 'the players as her children', 'worry for the father'],
    bonds: [{to: 'hero', is: 'one of her children too, “only from the stand”'}, {to: 'dad', is: 'has known him since before the boy was born; asks if he eats'}],
    voice: {register: 'loud, warm, teasing', habits: ['feeds you before she lets you talk', '“and if we lose, we eat anyway”', 'calls you skinny', 'never an archive, never a list: the street and the kitchen']},
    ageOffset: 33,
    faces: [[22, 'faceBatya']],
    looks: {
      child: {age: 39, build: 'stocky', height: 1.6, hair: {style: 'big curls', colour: BROWN}, face: ['a big smile'], wears: [g('dark top', BLACK), g('skirt', NAVY)], carries: ['bangles', 'a necklace']},
      teen: {age: 46, build: 'stocky', height: 1.6, hair: {style: 'big curls, ash blonde', colour: ASH}, face: ['a big smile'], wears: [g('dark top', BLACK), g('skirt', NAVY)], carries: ['bangles', 'a necklace', 'a covered dish']},
      young: {age: 52, build: 'stocky', height: 1.6, hair: {style: 'big ash-blonde curls', colour: ASH}, face: ['a big smile'], wears: [g('dark top', BLACK), g('skirt', NAVY)], carries: ['bangles', 'a necklace', 'a covered dish']},
      adult: {age: 64, build: 'stocky', height: 1.6, hair: {style: 'big ash-blonde curls', colour: ASH}, face: ['a big smile'], wears: [g('dark top', BLACK), g('skirt', NAVY)], carries: ['bangles', 'a necklace', 'a box of food for the road']},
    },
  },
  elder: {
    who: 'elder', worker: 'barry', workerName: 'Barry', provenance: 'fiction', sex: 'm', person: null, packRole: 'elder', canonLook: null,
    role: 'The old supporter of the same end: continuity; the man who keeps the boy beside him until his father comes.',
    temperament: 'Quiet, slim, unhurried; a transistor to his ear; says less than he knows.',
    does: ['continuity', 'the terrace', 'the radio', 'a place beside him'],
    bonds: [{to: 'hero', is: '“you’re his boy”: keeps him until his father comes'}, {to: 'dad', is: 'the same end of the ground for years'}],
    voice: {register: 'quiet, terse, the terrace', habits: ['“stand by me and keep quiet”', '“quiet, they’re reading the team”', 'his bus is always late']},
    ageOffset: 40,
    faces: [[8, 'faceBarry']],
    looks: {
      child: {age: 46, build: 'slim', height: 1.72, hair: {style: 'short, combed back', colour: BLACK}, face: [], wears: [g('plain shirt', 'club'), g('slacks', SLACKS)], carries: ['a transistor radio']},
      teen: {age: 53, build: 'slim', height: 1.72, hair: {style: 'short, combed back, greying', colour: GREY}, face: [], wears: [g('plain shirt', 'club'), g('slacks', SLACKS)], carries: ['a transistor radio']},
      young: {age: 59, build: 'slim', height: 1.71, hair: {style: 'short, grey, combed back', colour: GREY}, face: ['lined'], wears: [g('plain shirt', 'club'), g('slacks', SLACKS)], carries: ['a transistor radio']},
      adult: {age: 71, build: 'slim', height: 1.7, hair: {style: 'short, grey', colour: SILVER}, face: ['lined'], wears: [g('plain shirt', 'club'), g('jacket', BLACK)], carries: ['a transistor radio']},
    },
  },
  amit: {
    who: 'amit', worker: 'amit', workerName: 'Amit', provenance: 'fiction', sex: 'm', person: null, packRole: null, canonLook: 'hta-amit',
    role: 'The friend who is information: the newspaper, the phone call before the deadline, the plan.',
    temperament: 'Precise, a little dry, decides fast and wants you to decide.',
    does: ['information', 'the newspaper', 'the call at the right time', 'the gang (with the mate)'],
    bonds: [{to: 'mate', is: 'the gang’s other half'}, {to: 'hero', is: 'tells him what is true before the street does'}],
    voice: {register: 'clipped, practical', habits: ['times and deadlines', '“decide: what there is now, or right next week”', 'less “trust me”']},
    ageOffset: 0,
    faces: [[0, 'faceAmit'], [12, 'faceAmit90'], [32, 'faceAmit40']],
    looks: {
      child: {age: 6, build: 'slight', height: 1.3, hair: {style: 'dark, straight, side parting', colour: DARK}, face: ['no glasses'], wears: [g('track jacket', NAVY), g('t-shirt', 'club')], carries: ['the scarf']},
      teen: {age: 13, build: 'slim', height: 1.66, hair: {style: 'dark, straight', colour: DARK}, face: ['no glasses'], wears: [g('track jacket', NAVY), g('grey t-shirt', GREY)]},
      young: {age: 19, build: 'slim', height: 1.77, hair: {style: 'dark, straight', colour: DARK}, face: ['no glasses'], wears: [g('shirt', CREAM), g('jeans', DENIM)]},
      adult: {age: 31, build: 'average', height: 1.77, hair: {style: 'dark, combed', colour: DARK}, face: ['no glasses'], wears: [g('light blue shirt', '#9fb2c8'), g('trousers', SLACKS)]},
    },
  },
  efi: {
    who: 'efi', worker: 'efi', workerName: 'Efi', provenance: 'fiction', sex: 'm', person: null, packRole: null, canonLook: 'hta-efi',
    role: 'Four years older than the hero. The second home: the club’s hall, its people, its keys, the floor; work without glory. Teaches him to finish the work when everybody is already in the stand, and hands him a key only after he came back to help.',
    temperament: 'Steady and kind; the one who already knows what needs doing and does it.',
    does: ['the second home (the club’s own hall or ground; on THE WORKER’s club, Ussishkin)', 'people', 'keys', 'work without glory'],
    bonds: [{to: 'hero', is: 'takes him behind the doors'}, {to: 'mate', is: 'the older boy of the street'}],
    voice: {register: 'plain, a worker’s', habits: ['tells you where to stand and where to sing', '“now we eat”', 'asks why you look like you are apologising']},
    ageOffset: 4,
    faces: [[0, 'faceEfi'], [18, 'faceEfi96'], [32, 'faceEfi44']],
    looks: {
      child: {age: 10, build: 'slight', height: 1.42, hair: {style: 'big dark curls', colour: DARK}, face: [], wears: [g('plain t-shirt', 'club'), g('dark shorts', NAVY), g('scuffed trainers', WHITE)], carries: ['a ball under his arm']},
      teen: {age: 17, build: 'slim', height: 1.76, hair: {style: 'big dark curls', colour: DARK}, face: [], wears: [g('t-shirt', 'club'), g('shorts', NAVY)], carries: ['a ball']},
      young: {age: 23, build: 'average', height: 1.8, hair: {style: 'dark curls', colour: DARK}, face: [], wears: [g('track jacket', BLACK), g('club shirt', 'club')], carries: ['keys']},
      adult: {age: 35, build: 'average', height: 1.8, hair: {style: 'short, greying', colour: GREY}, face: ['stubble'], wears: [g('shirt', 'club'), g('jeans', DENIM)], carries: ['keys']},
    },
  },
  keren: {
    who: 'keren', worker: 'keren', workerName: 'Keren', provenance: 'fiction', sex: 'f', person: null, packRole: null, canonLook: 'hta-keren',
    role: 'Not a romance choice: a girl, then a woman, of the same street with her own schedule, her own limits and wants, who can say no to him and remembers his promises.',
    temperament: 'Direct, unhurried, not impressed; she asked how you are and meant it.',
    does: ['her own schedule', 'limits', 'wants', 'saying no', 'remembering promises'],
    bonds: [{to: 'hero', is: 'the same street for forty years; she remembers what he said'}],
    voice: {register: 'short, level', habits: ['“that’s what I said”', 'says she is not going, and why', 'tells you to go now if you are going']},
    ageOffset: 0,
    faces: [[0, 'faceKeren'], [12, 'faceKeren90'], [22, 'faceKeren40']],
    looks: {
      child: {age: 6, build: 'slight', height: 1.28, hair: {style: 'dark, in a ponytail', colour: DARK}, face: [], wears: [g('striped t-shirt', 'club'), g('shorts', NAVY), g('sandals', BROWN)]},
      teen: {age: 13, build: 'slim', height: 1.6, hair: {style: 'long dark curls', colour: DARK}, face: ['hoop earrings'], wears: [g('t-shirt', WHITE), g('jeans', DENIM)]},
      young: {age: 19, build: 'slim', height: 1.64, hair: {style: 'long dark curls, tied up', colour: DARK}, face: ['hoop earrings'], wears: [g('blouse', WHITE), g('jeans', DENIM)]},
      adult: {age: 31, build: 'average', height: 1.64, hair: {style: 'dark curls, tied up', colour: DARK}, face: ['hoop earrings'], wears: [g('top', BURGUNDY), g('jeans', DENIM)]},
    },
  },
  ilan: {
    who: 'ilan', worker: 'neighbour', workerName: 'Ilan', provenance: 'fiction', sex: 'm', person: null, packRole: null, canonLook: null,
    role: 'The neighbour through the wall: he hears the noise from next door; an invitation to listen to a match together changes the next talk on the stairs.',
    temperament: 'Dry, few words, a man of the stairwell; holds a ladder against an old wall.',
    does: ['the wall between two flats', 'the stairs', 'the shared broadcast'],
    bonds: [{to: 'dad', is: 'the neighbour of forty years'}, {to: 'neighbour', is: 'the same street, years later, side by side'}],
    voice: {register: 'two or three words', habits: ['answers a question with a shorter one', '“so there’s no match today?”']},
    ageOffset: 45,
    // THE WORKER draws him on Rafi's plate in 1986 and on a crowd stand-in from 2000: no approved face of his own (a gap, never invented)
    faces: [],
    looks: {
      child: {age: 51, build: 'average', height: 1.74, hair: {style: 'grey, short', colour: GREY}, face: ['moustache'], wears: [g('vest under an open shirt', WHITE), g('slacks', SLACKS)]},
      teen: {age: 58, build: 'average', height: 1.74, hair: {style: 'grey, short', colour: GREY}, face: ['moustache'], wears: [g('open shirt', CREAM), g('slacks', SLACKS)]},
      young: {age: 64, build: 'average', height: 1.73, hair: {style: 'white, short', colour: SILVER}, face: ['moustache'], wears: [g('cardigan', SLATE), g('slacks', SLACKS)]},
      adult: {age: 76, build: 'slim', height: 1.71, hair: {style: 'white, thin', colour: SILVER}, face: ['moustache'], wears: [g('cardigan', SLATE), g('slacks', SLACKS)], carries: ['a ladder, now and then']},
    },
  },
  yonatan: {
    who: 'yonatan', worker: 'yonatan', workerName: 'Yonatan', provenance: 'fiction', sex: 'm', person: null, packRole: null, canonLook: null,
    role: 'The friend from the other side: he supports the local rival and shares the music. Identity is complicated; conflict without a cartoon rivalry.',
    temperament: 'Easy, musical, stubborn about his own club; after a derby he can stay and play even when you disagree.',
    does: ['friendship across the rivalry', 'music', 'the world outside the bubble'],
    bonds: [{to: 'hero', is: 'a friend who wears the other colours'}],
    voice: {register: 'relaxed, a musician’s', habits: ['teases about the derby once, then lets it go', 'picks up the guitar instead of arguing']},
    ageOffset: 0,
    faces: [],
    looks: {
      child: {age: 6, build: 'slight', height: 1.3, hair: {style: 'dark, messy', colour: DARK}, face: [], wears: [g('t-shirt', SLATE), g('shorts', NAVY)]},
      teen: {age: 13, build: 'slim', height: 1.66, hair: {style: 'dark, longish', colour: DARK}, face: [], wears: [g('t-shirt', SLATE), g('jeans', DENIM)]},
      young: {age: 19, build: 'slim', height: 1.78, hair: {style: 'dark, longish', colour: DARK}, face: ['stubble'], wears: [g('shirt', SLATE), g('jeans', DENIM)], carries: ['a guitar case']},
      adult: {age: 31, build: 'slim', height: 1.78, hair: {style: 'dark, short', colour: DARK}, face: ['beard'], wears: [g('shirt', SLATE), g('jeans', DENIM)], carries: ['a guitar case']},
    },
  },
}

/**
 * THE WORKER's people who are never one of the hood's people, on any club (provenance composite / real / open-history, and
 * the real footballers and owners), and the ids THE WORKER's bible forbids outright. Read from THE WORKER's registry; the
 * test holds this list to `lib/life/characters.ts` so a new real row cannot slip in.
 */
export const CAST_NEVER: readonly string[] = [
  'yosef', 'melamed', 'asaf', 'yevgeny', 'neta-katamin', 'gur-katamin', // composite
  'michel', 'shachor', 'omer-hermesh', 'shalom-tikva', 'shavit-elimelech', 'shaul-eisenberg', 'eli-tabib', // real
  'ofer-yannay', // open-history
  'maor', 'assi', 'eyal-melamed', 'gabi', 'meir', 'tiki', 'yuri', // forbidden
]

/** the hood's person → his cast row */
export const CAST_OF_PERSON: Readonly<Record<PersonId, CastWho>> = {dad: 'dad', mate: 'mate', kiosk: 'kiosk', neighbour: 'neighbour'}

/**
 * The neighbour slot by the year the street is in (owner's directors' book, 1.12.2026): Ilan, the 1986 neighbour who hears the
 * match through the wall, until 1999; Batya from 2000. One person id (`neighbour`), so bonds and saves do not move.
 */
export const NEIGHBOUR_FROM_2000 = 2000
export function castWhoAt(person: PersonId, year: number | null | undefined): CastWho {
  const who = CAST_OF_PERSON[person]
  return who === 'neighbour' && typeof year === 'number' && year < NEIGHBOUR_FROM_2000 ? 'ilan' : who
}

/** the stage of the hero's life at an age */
export const stageAt = (age: number): StageId => (age >= 31 ? 'adult' : age >= 19 ? 'young' : age >= 13 ? 'teen' : 'child')

/** which town's people a club lives among (null: a club with no Flow town yet) */
export function castTown(club: string): {town: LifeTown | null; people: LifePeople | null} {
  const town = CLUB_TOWN[club] ?? null
  return {town, people: town ? TOWN_PEOPLE[town] : null}
}

/**
 * The words keys that name a person on a club, most particular first. THE WORKER's club: THE WORKER's name. Any other:
 * (the club pack's own name comes before these, in `castName`) the town's name, then the people's.
 */
export function castNameKeys(club: string, who: CastWho): string[] {
  if (club === WORKER_CLUB) return [`hood.cast.worker.${who}`]
  const book = BOOK_CLUBS.includes(club) ? [`hood.cast.club.${club}.${HOOD_CAST[who].worker}`] : []
  // the boy is named by the player; only the book suggests a local name for him
  if (who === 'hero') return book
  const {town, people} = castTown(club)
  return [...book, ...(town ? [`hood.cast.${town}.${who}`] : []), ...(people ? [`hood.cast.${people}.${who}`] : []), `hood.cast.north.${who}`]
}

/**
 * The first name a person goes by on a club, or null (the role's own word). The book's name comes first; then `pack`, the
 * club pack's names (`cast.json → names`), which count on every club but THE WORKER's (whose pack predates the canon and disagrees with it:
 * see docs/life/cast-from-the-worker.md). `word` reads a words key (it returns the key itself when there is none).
 */
export function castName(club: string, who: CastWho, pack: Readonly<Partial<Record<string, string>>> | null | undefined, word: (key: string) => string): string | null {
  const p = HOOD_CAST[who], keys = castNameKeys(club, who)
  // THE WORKER's club, then the book's casting of this club: those names first
  const first = keys[0] && (club === WORKER_CLUB || keys[0].startsWith('hood.cast.club.')) ? word(keys[0]) : null
  if (first && first !== keys[0]) return first
  if (club !== WORKER_CLUB && p.packRole) { const v = pack?.[p.packRole]; if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 24) }
  for (const k of keys) { const v = word(k); if (v && v !== k) return v }
  return null
}

/** the names a club's pack gives (its cast where a name is not the role's own word, then `given`, which also names Mum and Dad) */
export function packNamesOf(club: {cast?: Readonly<Record<string, {name: string; role: string}>>; given?: Readonly<Record<string, string>>}): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, m] of Object.entries(club.cast ?? {})) if (m && m.name && m.name !== m.role) out[k] = m.name
  for (const [k, v] of Object.entries(club.given ?? {})) if (typeof v === 'string' && v.trim()) out[k] = v.trim()
  return out
}

/** THE WORKER's plate of this person at the hero's age: THE WORKER's club only, and only from the year THE WORKER draws him */
export function castPlate(club: string, who: CastWho, heroAge: number, /** the street's year: Batya's plate only from 2000 */ year?: number | null): string | null {
  if (club !== WORKER_CLUB) return null
  if (who === 'neighbour' && typeof year === 'number' && year < NEIGHBOUR_FROM_2000) return null
  let stem: string | null = null
  for (const [from, plate] of HOOD_CAST[who].faces) if (heroAge >= from) stem = plate
  return stem ? `/life/art/${stem}.webp` : null
}

/** the look of a person at the hero's age (the same shape on every club; `club` colours are the club's own) */
export function castLook(who: CastWho, heroAge: number): CastLook & {stage: StageId; ageNow: number} {
  const stage = stageAt(heroAge), p = HOOD_CAST[who]
  return {...p.looks[stage], stage, ageNow: Math.max(0, heroAge + p.ageOffset)}
}

/** the canon look id the asset pipeline built for the hood's person on THE WORKER's club (`hta-*`), else null */
export const canonLookOf = (club: string, person: PersonId): string | null => (club === WORKER_CLUB ? HOOD_CAST[CAST_OF_PERSON[person]].canonLook : null)

/* ───────────── bible §6: the bond says how close; the memory says WHY ───────────── */

export const MEMORY_EVENTS = ['showed_up', 'left_early', 'kept_promise', 'broke_promise', 'came_back', 'asked_for_help', 'helped_me', 'declined_me', 'remembered', 'called_first'] as const
export type MemoryEvent = (typeof MEMORY_EVENTS)[number]

/**
 * The relationship memories a life has, read from the flags the story's aftermaths ALREADY write (no second store, no new
 * flag): each row says which flag (and value) means which event with whom. A flag here is one a mission sets; the test holds it.
 */
export const MEMORY_FROM_FLAGS: readonly {flag: string; v?: string | boolean; who: CastWho; event: MemoryEvent}[] = [
  {flag: 'story:hand-held', who: 'dad', event: 'showed_up'},
  {flag: 'story:night', v: 'with-dad', who: 'dad', event: 'showed_up'},
  {flag: 'story:took-dad', who: 'dad', event: 'showed_up'},
  {flag: 'story:shirt', v: 'with-dad', who: 'dad', event: 'helped_me'},
  {flag: 'story:dad-paid', who: 'dad', event: 'helped_me'},
  {flag: 'story:told-truth', who: 'dad', event: 'kept_promise'},
  {flag: 'story:lied-once', who: 'dad', event: 'broke_promise'},
  {flag: 'story:knows-dads-first', who: 'dad', event: 'remembered'},
  {flag: 'story:mate', v: 'back', who: 'mate', event: 'came_back'},
  {flag: 'story:mate-drifted', who: 'mate', event: 'left_early'},
  {flag: 'story:mate', v: 'reminded', who: 'mate', event: 'called_first'},
  {flag: 'story:owes-kiosk', who: 'kiosk', event: 'helped_me'},
  {flag: 'story:radio', v: 'next-door', who: 'neighbour', event: 'helped_me'},
  // an older save's "the club, or the promise" (a dinner promised next door, before 22.12.2026), as it was lived
  {flag: 'story:chose', v: 'promise', who: 'neighbour', event: 'kept_promise'},
  {flag: 'story:chose', v: 'club', who: 'neighbour', event: 'broke_promise'},
  // the promise to his mate, kept every way (22.12.2026): the mate remembers it
  {flag: 'story:chose', v: 'pair', who: 'mate', event: 'kept_promise'},
  {flag: 'story:chose', v: 'door', who: 'mate', event: 'kept_promise'},
  {flag: 'story:chose', v: 'seat', who: 'mate', event: 'kept_promise'},
  {flag: 'story:heard-her-story', who: 'neighbour', event: 'remembered'},
]

/** what this life remembers with a person, in the table's order (each event once) */
export function memoryOf(flags: Readonly<Record<string, unknown>>, who: CastWho): MemoryEvent[] {
  const out: MemoryEvent[] = []
  for (const m of MEMORY_FROM_FLAGS) {
    if (m.who !== who || out.includes(m.event)) continue
    const f = flags[m.flag]
    if (m.v === undefined ? !!f : f === m.v) out.push(m.event)
  }
  return out
}
