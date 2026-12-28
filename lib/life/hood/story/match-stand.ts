/**
 * LIFE · the hood: THE STAND TALKS (rule life-football-is-the-spine; owner, 27.12.2026: "the stand … the talk with friends about
 * the match … the effect of the football is almost not felt"). While he stands and watches, the one at his shoulder and the
 * people in the row let a line fall over their heads, and the game goes on. Pure: which line, when.
 *
 *  · a line answers what is in front of him: the ball nearing a goal (`up`), an attack that came to nothing (`miss`), the
 *    minutes after a goal of ours that he saw (`after`), the first half settling (`early`), the last part of the match (`late`);
 *  · nobody says a score, a minute, a name or what will happen: nobody in a stand knows;
 *  · a line falls once in a life; the two voices take turns; a `light` one is never heard on a night the record says was lost.
 * GOLD EXTRA (invented, for the owner's review). Hebrew and Greek in `i18n/{he,el}.json`.
 */
import type {PersonId} from '../types'

export type StandWhen = 'early' | 'up' | 'miss' | 'after' | 'late'
export type StandRow = {id: string; by: PersonId | 'row'; when: StandWhen; from: number; to: number; light?: true}
type Flags = Readonly<Record<string, string | number | boolean>>

export const STAND_TALK: readonly StandRow[] = [
  {id: 'dad-e1', by: 'dad', when: 'early', from: 6, to: 14},
  {id: 'dad-e2', by: 'dad', when: 'early', from: 6, to: 14},
  {id: 'dad-e3', by: 'dad', when: 'early', from: 6, to: 16},
  {id: 'dad-u1', by: 'dad', when: 'up', from: 6, to: 14},
  {id: 'dad-u2', by: 'dad', when: 'up', from: 6, to: 99},
  {id: 'dad-m1', by: 'dad', when: 'miss', from: 6, to: 14},
  {id: 'dad-m2', by: 'dad', when: 'miss', from: 6, to: 99, light: true},
  {id: 'dad-m3', by: 'dad', when: 'miss', from: 6, to: 14},
  {id: 'dad-a1', by: 'dad', when: 'after', from: 6, to: 14},
  {id: 'dad-a2', by: 'dad', when: 'after', from: 6, to: 16},
  {id: 'dad-l1', by: 'dad', when: 'late', from: 6, to: 99},
  {id: 'dad-l2', by: 'dad', when: 'late', from: 6, to: 12},
  {id: 'dad-e4', by: 'dad', when: 'early', from: 15, to: 99},
  {id: 'dad-u3', by: 'dad', when: 'up', from: 15, to: 99},
  {id: 'dad-m4', by: 'dad', when: 'miss', from: 15, to: 99, light: true},
  {id: 'dad-l3', by: 'dad', when: 'late', from: 15, to: 99},
  {id: 'dad-a3', by: 'dad', when: 'after', from: 15, to: 99},
  {id: 'mate-e1', by: 'mate', when: 'early', from: 6, to: 14, light: true},
  {id: 'mate-e2', by: 'mate', when: 'early', from: 13, to: 30, light: true},
  {id: 'mate-e3', by: 'mate', when: 'early', from: 8, to: 99},
  {id: 'mate-e4', by: 'mate', when: 'early', from: 25, to: 99},
  {id: 'mate-u1', by: 'mate', when: 'up', from: 6, to: 99},
  {id: 'mate-u2', by: 'mate', when: 'up', from: 6, to: 99},
  {id: 'mate-u3', by: 'mate', when: 'up', from: 14, to: 99, light: true},
  {id: 'mate-m1', by: 'mate', when: 'miss', from: 6, to: 99},
  {id: 'mate-m2', by: 'mate', when: 'miss', from: 6, to: 99},
  {id: 'mate-m3', by: 'mate', when: 'miss', from: 14, to: 99},
  {id: 'mate-a1', by: 'mate', when: 'after', from: 6, to: 99},
  {id: 'mate-a2', by: 'mate', when: 'after', from: 14, to: 99},
  {id: 'mate-a3', by: 'mate', when: 'after', from: 6, to: 99},
  {id: 'mate-l1', by: 'mate', when: 'late', from: 6, to: 99},
  {id: 'mate-l2', by: 'mate', when: 'late', from: 14, to: 99},
  {id: 'mate-l3', by: 'mate', when: 'late', from: 18, to: 99},
  {id: 'neighbour-e1', by: 'neighbour', when: 'early', from: 6, to: 99},
  {id: 'neighbour-m1', by: 'neighbour', when: 'miss', from: 6, to: 99},
  {id: 'neighbour-l1', by: 'neighbour', when: 'late', from: 6, to: 99},
  {id: 'row-e1', by: 'row', when: 'early', from: 6, to: 99, light: true},
  {id: 'row-e2', by: 'row', when: 'early', from: 6, to: 99, light: true},
  {id: 'row-e3', by: 'row', when: 'early', from: 6, to: 99, light: true},
  {id: 'row-e4', by: 'row', when: 'early', from: 6, to: 99, light: true},
  {id: 'row-e5', by: 'row', when: 'early', from: 6, to: 99},
  {id: 'row-e6', by: 'row', when: 'early', from: 6, to: 99},
  {id: 'row-u1', by: 'row', when: 'up', from: 6, to: 99},
  {id: 'row-u2', by: 'row', when: 'up', from: 6, to: 99},
  {id: 'row-u3', by: 'row', when: 'up', from: 6, to: 99},
  {id: 'row-u4', by: 'row', when: 'up', from: 6, to: 99},
  {id: 'row-m1', by: 'row', when: 'miss', from: 6, to: 99, light: true},
  {id: 'row-m2', by: 'row', when: 'miss', from: 6, to: 99, light: true},
  {id: 'row-m3', by: 'row', when: 'miss', from: 6, to: 99},
  {id: 'row-m4', by: 'row', when: 'miss', from: 6, to: 99},
  {id: 'row-m5', by: 'row', when: 'miss', from: 6, to: 99, light: true},
  {id: 'row-a1', by: 'row', when: 'after', from: 6, to: 99},
  {id: 'row-a2', by: 'row', when: 'after', from: 6, to: 99},
  {id: 'row-a3', by: 'row', when: 'after', from: 6, to: 12},
  {id: 'row-l1', by: 'row', when: 'late', from: 6, to: 99},
  {id: 'row-l2', by: 'row', when: 'late', from: 6, to: 99, light: true},
  {id: 'row-l3', by: 'row', when: 'late', from: 6, to: 99},
  {id: 'row-l4', by: 'row', when: 'late', from: 6, to: 99},
]
export const STAND_WORDS: Record<string, string> = {
  'story.match.stand.dad-e1': 'Stand here. You see the whole pitch.',
  'story.match.stand.dad-e2': 'Don’t watch the ball. Watch the gap.',
  'story.match.stand.dad-e3': 'My father stood right over there.',
  'story.match.stand.dad-u1': 'Now. Look. Now.',
  'story.match.stand.dad-u2': 'Go on… go on…',
  'story.match.stand.dad-m1': 'Breathe. I forgot to as well.',
  'story.match.stand.dad-m2': 'I stood on your foot. Sorry.',
  'story.match.stand.dad-m3': 'Never mind. Stay with me.',
  'story.match.stand.dad-a1': 'Your ears all right? Good. Again!',
  'story.match.stand.dad-a2': 'Remember where you’re standing now.',
  'story.match.stand.dad-l1': 'Don’t ask me the time. Don’t.',
  'story.match.stand.dad-l2': 'Give me your hand. It’s for me.',
  'story.match.stand.dad-e4': 'My knees remember this step.',
  'story.match.stand.dad-u3': 'I can’t look. Tell me.',
  'story.match.stand.dad-m4': 'The doctor told me to stop this.',
  'story.match.stand.dad-l3': 'You used to hold my sleeve here.',
  'story.match.stand.dad-a3': 'I’m too old to jump. Did you see?',
  'story.match.stand.mate-e1': 'I can see! Wait. No. Now I can.',
  'story.match.stand.mate-e2': 'If I go quiet, pinch me.',
  'story.match.stand.mate-e3': 'Same places. Don’t move your feet.',
  'story.match.stand.mate-e4': 'We’re the old ones here now. Look.',
  'story.match.stand.mate-u1': 'Here it comes. Here it comes!',
  'story.match.stand.mate-u2': 'Nobody breathe.',
  'story.match.stand.mate-u3': 'Hold my scarf. No, hold me.',
  'story.match.stand.mate-m1': 'My heart just fell into my shoe.',
  'story.match.stand.mate-m2': 'I already had my arms up.',
  'story.match.stand.mate-m3': 'Same again. Only louder.',
  'story.match.stand.mate-a1': 'Whose hat is this?',
  'story.match.stand.mate-a2': 'I just kissed a man with a moustache.',
  'story.match.stand.mate-a3': 'Don’t sit. Nobody sits now.',
  'story.match.stand.mate-l1': 'Why is the clock so slow?',
  'story.match.stand.mate-l2': 'My voice is gone. Sing for me.',
  'story.match.stand.mate-l3': 'Whatever happens, we walk back together.',
  'story.match.stand.neighbour-e1': 'I brought seeds. Open your hand.',
  'story.match.stand.neighbour-m1': 'At my age you learn to wait.',
  'story.match.stand.neighbour-l1': 'I always cry here. Look ahead.',
  'story.match.stand.row-e1': 'You in front! Are you made of glass?',
  'story.match.stand.row-e2': 'Pass the seeds along. Along, I said!',
  'story.match.stand.row-e3': 'I’ve never left work this fast.',
  'story.match.stand.row-e4': 'My wife thinks I’m at the dentist.',
  'story.match.stand.row-e5': 'My brother’s place. He’s on his way.',
  'story.match.stand.row-e6': 'Look how green it is. Every time.',
  'story.match.stand.row-u1': 'Everybody up! Up!',
  'story.match.stand.row-u2': 'Shoot! Somebody shoot!',
  'story.match.stand.row-u3': 'Wait for it… wait…',
  'story.match.stand.row-u4': 'All of us! Push them!',
  'story.match.stand.row-m1': 'My grandmother puts that in!',
  'story.match.stand.row-m2': 'Ref! I’ll lend you my glasses!',
  'story.match.stand.row-m3': 'I can’t. I can’t. I’m looking.',
  'story.match.stand.row-m4': 'Leave it. We go again.',
  'story.match.stand.row-m5': 'Who’s got my sandwich?',
  'story.match.stand.row-a1': 'I don’t know you! Come here!',
  'story.match.stand.row-a2': 'My glasses! Nobody move!',
  'story.match.stand.row-a3': 'Make room for the boy! Let him see!',
  'story.match.stand.row-l1': 'How long is left? Don’t tell me.',
  'story.match.stand.row-l2': 'Nobody leaves! Where are you going?',
  'story.match.stand.row-l3': 'Sing! Let their legs hear it!',
  'story.match.stand.row-l4': 'My hands hurt. Good.',
}

