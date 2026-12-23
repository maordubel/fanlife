/**
 * LIFE · the hood — HOOKS (owner, 17.12.2026: "the transition films and the way into every scene need HOOK tricks; learn
 * from our YouTube skill; as many impressive hooks as possible, to keep people for more and more"). Pure.
 *
 * The Football Stories studio's HOOK LAWS (scripts/football-stories/studio/writer.py) and the unfinished countdown
 * (docs/rules/studio-countdown-hook.md), turned into the game's way into a scene and out of it:
 *   · ENTRY: one line before the first line of a scene, chosen from what the scene really holds —
 *       countdown      the build-up to a great night: days counted down, frozen before zero (the date is the record's)
 *       die-hard       "everybody remembers the night; nobody remembers where YOU stood" (the archive's own night)
 *       paper          the morning after: the paper knows the score, not where he was
 *       two-ways       a cold open on the payoff: the two futures the scene can end in (its own choices' notes)
 *       callback       the person will remember what he does next (only when a check-in really answers it later)
 *       stakes         an answer here costs something (only when a choice really costs money, fondness or a bond)
 *       the-night      a scene that leads into an archive night: the score already exists, tonight it gets him
 *   · EXIT (cliffhanger): when the person has a next scene that needs this one, its title, as a "next time" tag.
 * Never a promise the game does not pay off, never an invented time, score or name; no hype words; never "Did you know".
 * Variety: the wording rotates by the scene's id, so the same trick does not read the same twice in a row.
 */
import type {Drama} from './types'

export type HookKind = 'countdown' | 'die-hard' | 'paper' | 'two-ways' | 'callback' | 'stakes' | 'the-night'
export type Hook = {kind: HookKind; /** in English, as written here */ text: string; /** the line's own word and the words it carries, so it is said in his language (`sayHook`) */ key: string; parts?: Record<string, string>}

/** every line a scene may open with. The language files carry the same keys. */
export const HOOK_WORDS: Record<string, string> = {
  'hook.line.paper.0': 'The paper knows the score. It doesn’t know where you were.', 'hook.line.paper.1': 'One night, a whole back page. Somewhere in it, a line that is yours.',
  'hook.line.die-hard.0': 'Everybody remembers that night. Far fewer remember where they stood.', 'hook.line.die-hard.1': 'Years later the score is easy. The question is where you were.',
  'hook.line.countdown.0': 'Seven days to go. Six. Five. Four. Three…', 'hook.line.countdown.1': 'The street has been counting all week. Three. Two…', 'hook.line.countdown.2': 'Days to go: five. Four. Three. Nobody sleeps properly any more…',
  'hook.line.the-night.0': 'Somewhere in the archive this night already has a score. Tonight it gets you.', 'hook.line.the-night.1': 'The result is already written down somewhere. Where you are when it happens is not.',
  'hook.line.callback.0': '{name} will remember what you do next. For years.', 'hook.line.callback.1': 'Whatever you say now, {name} will bring it up again. Count on it.',
  'hook.line.stakes.0': 'One of these answers costs something. You won’t know which until later.', 'hook.line.stakes.1': 'Not every answer here is free.',
  'hook.line.two-ways.0': 'By tonight one of these will be true: “{a}.” Or: “{b}.”', 'hook.line.two-ways.1': 'This ends one of two ways. “{a}.” Or “{b}.”',
  'hook.line.next.0': 'Next time: “{a}”.',
}
const pick = <T>(id: string, list: readonly T[]): T => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return list[h % list.length]! }
const trim = (s: string) => s.replace(/[.!]+$/, '')
const line = (kind: HookKind | 'next', id: string, say: Record<string, string> = {}, parts?: Record<string, string>): Hook => {
  const keys = Object.keys(HOOK_WORDS).filter(k => k.startsWith(`hook.line.${kind}.`)), key = pick(id, keys)
  return {kind: kind === 'next' ? 'two-ways' : kind, key, text: HOOK_WORDS[key]!.replace(/\{(\w+)\}/g, (m, k: string) => say[k] ?? m), ...(parts ? {parts} : {})}
}
/** the hook in his language: its own word, with the words it carries said in the same language */
export const sayHook = (h: Hook, w: (key: string, vars?: Record<string, string>) => string, name = ''): string =>
  w(h.key, {name, ...Object.fromEntries(Object.entries(h.parts ?? {}).map(([k, key]) => [k, trim(w(key))]))})

/** the line before the first line of a scene; `{name}` is the giver's name, filled where words are resolved */
export function entryHook(d: Pick<Drama, 'id' | 'who' | 'night' | 'choices'>, o: {callback?: boolean} = {}): Hook | null {
  const id = d.id
  if (/^gn-.*-am$/.test(id)) return line('paper', id)
  if (/^gn-.*-mem$/.test(id)) return line('die-hard', id)
  if (/^gn-/.test(id)) return line('countdown', id)
  // the megaphone opens on its own silence (megaphone.ts): nothing is said before it, least of all how it may end
  if (/^gx-end-/.test(id)) return null
  const noted = d.choices.filter(c => c.note)
  const costs = d.choices.some(c => (c.aff ?? 0) < 0 || (c.fx ?? []).some(e => ('money' in e && e.money < 0) || ('bond' in e && e.n < 0)))
  if (d.night) return line('the-night', id)
  if (o.callback) return line('callback', id)
  // stakes and the cold open take turns where both are true, so the way in does not read the same twice in a row
  if (costs && pick(id, [true, false])) return line('stakes', id + 's')
  if (noted.length >= 2) {
    const a = noted[0]!, b = noted[noted.length - 1]!
    if (trim(a.note).length + trim(b.note).length <= 150) return line('two-ways', id, {a: trim(a.note), b: trim(b.note)}, {a: a.noteKey ?? `dr.${id}.c.${a.id}.note`, b: b.noteKey ?? `dr.${id}.c.${b.id}.note`})
  }
  if (costs) return line('stakes', id)
  return null
}

/** the cliffhanger after a scene: the next scene of the same person that needs this one, as a "next time" tag */
export function exitHook(d: Pick<Drama, 'id' | 'who'>, all: readonly Pick<Drama, 'id' | 'who' | 'title' | 'needs'>[]): Hook | null {
  const next = all.find(x => x.who === d.who && x.id !== d.id && [...(x.needs?.has ?? []), ...(x.needs?.any ?? [])].includes(`dr:${d.id}`))
  return next ? line('next', next.id, {a: next.title}, {a: `dr.${next.id}.title`}) : null
}

/** a drama with its entry hook as its first line (the other lines keep their own word keys) */
export function withHook<D extends Drama>(d: D, hook: Hook | null, lineKey: (id: string, i: number) => string): {drama: D; words: Record<string, string>} {
  if (!hook) return {drama: d, words: {}}
  const key = `hook.${d.id}`
  return {drama: {...d, lines: [{who: 'n', text: hook.text, key, close: true as const}, ...d.lines.map((l, i) => ({...l, key: l.key ?? lineKey(d.id, i)}))]}, words: {[key]: hook.text}}
}
export const HOOK_KINDS: readonly HookKind[] = ['countdown', 'die-hard', 'paper', 'two-ways', 'callback', 'stakes', 'the-night']
