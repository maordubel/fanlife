/**
 * LIFE · the hood — CHECK-INS (owner, 17.12.2026: every character lovable, lived through memory and connection; research
 * manual R07 storylets, R08 quality-based narrative, R04 interruption and priority). Pure, club-agnostic.
 *
 * Between scenes the people of his life reach him: a note through the door when he is a boy, a text when he is a teenager,
 * a call when he is a man. Each one is a small storylet chosen by the state the life is in — which drama he lived, WHAT HE
 * ACTUALLY CHOSE there, how long ago, how fond and how trusting the person is — and it says back the real choice, never a
 * generic memory. Some move the person's own life on (an ambition, a shop, a byline, a last night), so they live when he is
 * not looking. Pacing rules (R05, R11): never during a conversation or an open plan, at most one a day, only while the
 * person is in his life (the cast book's window), and a check-in is read once.
 *
 * Words are English and carry no club, no date and no real person; the club's own street comes in through the local
 * placeholders (`{ground}`, `{walk}`, `{colour}` …, filled per club and year by local.ts).
 */
import type {Effect} from '../types'
/** the same flags as index.ts (kept local: index.ts imports these words) */
const dramaFlag = (id: string) => `dr:${id}`, affFlag = (who: string) => `aff:${who}`

export type How = 'note' | 'text' | 'call' | 'shout' | 'postcard'
export type CheckIn = {id: string; who: string; /** the drama it remembers */ after: string; /** the choice(s) it answers (absent: any) */ choice?: readonly string[]
  /** weeks after that drama, at the soonest */ wait?: number; /** it always comes this way */ how?: How; /** fondness at least (`aff:<who>`) */ fond?: number; line: string; fx?: Effect[]}

const ci = (id: string, who: string, after: string, choice: string | readonly string[] | null, line: string, o: Partial<CheckIn> = {}): CheckIn =>
  ({id, who, after, ...(choice ? {choice: typeof choice === 'string' ? [choice] : choice} : {}), line, ...o})

