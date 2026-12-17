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
export type Hook = {kind: HookKind; text: string}

const pick = <T>(id: string, list: readonly T[]): T => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return list[h % list.length]! }
const trim = (s: string) => s.replace(/[.!]+$/, '')

/** the line before the first line of a scene; `{name}` is the giver's name, filled where words are resolved */
export function entryHook(d: Pick<Drama, 'id' | 'who' | 'night' | 'choices'>, o: {callback?: boolean} = {}): Hook | null {
  const id = d.id
  if (/^gn-.*-am$/.test(id)) return {kind: 'paper', text: pick(id, ['The paper knows the score. It doesn’t know where you were.', 'One night, a whole back page. Somewhere in it, a line that is yours.'])}
  if (/^gn-.*-mem$/.test(id)) return {kind: 'die-hard', text: pick(id, ['Everybody remembers that night. Far fewer remember where they stood.', 'Years later the score is easy. The question is where you were.'])}
  if (/^gn-/.test(id)) return {kind: 'countdown', text: pick(id, ['Seven days to go. Six. Five. Four. Three…', 'The street has been counting all week. Three. Two…', 'Days to go: five. Four. Three. Nobody sleeps properly any more…'])}
  const notes = d.choices.map(c => c.note).filter(Boolean)
  const costs = d.choices.some(c => (c.aff ?? 0) < 0 || (c.fx ?? []).some(e => ('money' in e && e.money < 0) || ('bond' in e && e.n < 0)))
  if (d.night) return {kind: 'the-night', text: pick(id, ['Somewhere in the archive this night already has a score. Tonight it gets you.', 'The result is already written down somewhere. Where you are when it happens is not.'])}
  if (o.callback) return {kind: 'callback', text: pick(id, ['{name} will remember what you do next. For years.', 'Whatever you say now, {name} will bring it up again. Count on it.'])}
  // stakes and the cold open take turns where both are true, so the way in does not read the same twice in a row
  if (costs && pick(id, [true, false])) return {kind: 'stakes', text: pick(id + 's', ['One of these answers costs something. You won’t know which until later.', 'Not every answer here is free.'])}
  if (notes.length >= 2) {
    const a = trim(notes[0]!), b = trim(notes[notes.length - 1]!)
    if (a.length + b.length <= 150) return {kind: 'two-ways', text: pick(id, [`By tonight one of these will be true: “${a}.” Or: “${b}.”`, `This ends one of two ways. “${a}.” Or “${b}.”`])}
  }
  if (costs) return {kind: 'stakes', text: pick(id, ['One of these answers costs something. You won’t know which until later.', 'Not every answer here is free.'])}
  return null
}

/** the cliffhanger after a scene: the next scene of the same person that needs this one, as a "next time" tag */
export function exitHook(d: Pick<Drama, 'id' | 'who'>, all: readonly Pick<Drama, 'id' | 'who' | 'title' | 'needs'>[]): Hook | null {
  const next = all.find(x => x.who === d.who && x.id !== d.id && [...(x.needs?.has ?? []), ...(x.needs?.any ?? [])].includes(`dr:${d.id}`))
  return next ? {kind: 'two-ways', text: `Next time: “${next.title}”.`} : null
}

/** a drama with its entry hook as its first line (the other lines keep their own word keys) */
export function withHook<D extends Drama>(d: D, hook: Hook | null, lineKey: (id: string, i: number) => string): {drama: D; words: Record<string, string>} {
  if (!hook) return {drama: d, words: {}}
  const key = `hook.${d.id}`
  return {drama: {...d, lines: [{who: 'n', text: hook.text, key, close: true as const}, ...d.lines.map((l, i) => ({...l, key: l.key ?? lineKey(d.id, i)}))]}, words: {[key]: hook.text}}
}
export const HOOK_KINDS: readonly HookKind[] = ['countdown', 'die-hard', 'paper', 'two-ways', 'callback', 'stakes', 'the-night']
