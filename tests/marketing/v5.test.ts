import {describe, expect, it} from 'vitest'
import {existsSync} from 'node:fs'

const templates = () => import('../../scripts/marketing/kit/v4/templates.mjs')
const assets = () => import('../../scripts/marketing/kit/v4/assets.mjs')

describe('social pictures v5 (owner, 29.12.2026): one thing to look at, and it is the real thing', () => {
  it('a fact is read as what it is', async () => {
    const {readFact} = await import('../../scripts/marketing/kit/v4/scenes.mjs')
    expect(readFact('Modriča. Zrinjski Mostar 4-0 Modriča, Bosnian Premier League, 17 Apr 2010.')).toMatchObject({kind: 'match', home: 'Zrinjski Mostar', score: '4–0', away: 'Modriča', date: '17 Apr 2010'})
    expect(readFact('1. FC Nürnberg. FC St. Pauli 0-4 1. FC Nürnberg, 2. Bundesliga, 29 Nov 2015.')).toMatchObject({kind: 'match', home: 'FC St. Pauli', away: '1. FC Nürnberg', comp: '2. Bundesliga'})
    expect(readFact('Marcel Hartel found the net against VfL Osnabruck in minute 68, 12 May 2024.')).toMatchObject({kind: 'goal', who: 'Marcel Hartel', minute: '68'})
    expect(readFact('Citroën was on the front of Panathinaikos’s 1983/84 away shirt.')).toMatchObject({kind: 'shirt', word: 'Citroën', season: '1983/84', type: 'away'})
    expect(readFact('Hapoel Tel Aviv won the Toto Cup in 2001/02.').kind).toBe('title')
    expect(readFact('A sentence nobody planned.').kind).toBe('plain')
  })

  it('no club’s shirt rail is empty: a worn file gives its photo, a drawn one its shirt', async () => {
    const {shirts} = await assets()
    // these four went out blank: librsvg paints neither the hidden drawing nor the embedded picture
    for (const id of ['aek-athens', 'olympiacos', 'panathinaikos', 'hapoel-tel-aviv', 'celtic', 'zrinjski-mostar']) expect((await shirts(id, 3)).length, id).toBe(3)
  }, 60_000)

  it('LIFE shows art that is in the repository', async () => {
    const {lifeShot} = await assets()
    for (const s of ['stand', 'tunnel', 'scarf', 'ticket']) expect(existsSync(new URL(lifeShot(s)!)), s).toBe(true)
  })

  it('a story asks for a reply, never for a comment, and leaves Instagram its buttons', async () => {
    const {page} = await templates()
    const quiz = {club: {id: 'olympiacos', name: 'Olympiacos'}, question: 'Which season?', options: ['1999/00', '2001/02', '2002/03', '2020/21']}
    const story = await page('T10-NERDS', 'fanlife', quiz, {story: true}), feed = await page('T10-NERDS', 'fanlife', quiz)
    expect(story).toContain('Reply with your answer')
    expect(story).not.toContain('in the comments')
    expect(feed).toContain('Answer in the comments')
    expect(story).toContain('.story .foot{margin-bottom:292px}')
  })

  it('a yes-or-no question has two sides', async () => {
    const {page} = await templates()
    const html = await page('L-DEBATE', 'fanlife', {left: {club: 'hapoel-tel-aviv', name: 'Hapoel Tel Aviv'}, right: null, question: 'Is Bloomfield Stadium the loudest ground in Europe?'})
    expect(html).toMatch(/<b>Yes<\/b>[\s\S]*<b>No<\/b>/)
  })

  it('the dare can be read on every ground', async () => {
    const {dareInk} = await templates(), {lum} = await assets()
    for (const v of ['--bg:#C0111F;--hot:#D71920', '--bg:#121212;--hot:#5A3A22', '--bg:#F3C613;--hot:#15130F']) {
      const [, a, b] = dareInk(v).match(/--dareBg:(#\w{6});--dareOn:(#\w{6})/)!
      expect((Math.max(lum(a!), lum(b!)) + .05) / (Math.min(lum(a!), lum(b!)) + .05), v).toBeGreaterThan(3)
    }
  })

  it('a loader is not a game', async () => {
    const {isLoader} = await import('../../scripts/marketing/kit/v4/screens.mjs')
    expect(isLoader('KICK-OFF SOON')).toBe(true)
    expect(isLoader('01/12 0:21 CLOCK 0 PTS Back to the UEFA Cup night against Porto. Whose header arrives in the 47th minute? Didier Agathe Henrik Larsson')).toBe(false)
  })

  it('real names and real products keep their shape', async () => {
    const {nameSize} = await import('../../scripts/marketing/kit/v4/scenes.mjs'), {fillWords} = await import('../../scripts/marketing/kit/v4/prerender.mjs')
    expect(nameSize('Velež')).toBe(50)
    expect(nameSize('Anorthosis')).toBeLessThan(45) // went out as "ANORTHOSI / S"
    expect(fillWords('New in the shop: {name}.', {name: 'Mostar!'})).toBe('New in the shop: Mostar!')
  })

  it('only what is worn is worn to the match', async () => {
    const {shopDare} = await templates()
    expect(shopDare({title: 'Cup Winners! · Spun Polyester Lumbar Pillow', kind: 'more'})).toBe('The best seat in the house')
    expect(shopDare({title: 'Red Or Dead · Hoodie', kind: 'more'})).toBe('Wear it to the next match')
    expect(shopDare({title: 'Scarf Up · Mug', kind: 'more'})).toBe('Your club with every morning coffee')
    expect(shopDare({title: 'Something new', kind: 'more'})).toBe('Tag the one who needs this')
  })

  it('a live card becomes a full-height story on its own ground', async () => {
    // @ts-expect-error plain ESM shared by the tick and the GitHub backup
    const {tall} = await import('../../scripts/marketing/meta-publish.mjs')
    const sharp = (await import('sharp')).default
    const card = await sharp({create: {width: 1080, height: 1350, channels: 3, background: '#16203F'}}).png().toBuffer()
    const {data, info} = await (await tall(sharp, card)).raw().toBuffer({resolveWithObject: true})
    expect([info.width, info.height]).toEqual([1080, 1920])
    for (const y of [5, 1910]) expect(Array.from(data.subarray((y * 1080 + 500) * info.channels, (y * 1080 + 500) * info.channels + 3))).toEqual([0x16, 0x20, 0x3F])
  })
})
