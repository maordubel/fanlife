/** Rule life-one-script-every-club: a line the clubs share names no club, no city, no ground and no quarter. */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {TRACKS} from '@/lib/life/hood/story/tracks'

const NAMES: Record<'he' | 'el', RegExp> = {
  he: /(?:^|[^א-ת])[ובלמהשכ]{0,2}(?:הפועל|מכבי|בית"?ר|תל[ -]אביב|בלומפילד|יפו|אוסישקין|(?:הפועל |מכבי |[בלמ])חיפה|ירושלים|פנאתינאיקוס|פאנאתינ?ייקוס|אתונה|אולימפיאקוס|אא"?ק|לאופורוס|פיראוס|דיזנגוף|בוגרשוב)(?![א-ת])/u,
  el: /Χάποελ|Μακάμπι|Τελ Αβίβ|Μπλούμφιλντ|Γιάφα|Ουσίσκιν|Χάιφα|Παναθηναϊκ|Παναθηναικ|Αθήνα|Αθηνών|Ολυμπιακ|στη Λεωφόρο|της Λεωφόρου|Πειραι|ΑΕΚ|Αλεξάνδρας|Κυψέλη|Αμπελόκηπ/u,
}
/** the story's own shelves of words; THE WORKER's own conversations (`dr.w-`, `wk.`) are Hapoel's; a club's track and its people's names are the club's own */
const SHARED = /^(?:story|dr(?!\.w-)|film|speech|feel|cinema)\./
const OWN = new RegExp(`^(?:story|film)\\.(?:[a-z0-9]+\\.)*?(?:${Object.values(TRACKS).filter(Boolean).map(t => t!.key).join('|')}|local)-`)

describe('one script for every club', () => {
  it.each(['he', 'el'] as const)('%s: no shared line names a club, a city or a ground', lang => {
    const words = {...JSON.parse(readFileSync(`lib/life/hood/i18n/${lang}.json`, 'utf8')), ...JSON.parse(readFileSync(`lib/life/hood/i18n/speech.${lang}.json`, 'utf8'))} as Record<string, string>
    const shared = Object.entries(words).filter(([k]) => SHARED.test(k) && !OWN.test(k)); expect(shared.length).toBeGreaterThan(4000)
    expect(shared.filter(([, v]) => NAMES[lang].test(v)).map(([k, v]) => `${k}: ${v}`)).toEqual([])
  })
})