export const CHECK_INS: readonly CheckIn[] = [
  // BARRY: the man at the gate who remembers who was waiting
  ci('bar-dad', 'barry', 'gx-bar-01', 'dad', 'Saw your dad on the steps at {ground} today. Same place. He looked over at the gate twice. I think he was looking for you.'),
  ci('bar-nobody', 'barry', 'gx-bar-01', 'nobody', '“Nobody,” you said. Next time somebody is. I’ll be on the gate.', {fx: [{flag: 'promise:barry-gate', v: 'made'}]}),
  ci('bar-scarf', 'barry', 'gx-bar-01', 'scarf', 'That knot on your scarf. Tell your dad they don’t tie it like that any more. Tell him I said so.'),
  ci('bar-alone', 'barry', 'gx-bar-02', 'alone', 'You came on your own again. Good. Stand where I can see you, that’s all I ask.'),
  ci('bar-after', 'barry', 'gx-bar-03', 'after', 'The old spot after the match. Your father was there before the final whistle. He always is.', {wait: 1}),
  ci('bar-drum', 'barry', 'gx-bar-03', 'friends', 'Heard you under the stand. Whole street heard you. Your dad heard you. He didn’t say anything. He smiled.'),
  // THE ORGANISER: the list, the seat, the debt
  ci('mic-radio', 'organiser', 'gx-mic-01', 'radio', 'Bus came back at two in the morning. Who was on it, you’d want to know? Write your name on the list for next time.'),
  ci('mic-wait', 'organiser', 'gx-mic-01', 'wait', 'Nobody came for that seat. You did. Remember that when you’re the one with the list.', {fx: [{flag: 'mic:seat-waited', v: true}]}),
  ci('mic-give', 'organiser', 'gx-mic-02', 'give', 'The one you gave the seat to rang me. First time he’s ever been. He wants to know your name. I told him.', {fond: 1}),
  ci('mic-debt', 'organiser', 'gx-mic-02b', 'work', 'Next list is Thursday. You owe me a bus. I owe you a thank-you. Let’s call it even after this one.'),
  ci('mic-names', 'organiser', 'gx-mic-03', 'names', 'Your three names all came. The line you left for the other one, he came too. That’s how a list works.'),
  ci('mic-mate', 'organiser', 'gx-mic-03', 'mate', 'Ordinary bus, with your mate. Good. Lists aren’t everything. Friends are what get on them.'),
  ci('mic-own-list', 'organiser', 'gx-mic-03', null, 'I’m getting old for lists. You keep one, you know how. Fourteen seats, the names, the way back. Think about it.', {wait: 20, fond: 2, fx: [{keep: 'first-list'}]}),
  // SOKO: what really happened
  ci('sok-saw', 'soko', 'gx-sok-01', 'saw', 'Wrote down what you saw. Only what you saw. It’s the first page of my book that I trust completely.'),
  ci('sok-heard', 'soko', 'gx-sok-01', 'heard', 'Your story, the one you only heard: I found who was there. Half of it was true. The better half.'),
  ci('sok-why', 'soko', 'gx-sok-01', 'why', 'You asked why it matters what really happened. Come to the archive one evening. I’ll show you a lie that lasted thirty years.'),
  ci('sok-lists', 'soko', 'gx-sok-02', 'lists', 'The three lists agree now. Because you sat there. Nobody else ever sat there.'),
  ci('sok-refuse', 'soko', 'gx-sok-03', 'refuse', '“Not tonight,” you said. That was honest. The list is still on the table. Tonight, maybe.'),
  ci('sok-frame', 'soko', 'gx-sok-04', 'frame', 'The frame is up. People stop in front of it and look for themselves. Somebody cried today. A good cry.'),
  ci('sok-thousand', 'soko', 'gx-sok-02', null, 'A thousand stubs in the archive tonight. A thousand nights somebody kept. Come and see the boxes.', {wait: 30, fond: 1}),
  // AMIT: the paper, the page, the byline
  ci('ami-letter', 'amit', 'amit-wrong-number', 'letter', 'They didn’t print it. I kept a copy.'),
  ci('ami-laugh', 'amit', 'amit-wrong-number', 'laugh', 'You went and laughed with them. Fine. I still wrote the letter. Nobody printed it. Fine.'),
  ci('ami-page', 'amit', 'amit-arts-page', 'keep', 'You kept the page? Nobody keeps my pages. I’m going to write one worth keeping now. About football.'),
  ci('ami-byline', 'amit', 'amit-arts-page', 'football', 'You asked when I’d write about football. Saturday, in {paper}. My name. Your team. Read it before the match.', {wait: 12, fond: 1}),
  // EFI: the promise and the chair
  ci('efi-promise', 'efi', 'efi-promise', 'promise', '“Whatever happens, I’m there.” I wrote it on the inside of my scarf. Don’t make me cross it out.'),
  ci('efi-maybe', 'efi', 'efi-promise', 'maybe', '“If I can.” I know what that means. It means you’re honest. Come if you can.'),
  ci('efi-stack', 'efi', 'efi-checked', 'stack', 'You stacked chairs with me instead of explaining. That was the best explanation.'),
  ci('efi-was', 'efi', 'efi-checked', 'excuse', 'No money, no way. I know. Next time, tell me before. I’d have found a way with you.'),
  // REBELLION: what he lit, what he left, and who noticed (rebel.ts)
  ci('smk-mate', 'mate', 'smk-match', 'drag', 'I found the matchbox in my jacket. One burnt match. I’m keeping it. That was a terrible cigarette.', {wait: 6}),
  ci('smk-mate-blow', 'mate', 'smk-match', 'blow', 'You owe me a match. I’m not joking. One match. I counted.', {wait: 3}),
  ci('smk-dad', 'dad', 'smk-chair', 'drawer', 'I went into the drawer for a ticket. It’s still there. You’re still winning.', {wait: 8}),
  ci('smk-dad-own', 'dad', 'smk-chair', 'own', 'I heard you on the stairs last night. I knew which floor you were on.', {wait: 10}),
  ci('smk-winger', 'pl-winger', 'smk-lap', 'bin', 'Second corner flag. I’ll be there on Thursday. Bring your legs and the rest of you.', {wait: 2}),
  ci('smk-efi', 'efi', 'smk-row', 'last', 'A year today. I still have your packet. It has gone brown. Come and see what you didn’t smoke.', {wait: 40}),
  ci('beer-dudu', 'crowd-dudu', 'beer-crate', 'keep-up', 'I wrote the second half down for you. Two goals. One of them good. Next time you see it yourself.', {wait: 2}),
  ci('beer-yaron', 'yaron', 'beer-keys', 'drive', 'You were angry for a week. I counted. I would have stood there for two.', {wait: 2}),
  // KEREN: her songs, her night
  ci('ker-song', 'keren', 'keren-not-tell', 'song', 'You heard the song before the score. Nobody does that. I wrote another one. Want it before the next match?'),
  ci('ker-come', 'keren', 'keren-her-night', 'come', 'You came. You missed the match and you came. I played the last song looking at you.', {fond: 1}),
  ci('ker-match', 'keren', 'keren-her-night', 'match', 'It’s fine. Really. They recorded it. I’ll leave it at your door. Listen when it hurts less.'),
  ci('ker-tour', 'keren', 'keren-her-night', null, 'We’re playing four towns. Four. If one of them is a match day, I’ll find you a radio in the dressing room.', {wait: 16}),
  // RACHEL: home
  ci('rac-truth', 'rachel', 'rachel-curfew', 'truth', 'You told the truth. So next Saturday, ten thirty. Half an hour for the truth.'),
  ci('rac-dad', 'rachel', 'rachel-curfew', 'dad', 'I asked your father. He didn’t say it was fine. We’ll talk at dinner.'),
  ci('rac-sit', 'rachel', 'rachel-song', 'sit', 'You stayed for two songs. I’ll remember that longer than any result.'),
  // LIRON: hands and valves
  ci('lir-own', 'liron', 'liron-static', 'own', 'Left a broken radio on your step. Yours now. Find what’s wrong. Don’t ask me.', {fx: [{keep: 'dead-radio'}]}),
  ci('lir-shop', 'liron', 'liron-drawer', 'shop', 'The shop’s open. Smells of solder. You’re first.', {wait: 6, fond: 1}),
  ci('lir-back', 'liron', 'liron-drawer', 'back', 'You gave it back. It works. I play the match on it every week now.'),
  // THE USHER, THE VENDOR, ALIZA, MELAMED, DUDU, LIMOR: the ground's own people
  ci('ush-ticket', 'usher', 'usher-last-night', 'ticket', 'Two halves. Don’t glue them.'),
  ci('ven-take', 'vendor', 'vendor-gone', 'take', 'Somebody said a boy took my tray home. Keep it. Fill it with something.'),
  ci('ali-add', 'crowd-aliza', 'aliza-tin', 'add', 'Your stub is in the tin. With your mate’s name in pencil. That’s how it starts.', {fx: [{keep: 'tin-of-stubs'}]}),
  ci('mel-first', 'melamed', 'melamed-rhythm', ['first', 'second'], 'The stand took your rhythm tonight. Whole end. Didn’t you hear? Of course you heard.'),
  ci('mel-young', 'melamed', 'melamed-sticks', 'young', 'The kid you gave the sticks to, he’s good. He hits like you did. Badly, and with all of it.'),
  ci('dud-lead', 'crowd-dudu', 'dudu-last-back-seat', 'lead', 'They told me you led it. My song, your voice. Thank you. I can listen now.'),
  ci('lim-show', 'crowd-limor', 'limor-two-jobs', 'show', 'The lad you showed the way in, he showed another one. That’s three of you now.'),
  // GROWN LIFE: the people who make a club run
  ci('yos-names', 'yosef', 'yosef-eight', 'names', 'Your volunteers all came. Thirty-one names with a yes. The place has never been this clean.'),
  ci('yar-again', 'yaron', 'yaron-call', 'again', 'Eight o’clock, again. You know what that is? That’s a habit. Habits build stadiums.'),
  ci('asa-pass', 'asaf', 'asaf-looking', 'pass', 'The young one you handed it to: she’s better than both of us. Proud of you for seeing it.'),
  ci('uli-ring', 'uli', 'uli-left-behind', 'ring', 'He was by the car. The whole time.'),
  ci('uli-go', 'uli', 'uli-left-behind', 'go', 'He got home at five in the morning. He’s fine. He didn’t say your name. He didn’t have to.'),
  ci('sha-credit', 'crowd-shani', 'shani-my-photo', 'credit', 'Saw my name under the photo. First time anyone asked. I printed it out for my mum.'),
  ci('met-in', 'metuki', 'metuki-in-the-photo', 'in', 'The photo. Me in the middle. My daughter has it as her phone. She says I look happy. I was.'),
  ci('aze-banter', 'fan-azoulay', 'azoulay-plate', 'banter', 'Breakfast. You owe me. Or I owe you. Come on Sunday and we’ll argue about who.'),
  ci('yev-help', 'yevgeny', 'yevgeny-boots', 'help', 'First month done. You stood there the whole time and said nothing. That was the help.'),
  ci('yon-play', 'yonatan', 'yonatan-recording', 'play', 'Your tambourine is in. Off the beat. It stays.'),
  ci('mel-wish', 'melanie', 'melanie-plans', 'wish', 'New city. Nobody in {colour}. Walked past a ground today and thought of you shouting.', {how: 'postcard'}),
  ci('dor-frame', 'dor', 'dor-leaflet', 'frame', 'Wrong date and all, it’s on our wall. People ask about it. I tell them the whole story.'),
  ci('may-take', 'crowd-maya', 'maya-thanks', ['take', 'ticket'], 'He talks about that match every day. Every day. I didn’t know he could still be that loud.'),
  ci('tam-read', 'tamar', 'tamar-finished', 'read', 'You rang at one. I’m writing the next forty.'),
  ci('nic-scarf', 'nico', 'nico-quiet', 'scarf', 'Your scarf is on the hook by my door. I touch it on the way out. I don’t know why. I do know why.'),
  ci('gur-record', 'gur-katamin', 'band-night', 'record', 'Six people got the recording. One is ninety.'),
]

