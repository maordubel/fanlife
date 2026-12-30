/** LIFE · the hand games are played on our own things, in his own place (rule life-close-ups-are-ours). */
import {createHash} from 'node:crypto'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {BACK_IDS, backOf} from '@/lib/life/hood/acts/backs'
import {actStage} from '@/lib/life/hood/acts/stage'
import {CLOSE_UPS, MATES_SHEET} from '@/lib/life/hood/acts/scenes/plates'
import {PACKET_FACE} from '@/lib/life/packetFace'
import {LIFE_PILOTS} from '@/lib/life/hood/pilots'

const file = (src: string) => readFileSync('public' + src.split('?')[0]), hash = (b: Buffer) => createHash('sha256').update(b).digest('hex').slice(0, 8)
describe('the close-ups', () => {
  it('are the pictures that ship: every hash is the file’s own, and a phone can carry them', () => {
    for (const src of [CLOSE_UPS, MATES_SHEET]) { expect(src.split('?v=')[1], src).toBe(hash(file(src))); expect(file(src).length).toBeLessThan(260_000) }
    expect(readdirSync('public/life/backs').sort()).toEqual(BACK_IDS.map(i => `${i}.webp`).sort())
    for (const club of LIFE_PILOTS) for (const [set, room, era] of [['home', 'kitchen', '80s'], ['home', 'living', '80s'], ['kiosk', 'counter', '80s'], ['corner', 'stop', '90s'], ['street', null, '90s'], ['pitch', null, '80s'], ['school', 'yard', '80s'], ['bus', 'stop', '90s'], ['ground', 'terrace', '90s'], ['ground', 'terrace', '10s']] as const) {
      const src = backOf(set, room, era, club); expect(src, `${club} ${set}`).toBeTruthy(); expect(src!.split('?v=')[1], src!).toBe(hash(file(src!))); expect(file(src!).length, src!).toBeLessThan(260_000) }
  })
  it('a game at home, at the kiosk or on the terrace has his own place behind it, and another club never has it', () => {
    for (const club of LIFE_PILOTS) for (const [act, place] of [['radio-dial', 'home'], ['phone-call', 'home'], ['coin-count', 'kiosk'], ['find-my-people', 'ground']] as const) expect(actStage({act, place, year: 1990, club}).plate, `${club} ${act}`).toContain(`/life/backs/${club}-`)
    expect(actStage({act: 'coin-count', place: 'kiosk', year: 1990, club: 'celtic'}).plate).not.toContain('/life/backs/')
  })
  it('the old sheet from outside is gone, and the packet is printed once', () => {
    expect(existsSync('public/life/art/matchday.webp')).toBe(false); expect(PACKET_FACE.w).toBeLessThan(PACKET_FACE.h)
    for (const f of ['lib/life/rush-render/human/print.ts', 'lib/life/hood/acts/scenes/album.ts']) expect(readFileSync(f, 'utf8')).toContain('drawPacket(')
  })
})
