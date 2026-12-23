/**
 * LIFE · the hood — THE SCREEN'S LANGUAGE (owner, 19.12.2026: "a pleasant, easy experience in the player's mother tongue,
 * so he understands the script and the story; the experience itself stays international and English; only the texts on
 * the screen in his own language").
 *
 * The game, its films, its sound and its voices are English. What is READ on the screen (actions, objectives, talk,
 * cards, captions, menus) comes from a translation table when one is set, key by key, and falls back to the English line
 * for any key it does not hold: a half-translated table never breaks a screen. Tables: `i18n/<lang>.json`, flat
 * `key → line`, with the same `{placeholders}` as the English (held by test). Loaded only when chosen.
 */
export type Lang = 'en' | 'he' | 'el'
export const LANGS: readonly Lang[] = ['en', 'he', 'el']

/** the club's own supporters read their own language first; anyone can change it in Settings */
const CLUB_LANG: Readonly<Record<string, Lang>> = {'hapoel-tel-aviv': 'he', 'hapoel-petah-tikva': 'he', 'maccabi-haifa': 'he', 'aek-athens': 'el', 'olympiacos': 'el', 'panathinaikos': 'el'}
export const clubLang = (club: string): Lang => CLUB_LANG[club] ?? 'en'

let LANG: Lang = 'en'
let TABLE: Readonly<Record<string, string>> = {}

export const screenLang = (): Lang => LANG
/** the translated line for a key, or undefined (English then) */
export const tr = (key: string): string | undefined => (LANG === 'en' ? undefined : TABLE[key])
export function setScreenLang(lang: Lang, table: Readonly<Record<string, string>>): void { LANG = lang; TABLE = lang === 'en' ? {} : table }

/** `worker`: the club whose own conversations came from THE WORKER, written in Hebrew: its screen reads the original lines */
export async function loadLang(lang: Lang, worker = false): Promise<Record<string, string>> {
  // (the rewritten conversations keep their translations in a file of their own: lib/life/hood/speech)
  if (lang === 'he') return {...(await import('./i18n/he.json')).default, ...(await import('./i18n/speech.he.json')).default, ...(worker ? (await import('./i18n/worker.he.json')).default : {})} as Record<string, string>
  if (lang === 'el') return {...(await import('./i18n/el.json')).default, ...(await import('./i18n/speech.el.json')).default} as Record<string, string>
  return {}
}
export const langDir = (lang: Lang): 'rtl' | 'ltr' => (lang === 'he' ? 'rtl' : 'ltr')