export const CI_DAY = 'ci-day'
export const ciFlag = (id: string) => `ci:${id}`
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0)

/** the first year anybody reaches him by text: before it a teenager gets a note, a shout from the street or the house phone */
export const TEXTS_FROM = 2000
const BEFORE: readonly How[] = ['note', 'shout', 'call']
/** the way a person reaches him at this age, in that year: a note or a shout for a boy, a text for a teenager, a call for a man */
export const howAt = (age: number, id: string, year = TEXTS_FROM): How => age < 13 ? (id.length % 2 ? 'note' : 'shout')
  : year < TEXTS_FROM ? (age < 20 ? BEFORE[id.length % 3]! : id.length % 3 ? 'call' : 'note') : age < 20 ? 'text' : (id.length % 3 ? 'call' : 'text')

/** the check-in due now, or null (one a day, after the wait, the choice he really made, the person still in his life) */
export function checkInDue(s: {age: number; week: number; day: number; flags: Readonly<Record<string, unknown>>; /** the year he was born (absent: today’s ways) */ born?: number | null}, inWindow: (who: string, age: number) => boolean, pool: readonly CheckIn[] = CHECK_INS): {ci: CheckIn; how: How; fx: Effect[]} | null {
  const today = `${s.week}:${s.day}`
  if (s.flags[CI_DAY] === today) return null
  for (const c of pool) {
    if (s.flags[ciFlag(c.id)]) continue
    const chose = s.flags[dramaFlag(c.after)]
    if (typeof chose !== 'string') continue
    if (c.choice && !c.choice.includes(chose.replace(/!short$/, ''))) continue
    const at = num(s.flags[`drw:${c.after}`])
    if (s.week < at + (c.wait ?? 2)) continue
    if (c.fond !== undefined && num(s.flags[affFlag(c.who)]) < c.fond) continue
    if (!inWindow(c.who, s.age)) continue
    return {ci: c, how: c.how ?? howAt(s.age, c.id, s.born ? s.born + s.age : undefined), fx: [{flag: CI_DAY, v: today}, {flag: ciFlag(c.id), v: true}, ...(c.fx ?? [])]}
  }
  return null
}
export const checkInWords = (): Record<string, string> => ({
  ...Object.fromEntries(CHECK_INS.map(c => [`ci.${c.id}`, c.line])),
  'ci.how.note': 'A note through the door', 'ci.how.text': 'A text', 'ci.how.call': 'On the phone', 'ci.how.shout': 'Shouted across the street', 'ci.how.postcard': 'A postcard',
})
