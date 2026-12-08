/**
 * LIFE · the hood — the ten sharpened chapters' ECHOES (round 3, group fun): what a choice in one chapter changes in the
 * next one's first line (`remember.ts → MEMORIES`). Each line reads a flag the chapter's own aftermath writes from its
 * dilemma, so the choice is heard again a chapter (or a decade) on. Words in `words-fun.ts`.
 */
import type {StoryState} from '../types'

type S = Pick<StoryState, 'flags'>
const is = (k: string, v: string | number | boolean) => (s: S) => s.flags[k] === v
const echo = (next: string, flag: string, vs: readonly string[]) => vs.map(v => ({key: `story.m.${next}.offer`, when: is(flag, v), to: `story.m.${next}.offer.${v}`}))

export const FUN_MEMORIES: readonly {key: string; when: (s: S) => boolean; to: string}[] = [
  ...echo('f08-table', 'script:F05:tale', ['tall', 'true']),
  ...echo('f09-place', 'script:F08:other-side', ['friend', 'stranger']),
  ...echo('f13-wage', 'script:F12:dad-saw', ['kept', 'given']),
  ...echo('f19-shelf', 'script:F18:square', ['kept', 'crossed']),
  ...echo('f22-left', 'script:F21:bench', ['found']),
  ...echo('f23-not-kept', 'script:F22:name', ['signed']),
  ...echo('f24-elsewhere', 'script:F23:his-place', ['held', 'passed-on']),
  ...echo('f27-favour', 'script:F26:job', ['handed-on', 'taken-back']),
  ...echo('f31-chosen', 'script:F30:pace', ['everyone', 'child-led']),
  ...echo('last-knock', 'script:F32:carried', ['handed-on', 'kept']),
]
/** the ten chapters this round sharpened (tests, and the scorecard) */
export const SHARPENED = ['f05-after', 'f08-table', 'f12-face', 'f18-diary', 'f21-place', 'f22-left', 'f23-not-kept', 'f26-one-evening', 'f30-tickets', 'f32-road'] as const
