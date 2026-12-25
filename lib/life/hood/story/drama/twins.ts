/**
 * LIFE · the hood — ONE CONVERSATION, ONCE (the court's story ruling, 25.12.2026). Pure.
 *
 * Fifteen of the cast's scenes were written for every club from a scene of THE WORKER's own adult screenplay, so on its
 * club a life met the same talk twice, a year or two apart. The original is the one that is played there; what he answered
 * in it is also the answer of the scene written from it, so the check-ins, the gestures and the follow-ups that read that
 * answer still come. An answer with no counterpart closes the scene without claiming one. Every other club keeps its scene.
 * (The talks that stand on a recorded night, w-c03, w-c07 and w-d06, share a line, not a conversation: they stay as they are.)
 */
export const TWINS: Readonly<Record<string, {of: string; as: Readonly<Record<string, string>>}>> = {
  'w-l01': {of: 'melanie-camera', as: {1: 'down', 2: 'friends', 3: 'press'}},
  'w-l02': {of: 'dor-not-for-me', as: {1: 'plan', 2: 'other', 3: 'friends'}},
  'w-l03': {of: 'tamar-the-rest', as: {1: 'tell', 2: 'admit', 3: 'friends'}},
  'w-x03': {of: 'alex-key', as: {1: 'host', 2: 'work', 3: 'own'}},
  'w-i02': {of: 'lina-banner-name', as: {1: 'mine', 2: 'ask', 3: 'help'}},
  'w-i03': {of: 'metuki-promise', as: {1: 'keep', 2: 'ask', 3: 'swap'}},
  'w-i04': {of: 'lina-disagree', as: {1: 'explain', 2: 'pause', 3: 'visit'}},
  'w-t02': {of: 'yevgeny-lead', as: {1: 'limits', 2: 'together'}},
  'w-t03': {of: 'asaf-looking', as: {1: 'lead', 2: 'learn', 3: 'pass'}},
  'w-e02': {of: 'roma-one-not-three', as: {1: 'one', 2: 'find', 3: 'no'}},
  'w-d01': {of: 'metuki-in-the-photo', as: {1: 'in', 2: 'time', 3: 'as-is'}},
  'w-d08': {of: 'uli-left-behind', as: {1: 'ring', 3: 'go'}},
  'w-u01': {of: 'yosef-eight', as: {1: 'kit', 2: 'names', 3: 'near'}},
  'w-z03': {of: 'yosef-tomorrow', as: {2: 'name', 3: 'fan'}},
  'w-z04': {of: 'maya-one-thing', as: {1: 'stay', 2: 'task', 3: 'not-now'}},
}
const ORIGINAL: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(TWINS).map(([w, t]) => [t.of, w]))
/** the original of a scene (absent: it has none) */
export const originalOf = (id: string): string | null => ORIGINAL[id] ?? null
/** the answer the twin remembers: its own word for it, or the original's id (lived, with no answer of its own to say back) */
export const twinAnswer = (id: string, choice: string): {id: string; answer: string} | null => { const t = TWINS[id]; return t ? {id: t.of, answer: t.as[choice] ?? id} : null }
