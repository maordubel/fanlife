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
  if (lang === 'he') return {...(await import('./i18n/he.json')).default, ...(await import('./i18n/speech.he.json')).default, ...(await import('./i18n/archive.he.json')).default, ...(await import('./i18n/made.he.json')).default, ...(worker ? (await import('./i18n/worker.he.json')).default : {})} as Record<string, string>
  if (lang === 'el') return {...(await import('./i18n/el.json')).default, ...(await import('./i18n/speech.el.json')).default, ...(await import('./i18n/archive.el.json')).default, ...(await import('./i18n/made.el.json')).default} as Record<string, string>
  return {}
}
/**
 * The same conversations at another club, in Hebrew: the original lines, and over them the ones that carry the club's own
 * people (`worker.port.he.json`, made by scripts/life/lang/port-he.ts), their names filled in by `fill`. Greek has no lines
 * of them yet, so they are not told on a Greek screen (`workerSpeaks`). Added to the table the screen reads now; nothing when the screen reads another language.
 */
/** `alive`: a caller that has been asked again since keeps its old hero's name to itself */
export async function addPortLines(fill: (line: string) => string, alive: () => boolean = () => true): Promise<void> {
  if (LANG !== 'he') return
  const [own, port] = await Promise.all([import('./i18n/worker.he.json'), import('./i18n/worker.port.he.json')])
  if (LANG !== 'he' || !alive()) return
  // (the lines that name nobody go through it too: they carry the club's colour)
  TABLE = {...Object.fromEntries(Object.entries(own.default as Record<string, string>).map(([k, v]) => [k, fill(v)])), ...Object.fromEntries(Object.entries(port.default as Record<string, string>).map(([k, v]) => [k, fill(v)])), ...TABLE}
}
/** the languages THE WORKER's conversations are written in: nobody is spoken to in a language that is not the screen's */
export const workerSpeaks = (lang: Lang): boolean => lang !== 'el'
export const langDir = (lang: Lang): 'rtl' | 'ltr' => (lang === 'he' ? 'rtl' : 'ltr')
/** the way a line itself runs: a line that came in another script than the screen's keeps its own order */
export const lineDir = (text: string): 'rtl' | 'ltr' => (/[\u0590-\u05ff]/.test(text) ? 'rtl' : /[A-Za-z\u0370-\u03ff]/.test(text) ? 'ltr' : langDir(LANG))
