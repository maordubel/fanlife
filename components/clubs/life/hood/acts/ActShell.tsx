'use client'
/**
 * LIFE · the game — WHAT EVERY ACT SHARES: its flow (intro → 3 · 2 · 1 → play → result, and Retry straight back into the
 * count), the icons, and the picture he saves of his moment. The frame itself is one for every act, in the street and on
 * the table alike: `GlassShell.tsx`. The pure half (timings, stars, stat, story line) is `lib/life/hood/acts/shell.ts`.
 */
import {headFont, loadHead} from '@/lib/life/type'
import {useCallback, useEffect, useRef, useState} from 'react'
import {COUNT, type ShellPhase} from '@/lib/life/hood/acts/shell'
import type {Tier} from '@/lib/life/hood/acts/juice'
import {sfx} from '@/lib/life/hood/sfx'
import {langDir, screenLang} from '@/lib/life/hood/lang'

type W = (k: string, extra?: Record<string, string>) => string
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* no buzz here */ } }

/** the flow of one act: its film → count → play → result, and Retry straight back into the count. A quiet act (a kitchen, a
 *  vigil) has no count: three numbers and a whistle over a held breath are another game's */
export function useActFlow(o: {reduced?: boolean; calm?: boolean; onGo?: () => void} = {}) {
  const [phase, setPhase] = useState<ShellPhase>('intro')
  const [paused, setPaused] = useState(false)
  const [countT, setCountT] = useState(0)
  const go = useRef(o.onGo); go.current = o.onGo
  const calm = useRef(!!o.calm); calm.current = !!o.calm
  useEffect(() => {
    if (phase !== 'count') return
    const t0 = performance.now(); let last = -1, raf = 0
    const loop = (now: number) => {
      const t = (now - t0) / 1000, beat = Math.floor(t / COUNT.beatS)
      if (beat !== last && beat < COUNT.beats.length) { last = beat; const b = COUNT.beats[beat]; if (b === 'go') { sfx('whistle'); buzz([20, 30, 40]) } else { sfx('tick'); buzz(14) } }
      setCountT(t)
      if (beat >= COUNT.beats.length) { setPhase('play'); go.current?.(); return }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase])
  const start = useCallback(() => { setCountT(0); setPhase(p => p === 'play' || p === 'count' ? p : calm.current ? 'play' : 'count') }, [])
  const finish = useCallback(() => setPhase('result'), [])
  return {phase, paused, setPaused, countT, start, finish, retry: start}
}

export type ShellOutcome = {tier: Tier; /** as many as he won, where the game counts them itself (`starsWon`) */ stars?: 1 | 2 | 3; stat: {key: string; vars: Record<string, string>} | null; story: string; progress: number; /** nothing earned at all (found at the gate) */ none?: boolean}

export const PlayIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor" /></svg>
export const HandIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.4 6.5-6 6.5-2.6 0-4-1.2-5.3-3.2L4.4 14a1.5 1.5 0 0 1 2.5-1.6L9 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const CloseIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
export const StarIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 6.1 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.8 3.3 1.4-6.6-5-4.5 6.6-.7z" fill="currentColor" /></svg>
export const RetryIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const ArrowIcon = () => <svg data-arrow="" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const PinIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><circle cx="12" cy="10" r="2.3" fill="currentColor" /></svg>


/** Print the player's result locally. No account data, upload or automatic sharing. */
export function Moment({w, act, plate, title, stars, verdict, stat, className}: {className: string; w: W; act: string; plate: string | null; title: string; stars: number; verdict: string; stat: string}) {
  const [label, setLabel] = useState(() => w('story.act.shell.save'))
  async function save(button: HTMLButtonElement) {
    if (label === w('story.act.shell.saving')) return
    setLabel(w('story.act.shell.saving'))
    try {
      const field = button.closest('[data-life="hood-act"]')
      const frame = field?.querySelector('canvas')
      const poster = document.createElement('canvas')
      poster.width = 1080; poster.height = 1920
      const g = poster.getContext('2d')!
      g.direction = langDir(screenLang())
      const token = (key: string) => getComputedStyle(button).getPropertyValue(key).trim()
      const paper = token('--lg-cream'), ink = token('--lg-navy'), accent = token('--lg-accent')
      const photo = document.createElement('canvas')
      photo.width = 972; photo.height = 1215
      const p = photo.getContext('2d')!
      function fill(src: CanvasImageSource, w: number, h: number) {
        const scale = Math.max(972 / w, 1215 / h)
        p.drawImage(src, (972 - w * scale) / 2, (1215 - h * scale) / 2, w * scale, h * scale)
      }
      if (frame && frame.width && frame.height) {
        if (frame.width / frame.height > 0.9) {
          p.save(); p.filter = 'blur(30px) brightness(0.55)'; fill(frame, frame.width, frame.height); p.restore()
          const height = 972 * frame.height / frame.width
          p.drawImage(frame, 0, (1215 - height) / 2, 972, height)
        } else fill(frame, frame.width, frame.height)
      } else {
        // A 3D result uses the venue art. Never capture other canvases or the surrounding page.
        const scene = new Image()
        // the room he played it in (stage.ts), never another club's stand; else a neutral yard every club may show
        scene.src = plate ?? '/life/worker/universal/schoolyard.webp'
        await scene.decode()
        fill(scene, scene.naturalWidth, scene.naturalHeight)
      }
      // a canvas paints with the faces that are here, so the poster's own words bring theirs first (`fonts.ready` says nothing of a face nobody asked for)
      const FAN = 'FAN LIFE', SITE = 'FANLIFE.DUBELTEAM.COM', kicker = w('story.act.shell.poster').toUpperCase(), head = title.toUpperCase(), end = verdict.toUpperCase()
      await loadHead(FAN + SITE + kicker + head + end + stat)
      g.fillStyle = paper; g.fillRect(0, 0, 1080, 1920)
      g.fillStyle = accent; g.fillRect(54, 100, 54, 12)
      g.fillStyle = ink; g.font = headFont(58); g.fillText(FAN, 54, 185)
      g.font = headFont(25); g.textAlign = 'right'; g.fillText(kicker, 1026, 178)
      g.drawImage(photo, 54, 220)
      const grad = g.createLinearGradient(0, 1095, 0, 1435)
      grad.addColorStop(0, 'transparent'); grad.addColorStop(1, ink)
      g.fillStyle = grad; g.fillRect(54, 1095, 972, 340)
      g.fillStyle = paper; g.textAlign = 'left'; g.font = headFont(126); g.fillText(head, 90, 1382, 890)
      g.fillStyle = ink; g.font = headFont(79); g.fillText(end, 54, 1563, 644)
      for (let j = 0; j < 3; j++) {
        g.beginPath()
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? 19 : 43, t = k * Math.PI / 5
          g.lineTo(779 + 99 * j + r * Math.sin(t), 1526 - r * Math.cos(t))
        }
        g.closePath(); g.strokeStyle = ink; g.lineWidth = 3
        if (j < stars) { g.fillStyle = token('--lg-cloth') || accent; g.fill() }
        g.stroke()
      }
      g.font = headFont(42); g.fillStyle = ink; g.fillText(stat, 54, 1650, 955)
      g.setLineDash([12, 9]); g.lineWidth = 2; g.strokeStyle = ink
      g.beginPath(); g.moveTo(54, 1712); g.lineTo(1026, 1712); g.stroke()
      g.font = headFont(27); g.fillText(SITE, 54, 1780)
      for (let k = 0; k < 48; k++) g.fillRect(704 + k * 6.7, 1743, 1 + (k * 17 % 5), 46)
      const link = document.createElement('a')
      link.download = 'FanLife-' + act + '.png'
      link.href = poster.toDataURL('image/png'); link.click()
      setLabel(w('story.act.shell.saved'))
    } catch { setLabel(w('story.act.shell.save-again')) }
  }
  return <button type="button" className={`min-h-tap ${className ?? ''}`} data-life="save-story" onClick={e => void save(e.currentTarget)}>{label} ↓</button>
}

