import {afterEach, describe, expect, it} from 'vitest'
import worker from '@/lib/life/hood/i18n/worker.he.json'
import port from '@/lib/life/hood/i18n/worker.port.he.json'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {fillPorted, ownColour} from '@/lib/life/hood/story/drama/worker'
import {addPortLines, lineDir, setScreenLang, tr, workerSpeaks, type Lang} from '@/lib/life/hood/lang'

// the owner, 23.12.2026: "the translation must work in full, there is a lot of English in the Hebrew". The conversations that
// came from THE WORKER were read in English at every other club, their words in the wrong order inside a Hebrew bubble
const D = DATA as unknown as {words: Record<string, string>; ported?: Record<string, string>; talks: Record<string, {port?: unknown}>}, he = worker as Record<string, string>, pt = port as Record<string, string>
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]!).sort().join()

describe('LIFE · THE WORKER\'s conversations in Hebrew at every club', () => {
  afterEach(() => setScreenLang('en', {}))
  it('has a Hebrew line for every one of them, and the ported ones carry the same people', () => {
    expect(Object.keys(D.words).filter(k => D.words[k]!.trim() && !he[k])).toEqual([])
    const wrong = Object.entries(D.ported ?? {}).filter(([k, v]) => v.trim() && (!pt[k] || holes(pt[k]!) !== holes(v)))
    expect(wrong.map(([k]) => k)).toEqual([])
    for (const v of Object.values(pt)) expect(v).not.toMatch(/₪|שקל|קובי|אופיר|(?<![א-ת])רפי|פוגי/)
  })
  it('puts them on a Hebrew screen with the club\'s own names, and never over a line of LIFE\'s own', async () => {
    const k = Object.keys(pt).find(x => pt[x]!.includes('{dad}') && pt[x]!.length > 20)!
    setScreenLang('he', {'hood.hud.done': 'סיימנו'})
    await addPortLines(t => fillPorted(t, who => (who === 'dad' ? 'ניקוס' : ''), 'panathinaikos'))
    expect(tr(k)).toContain('ניקוס'); expect(tr(k)).not.toContain('{dad}'); expect(tr('hood.hud.done')).toBe('סיימנו')
    setScreenLang('el', {}); await addPortLines(t => t); expect(tr(k)).toBeUndefined()
    // (and so they are not told there: a passer-by spoke English on a Greek street, 28.12.2026)
    expect(['en', 'he', 'el'].map(l => workerSpeaks(l as Lang))).toEqual([true, true, false])
  }, 60_000)
  it('no other club shouts THE WORKER\'s red: the shirt, the sign and the shout are its own colour, in both languages', () => {
    const ported = new Set(Object.entries(D.talks).filter(([, t]) => t.port).map(([k]) => k))
    for (const k of Object.keys(D.words)) if (ported.has(k.slice(3).split('|')[0]!)) for (const t of [D.ported?.[k] ?? D.words[k]!, pt[k] ?? he[k] ?? '']) {
      const own = fillPorted(t, () => '', 'panathinaikos'); if (!/circle|עיגול/.test(own)) expect(own, k).not.toMatch(/\bred\b|(?<![א-ת])[ושהבלמכ]{0,3}אדו(ם|מה|מים|מות)(?![א-ת])/i) }
    expect(ownColour('לצעוק "אדום" עם כולם.', 'panathinaikos')).toBe('לצעוק "ירוק" עם כולם.'); expect(ownColour('השלט האדום דהוי מהשמש.', 'panathinaikos')).toBe('השלט הירוק דהוי מהשמש.')
    expect(ownColour('Shout “Red” with everyone.', 'panathinaikos')).toBe('Shout “Green” with everyone.'); expect(ownColour('Shout “Red”.', 'hapoel-tel-aviv')).toBe('Shout “Red”.')
  })
  it('lets a line in another script keep its own order', () => {
    setScreenLang('he', {}); expect(lineDir('Where are you running to?')).toBe('ltr'); expect(lineDir('לאן אתה רץ, Max?')).toBe('rtl'); expect(lineDir('5 : 2')).toBe('rtl')
  })
})
