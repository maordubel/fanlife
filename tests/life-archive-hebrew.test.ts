import {afterEach, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
import {loadClub} from '@/lib/clubs/resolver'
import {lifeThings} from '@/lib/clubs/life/things'
import {archiveShown} from '@/lib/life/hood/i18n/archive'
import {loadLang, setScreenLang} from '@/lib/life/hood/lang'

afterEach(() => setScreenLang('en', {}))
// brands are written in their own letters on every shirt
const OWN = /\b(A Little Shelter|Adidas|Admiral|Asics|Citroën|Cosmote|Diadora|Fujicom|Fujitsu|IBI|InterAmerican|KING|Kappa|Macron|Motor Oil Hellas|NIKE|Nike|OPAP|OTE|PUMA|Pame Stoixima|Puma|Stoixima|Subaru|Suzuki|Umbro|VISA|Winbank|GSP|AK)\b/g
for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: every question of the archive reads Hebrew on a Hebrew screen`, async () => {
  const c = await loadClub(club), quiz = lifeThings(c!.data, 1981).quiz!
  expect(quiz.length).toBeGreaterThan(50)
  const ask = (q: (typeof quiz)[number]) => ({id: q.id, prompt: q.prompt, options: [q.answer, ...q.wrong], explain: q.explain})
  expect(archiveShown(ask(quiz[0]!))).toEqual(ask(quiz[0]!))
  setScreenLang('he', await loadLang('he'))
  const left = quiz.map(q => archiveShown(ask(q))).flatMap(q => [q.prompt, q.explain, ...q.options]).filter(s => /[A-Za-zÀ-ž]{2,}/.test(s.replace(OWN, '')))
  expect([...new Set(left)]).toEqual([])
}, 180_000)
for (const club of ['panathinaikos', 'aek-athens', 'olympiacos']) it(`${club}: every question of the archive is asked in Greek on a Greek screen, only names keep their letters`, async () => {
  const c = await loadClub(club), quiz = lifeThings(c!.data, 1981).quiz!
  setScreenLang('el', await loadLang('el'))
  const left = quiz.map(q => archiveShown({id: q.id, prompt: q.prompt, options: [q.answer, ...q.wrong], explain: q.explain})).flatMap(q => [q.prompt, q.explain]).filter(s => !/[Α-Ωα-ω]{2,}/.test(s) || /\b(the|was|who|which|in|on|his|for|against|scored|home|away|shirt|win|draw|defeat|Cup)\b/.test(s))
  expect([...new Set(left)]).toEqual([])
}, 180_000)
it('writes a date, a scoreline and a row of the archive in his language, and leaves English alone', async () => {
  const {slateDate} = await import('@/lib/life/watch'), {scoreShown, sidesShown, titleShown} = await import('@/lib/life/hood/i18n/archive')
  expect([slateDate('1986-05-24'), scoreShown('Rangers', 1, 2, 'Milan'), titleShown('Rangers 1-2 Milan')]).toEqual(['24 May 1986', 'Rangers 1–2 Milan', 'Rangers 1-2 Milan'])
  setScreenLang('el', await loadLang('el')); expect(slateDate('1986-05-24')).toBe('24 Μαΐου 1986')
  setScreenLang('he', await loadLang('he')); expect(slateDate('1986-05-24')).toBe('24 במאי 1986')
  expect(titleShown('Beitar Jerusalem 1-1 Hapoel Tel Aviv (after extra time, 3-1 on penalties), Ramat Gan Stadium')).toBe('בית"ר ירושלים \u20661–1\u2069 הפועל תל אביב (אחרי הארכה, 3-1 בפנדלים), אצטדיון רמת גן')
  expect(sidesShown('Hapoel Tel Aviv', 'Maccabi Haifa')).toBe('הפועל תל אביב נגד מכבי חיפה')
}, 60_000)
