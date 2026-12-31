import {execFileSync} from 'node:child_process'
import {readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import {CLIPS} from '@/lib/life/hood/clips'

/** rule life-films-live (owner, 22.12.2026): LIFE's films are played by the engine, never by a video file */
const files = (dir: string): string[] => readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)])

describe('LIFE plays its films from the live engine', () => {
  it('no video file ships with LIFE (the voices and the score are sound in a video container)', () => {
    const sound = /public\/life\/(vo|music)\//
    const video = execFileSync('git', ['ls-files', 'public/life'], {encoding: 'utf8', maxBuffer: 1 << 26}).split('\n').filter(f => /\.(mp4|webm|mov|m4v|ogv)$/i.test(f) && !sound.test(f))
    // rule life-rendered-clips (owner, 31.12.2026): a club's few rendered moments, each named in clips.ts, are the one exception
    const clips = Object.values(CLIPS).flatMap(c => [c.tall, c.wide]).map(f => `public${f}`)
    expect(video.filter(f => !clips.includes(f))).toEqual([])
  })
  it('no screen of the game names a video file or carries a video element of its own', () => {
    const src = [...files('components/clubs/life/hood'), ...files('components/life'), ...files('lib/life/hood')].filter(f => /\.tsx?$/.test(f))
    const bad = src.filter(f => !/hood\/(ClipFilm\.tsx|clips\.ts)$/.test(f)).filter(f => { const t = readFileSync(f, 'utf8'); return /<video\b/.test(t) || /\/life\/(film|transitions|reels|opening)\/|\.mp4['"`]/.test(t) })
    expect(bad).toEqual([])
  })
})
