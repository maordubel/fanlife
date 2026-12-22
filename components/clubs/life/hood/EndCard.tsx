'use client'
/**
 * LIFE · the hood — THE END CARD (story round 1.12.2026; the owner's screenplay, "the end card", share approved 29.11).
 * One sentence from what he did at the door, the last night he lived as the archive records it, the club, and the
 * question. Offered only after the last shot (`story/ending.ts`). The picture is painted here, in the browser: nothing is
 * sent anywhere, nothing posted by us, no name or anything personal on it. Shared through the Web Share API with the
 * file when the device can, otherwise saved as a picture.
 *
 * Its own look: a stub from a turnstile with the club's scarf along its top, the line across it, the question on the part he tears off. Two
 * layouts: a tall card for a phone (stories), a square one for a desktop. Hapoel's own host may lay it on THE WORKER's
 * drawn page (rule two-logos: that badge only there).
 */
import {useEffect, useRef, useState} from 'react'
import {END_CARD_INK} from '@/lib/life/hood/endCardInk'
import type {EndCard as Model} from '@/lib/life/hood/story/ending'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import css from './hood.module.css'
import {useHoldLane} from './card/bus'

type W = (k: string, extra?: Record<string, string>) => string
type Format = 'story' | 'square'
const SIZE: Record<Format, {w: number; h: number}> = {story: {w: 1080, h: 1920}, square: {w: 1080, h: 1080}}

/** the colours come from the design tokens on the page (no literal colour in code); a missing token falls back to ink on paper */
function token(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function lines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = []
  let cur = ''
  for (const word of text.split(/\s+/)) { const t = cur ? `${cur} ${word}` : word; if (ctx.measureText(t).width > width && cur) { out.push(cur); cur = word } else cur = t }
  if (cur) out.push(cur)
  return out
}

/** paint the card; resolves with a PNG blob */
export async function paintEndCard(o: {format: Format; line: string; ask: string; club: string; date: string | null; result: string | null; brand: string; kicker: string; page: string | null; /** the language reads from the right */ rtl?: boolean; /** the club's ink that reads on paper (shell.ts inkFor) */ accent?: string}): Promise<Blob | null> {
  const {w, h} = SIZE[o.format], c = document.createElement('canvas'), tall = o.format === 'story'
  c.width = w; c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const paper = token('--life-scene-awning-cream', END_CARD_INK.paper), ink = token('--life-scene-navy', END_CARD_INK.ink), accent = o.accent || token('--life-scene-car-red', END_CARD_INK.accent)
  // the signboard's face in every script: the same stack as the game's heads
  const HEAD = `'Life Latin Head', 'Weekly Greek Caps', 'Life Hebrew Head', 'Arial Narrow', sans-serif`, BODY = `'Heebo', 'Noto Sans', system-ui, sans-serif`
  await Promise.all(["800 60px 'Life Latin Head'", "800 60px 'Weekly Greek Caps'", "800 60px 'Life Hebrew Head'"].map(f => document.fonts?.load(f, o.line + o.ask).catch(() => null)))
  if (o.page) {
    const img = new Image(); img.src = o.page
    await img.decode().catch(() => null)
    if (img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, w, h)
  } else {
    ctx.fillStyle = ink; ctx.fillRect(0, 0, w, h)
    // the floodlight over it
    const g = ctx.createRadialGradient(w / 2, 0, 0, w / 2, 0, h * 0.8); g.addColorStop(0, accent); g.addColorStop(1, ink)
    ctx.globalAlpha = 0.5; ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1
  }
  // the stub: a paper slip with the club's scarf along its top, its foot torn off along the perforation
  const m = Math.round(w * 0.07), pad = m + 60, width = w - pad * 2, x = o.rtl ? w - pad : pad
  ctx.direction = o.rtl ? 'rtl' : 'ltr'; ctx.textAlign = 'start'
  const size = (text: string, from: number, face: string, max: number) => { let s = from, l: string[]; do { ctx.font = `600 ${s}px ${face}`; l = lines(ctx, text, width); s -= 4 } while (l.length > max && s > 34); return {l, s: s + 4} }
  const said = size(o.line, tall ? 84 : 64, HEAD, tall ? 7 : 5), ask = size(o.ask, tall ? 104 : 80, HEAD, 2)
  ctx.font = `600 38px ${BODY}`
  const facts = [o.date, o.result, o.result?.includes(o.club) ? null : o.club].flatMap(f => (f ? lines(ctx, f, width) : []))
  const lh = said.s * 1.18, height = 44 + 110 + said.l.length * lh + 40 + facts.length * 56 + 90 + ask.l.length * ask.s * 1.12 + 70
  const top = Math.round((h - height) / 2), bottom = top + height, cut = bottom - 70 - ask.l.length * ask.s * 1.12 - 40
  ctx.save(); ctx.fillStyle = paper; ctx.beginPath(); ctx.roundRect(m, top, w - m * 2, height, 34); ctx.fill(); ctx.clip()
  for (let i = m, k = 0; i < w - m; k++) { const wide = k % 2 ? 26 : 74; ctx.fillStyle = k % 2 ? paper : accent; ctx.fillRect(i, top, wide, 44); i += wide }
  ctx.restore()
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = ink
  for (const e of [m, w - m]) { ctx.beginPath(); ctx.arc(e, cut, 22, 0, Math.PI * 2); ctx.fill() }
  for (let i = m + 46; i < w - m - 30; i += 30) ctx.fillRect(i, cut - 2, 16, 4)
  ctx.restore()
  let y = top + 44 + 74
  ctx.fillStyle = accent; ctx.font = `600 38px ${HEAD}`; ctx.fillText(o.kicker, x, y)
  ctx.fillStyle = ink; ctx.font = `600 ${said.s}px ${HEAD}`; y += 36 + said.s * 0.86
  for (const l of said.l) { ctx.fillText(l, x, y); y += lh }
  // the night, as the archive records it, and the club
  ctx.font = `600 38px ${BODY}`; y += 4
  // a line without Hebrew letters keeps its own order, set from the same edge
  ctx.textAlign = o.rtl ? 'right' : 'left'
  for (const l of facts) { ctx.direction = o.rtl && /[\u0590-\u05ff]/.test(l) ? 'rtl' : 'ltr'; ctx.fillText(l, x, y); y += 56 }
  ctx.direction = o.rtl ? 'rtl' : 'ltr'; ctx.textAlign = 'start'
  // the question on the part he tears off
  ctx.fillStyle = accent; ctx.font = `600 ${ask.s}px ${HEAD}`; y = cut + 30 + ask.s * 0.92
  for (const l of ask.l) { ctx.fillText(l, x, y); y += ask.s * 1.12 }
  ctx.fillStyle = paper; ctx.font = `600 34px ${HEAD}`; ctx.textAlign = 'center'; ctx.fillText(o.brand, w / 2, Math.min(h - 26, bottom + 70))
  return await new Promise(r => c.toBlob(b => r(b), 'image/png'))
}

