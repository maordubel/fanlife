/**
 * LIFE is one engine for every club, so a name that belongs to one club must never be painted for another.
 * The owner (22.10.2026): "there should not be THE RED BOX in every club". Hapoel's keepsake box is the Red
 * Box — The Worker's name for it; every other club's box carries that club's own name.
 */
import {readFileSync, readdirSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'

const read = (p: string) => readFileSync(p, 'utf8')
const walk = (d: string): string[] => readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])

describe('LIFE · a club-specific name is painted only for the club that owns it', () => {
  it('no LIFE component or word letters "Red Box" (the room engine that named Hapoel\'s box left on 1.12.2026)', () => {
    const files = [...walk('components/clubs/life'), ...walk('lib/life/hood')].filter(f => /\.(tsx|ts)$/.test(f))
    const offenders = files.filter(f => /red box/i.test(read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')))
    expect(offenders).toEqual([])
  })
})