/** seconds of quiet between two lines; the first one waits until he has looked around */
export const STAND_GAP = 19, STAND_FROM = 9
export const standKey = (r: StandRow): string => `story.match.stand.${r.id}`
export const standFlag = (id: string): string => `match:said:stand-${id}`
/** a line of the row is let fall by one of the two places in front of him */
export const rowSpot = (id: string): string => `row:${(id.charCodeAt(id.length - 1) % 2 ? -1.5 : 1.9).toFixed(1)}`

export type StandNow = {
  /** seconds since kick-off, and the match's length */ sec: number; seconds: number; /** where the break falls (a night of extra time has it earlier) */ half?: number
  /** what the pitch did since the last look, if anything */ ball: 'up' | 'miss' | null; /** what the last line answered */ was?: StandWhen | null
  /** when our last goal he saw came (sec) */ goalAt: number | null
  /** when the next recorded event comes (sec) */ next: number | null
  /** when somebody last spoke (sec), and whose voice it was */ lastAt: number; lastBy: string | null
  by: PersonId | null; age: number; lost: boolean
}
export function standWhen(o: StandNow): StandWhen | null {
  if (o.sec < STAND_FROM || o.sec > o.seconds - 9 || o.sec - o.lastAt < STAND_GAP || (o.next !== null && o.next - o.sec < 5)) return null
  const half = o.half ?? o.seconds / 2
  if (Math.abs(o.sec - half) < 9) return null // half-time has its own talk
  if (o.goalAt !== null && o.sec - o.goalAt < 32) return 'after'
  // (a third attack in a row is not news: in between, the stand talks about itself)
  if (o.ball && o.ball !== o.was) return o.ball
  // nothing to answer: after a longer quiet the stand talks by itself
  if (!o.ball && o.sec - o.lastAt < STAND_GAP * 1.7) return null
  return o.sec < half ? 'early' : o.sec > o.seconds * 0.72 ? 'late' : null
}
export function standLine(flags: Flags, o: StandNow): StandRow | null {
  const when = standWhen(o); if (!when) return null
  const rows = STAND_TALK.filter(r => r.when === when && (r.by === 'row' || r.by === o.by) && o.age >= r.from && o.age <= r.to && !(o.lost && r.light) && !flags[standFlag(r.id)])
  // (the voices take turns: whoever spoke last is not the first choice)
  return rows.find(r => (r.by === 'row') !== (o.lastBy === 'row' || o.lastBy === null)) ?? rows[0] ?? null
}