export function EndCard({w, card, club, page, onClose, rival = null, onAlbum, onNew}: {w: W; /** U12 · Open memory album (the cupboard's memories) and New life */ onAlbum?: () => void; onNew?: () => void; card: Model; /** the rival who reached the end with him (streetPeople.ts) */ rival?: string | null; club: string; /** THE WORKER's drawn page, on Hapoel's own host only */ page: string | null; onClose: () => void}) {
  useHoldLane()
  const [url, setUrl] = useState<string | null>(null)
  const blobRef = useRef<Blob | null>(null), root = useRef<HTMLElement | null>(null)
  const line = w(card.lineKey), ask = w(card.askKey)
  useEffect(() => {
    let gone = false, made: string | null = null
    const format: Format = window.innerWidth < window.innerHeight ? 'story' : 'square'
    void paintEndCard({format, line, ask, club, date: card.night?.date ?? null, result: card.night?.result ?? null, brand: w('story.end.brand'), kicker: w('story.end.kicker'), page, rtl: langDir(screenLang()) === 'rtl', accent: root.current ? getComputedStyle(root.current).getPropertyValue('--lg-paper-accent').trim() : ''}).then(b => {
      if (gone || !b) return
      blobRef.current = b; made = URL.createObjectURL(b); setUrl(made)
    })
    return () => { gone = true; if (made) URL.revokeObjectURL(made) }
  }, [line, ask, club, card.night, page, w])
  const save = () => { if (!url) return; const a = document.createElement('a'); a.href = url; a.download = 'where-were-you.png'; a.click() }
  const share = async () => {
    const b = blobRef.current
    if (!b) return
    const file = new File([b], 'where-were-you.png', {type: 'image/png'})
    if (navigator.canShare?.({files: [file]})) { await navigator.share({files: [file], title: ask}).catch(() => null); return }
    save()
  }
  return (
    <section ref={root} className={css.lgEnd + " z-[60]"} role="dialog" aria-modal="true" aria-label={ask} dir={langDir(screenLang())} data-life="hood-end-card">
      <div className={css.lgEndBody}>
        {/* the question and the night; the stub he can send; then what he became */}
        <header className={css.lgEndHead}>
          <p className={css.lgKicker}>{w('story.end.kicker')}</p>
          <h1 className={css.lgH1}>{ask}</h1>
          {card.night && <p className={css.lgEndNight}>{[card.night.date, card.night.result, card.night.result?.includes(club) ? null : club].filter(Boolean).map((x, i) => <bdi key={i}>{i ? ' · ' : ''}{x}</bdi>)}</p>}
        </header>
        {url && <img className={css.lgEndPic} src={url} alt={w('story.end.alt')} />}
        <div className={css.lgEndActs}>
          {card.share && <button type="button" className={css.lgBtn + ' min-h-tap'} data-primary="true" onClick={() => { void share() }} disabled={!url}>{w('story.end.share')}</button>}
          {card.share && <button type="button" className={css.lgBtn + ' min-h-tap'} onClick={save} disabled={!url}>{w('story.end.save')}</button>}
          {onAlbum && <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="hood-end-album" onClick={onAlbum}>{w('story.end.album')}</button>}
          <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="hood-end-city" onClick={onClose}>{w('story.end.close')}</button>
          {onNew && <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="hood-end-new" onClick={onNew}>{w('story.end.new')}</button>}
        </div>
        <div className={css.lgEndLife}>
          <h2>{[card.roleKey ? w(card.roleKey) : w(card.becameKey), card.identityKey ? w(card.identityKey) : null].filter(Boolean).join(' · ')}</h2>
          <p>{line}</p>
          <p>{w(card.becameLineKey)} {w(card.wealthKey)}</p>
          <p>{w(card.loveKey)} {w(card.kidsKey)} {w(card.companyKey)}</p>
          {rival && <p>{w(rival)}</p>}
        </div>
      </div>
    </section>
  )
}
