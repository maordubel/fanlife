/** Render v4 pages: a PNG for the feed, an MP4 story that moves (owner, 14.11.2026: "stories that move, alive").
 *  Stories are drawn frame by frame: every CSS animation on the page is paused and set to the frame's time, so the
 *  video is identical on every run and needs no screen recorder. Needs Playwright's Chromium and ffmpeg (CI has both). */
import {existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {page as build} from './templates.mjs'

const SFX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../public/life/sfx')
/** a silent story is skipped: our own terrace recordings (public/life/sfx, source maor-2026-09) under every one — a clock
 *  while a question waits, the build-up and the roar under the rest */
const SOUND = {'T10-NERDS': [['crowd-real-murmur', 0, .7], ['clock-tick', 1600, .9, 5]], 'L-QUIZ': [['crowd-real-murmur', 0, .7], ['clock-tick', 1600, .9, 5]], 'L-DEBATE': [['crowd-bed', 0, .9]]}
export const soundFor = t => (SOUND[t] || [['crowd-real-goal', 0, .8]]).filter(([f]) => existsSync(path.join(SFX, f + '.m4a')))

let browser // the launch itself is kept, so pictures drawn side by side share one browser
function launch() {
  browser ??= import('playwright').then(({chromium}) => chromium.launch(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {}))
  return browser
}
export async function close() { const b = browser; browser = null; if (b) await (await b).close() }

async function open(html, height) {
  const b = await launch()
  const dir = mkdtempSync(path.join(tmpdir(), 'fl-v4-'))
  const file = path.join(dir, 'p.html')
  writeFileSync(file, html)
  const p = await b.newPage({viewport: {width: 1080, height}})
  await p.goto('file://' + file)
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(150)
  await fit(p)
  return {p, dir}
}

/** a long headline gives way instead of pushing the foot off the picture: [data-fit] shrinks until the body holds it */
async function fit(p) {
  // measured with every element at rest: a headline still flying in at double size is not too long
  const rest = await p.addStyleTag({content: '*,*::before,*::after{animation:none!important}'})
  await p.evaluate(() => {
    const body = document.querySelector('.body'), els = [...document.querySelectorAll('[data-fit]')]
    if (!body || !els.length) return
    const tight = () => { const s = document.querySelector('.stage'); return body.scrollHeight > body.clientHeight + 1 || (s && s.offsetHeight < 270) || els.some(e => e.scrollWidth > e.clientWidth + 1) }
    for (let i = 0; i < 24 && tight(); i++) for (const e of els) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * .95 + 'px'
  })
  await rest.evaluate(e => e.remove())
}

/** text that leaves its box or the frame: the picture is refused, like the v2 fits() guard */
async function overflow(p) {
  return p.evaluate(() => {
    const bad = []
    for (const el of document.querySelectorAll('.h,.lead,.k,.tag,.btn,.ans b,.cell b')) {
      const r = el.getBoundingClientRect()
      if (r.right > 1080.5 || r.left < -.5 || el.scrollWidth > el.clientWidth + 2) bad.push(el.textContent.trim().slice(0, 40))
    }
    return bad
  })
}

export async function png(t, app, data, {story = false} = {}) {
  const html = await build(t, app, data, {story})
  if (!html) return null
  const {p, dir} = await open(html, story ? 1920 : 1350)
  try {
    const bad = await overflow(p)
    if (bad.length) throw Error(`${t}: text runs off the picture — ${bad.join(' | ')}`)
    return await p.screenshot({type: 'png'})
  } finally { await p.close(); rmSync(dir, {recursive: true, force: true}) }
}

/** a 1080 × 1920 story video: `seconds` long at `fps`, every animation seeked frame by frame */
export async function story(t, app, data, {seconds = 7, fps = 30, out} = {}) {
  const html = await build(t, app, data, {story: true, motion: true})
  if (!html) return null
  const {p, dir} = await open(html, 1920)
  try {
    await p.evaluate(() => document.getAnimations().forEach(a => a.pause()))
    const n = Math.round(seconds * fps)
    for (let i = 0; i < n; i++) {
      const ms = i * 1000 / fps
      await p.evaluate(ms => document.getAnimations().forEach(a => { a.currentTime = ms }), ms)
      await p.screenshot({path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92})
    }
    const target = out || path.join(dir, 'story.mp4')
    // each cue is an input; one that repeats (the clock) is laid once a second
    const cues = soundFor(t).flatMap(([f, ms, vol, times = 1]) => Array.from({length: times}, (_, i) => [f, ms + i * 1000, vol]))
    const mix = cues.length ? ['-filter_complex', `${cues.map(([, ms, vol], i) => `[${i + 1}:a]volume=${vol},adelay=${ms}:all=1[a${i}]`).join(';')};${cues.map((_, i) => `[a${i}]`).join('')}amix=inputs=${cues.length}:duration=longest:normalize=0,apad,atrim=0:${seconds},afade=t=in:d=0.15,afade=t=out:st=${seconds - .6}:d=0.6[a]`, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100'] : []
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%04d.jpg'), ...cues.flatMap(([f]) => ['-i', path.join(SFX, f + '.m4a')]), ...mix, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', target])
    if (r.status !== 0) throw Error('ffmpeg: ' + String(r.stderr).slice(0, 300))
    return target
  } finally { await p.close(); for (const f of readdirSync(dir)) if (f.endsWith('.jpg') || f.endsWith('.html')) rmSync(path.join(dir, f)) }
}
