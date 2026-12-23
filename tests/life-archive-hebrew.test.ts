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
