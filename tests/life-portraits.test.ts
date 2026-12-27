/** The picture beside a person's words (owner, 25.12.2026): his own at every age, one set for every club, only the cloth in the club's colour. */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {clothOf, eraOf, portraitId, portraitOf} from '@/lib/life/hood/portraits'
import DATA from '@/lib/life/hood/portraits.json'

const BORN = 1978, at = (who: string, age: number) => portraitId(who, age, BORN + age), AGES = [6, 8, 10, 12, 13, 16, 18, 19, 25, 32, 40, 45, 48, 60]
describe('the picture beside his words', () => {
  it('everybody of the family, the friends and the street has one at every age, and the file is there', () => {
    for (const who of ['hero', 'mum', 'rachel', 'dad', 'mate', 'amit', 'efi', 'keren', 'kiosk', 'neighbour', 'elder', 'barry', 'yonatan', 'teacher', 'usher', 'vendor', 'yosef', 'liron', 'crowd-aliza', 'melamed', 'soko', 'freddy', 'crowd-dudu', 'crowd-limor', 'yaron', 'asaf', 'uli', 'veteran'])
      for (const age of AGES) { const src = portraitOf(who, age, BORN + age); expect(src, `${who} ${age}`).toBeTruthy(); expect(existsSync('public' + src), src!).toBe(true); const c = clothOf(src!); if (c) expect(existsSync('public' + c), c).toBe(true) }
  })
  it('he grows up in it: never a man\'s face on a boy, never a boy\'s on a man', () => {
    expect([6, 10, 14, 25, 45].map(a => at('hero', a))).toEqual(['pogi-6', 'pogi-12', 'pogi-15', 'pogi-adult', 'pogi-adult-2'])
    expect([8, 20, 30, 46].map(a => at('mum', a))).toEqual(['rachel', 'rachel', 'rachel-2', 'rachel-3'])
    expect([8, 30, 46].map(a => at('dad', a))).toEqual(['kobi', 'kobi-2', 'kobi-3'])
    expect([8, 15, 26, 36, 45].map(a => at('mate', a))).toEqual(['ofir', 'ofir-teen', 'ofir-young', 'ofir-adult', 'ofir-adult-2'])
    expect([8, 13, 15, 26, 36].map(a => at('keren', a))).toEqual(['keren', 'keren-teen', 'keren-teen', 'keren-teen', 'keren-adult'])
    expect([8, 15, 26, 36].map(a => at('amit', a))).toEqual(['amit', 'amit', 'amit-young', 'amit-adult']) // the Drive has one picture of him before he is a man
  })
  it('one mother under both her names, and next door is Ilan until 1999 and Batya from 2000', () => {
    for (const a of AGES) expect(at('mum', a)).toBe(at('rachel', a))
    expect(portraitId('neighbour', 12, 1990)).toBe('ilan'); expect(portraitId('neighbour', 24, 2002)).toBe('neighbour')
  })
  it('the picture and the head in the street turn grey in the same year', () => {
    expect(readFileSync('lib/life/rush-render/human/human.ts', 'utf8')).toContain("eraOf('parent',y)"); expect(eraOf('parent', 2005)).toBe(1); expect(eraOf('friend', 2018)).toBe(2)
  })
  it('knows no club: the same picture everywhere, and a person nobody drew has none', () => {
    expect(/hapoel|panathinaikos|club\.id/.test(readFileSync('lib/life/hood/portraits.ts', 'utf8'))).toBe(false)
    for (const who of ['n', 'crowd', 'radio', 'crowd-maya', 'shachor', 'omer-hermesh', 'child']) expect(at(who, 20), who).toBeNull()
    expect(Object.keys(DATA).length).toBe(61)
  })
})
