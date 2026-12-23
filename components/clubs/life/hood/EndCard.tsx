'use client'
/**
 * LIFE · the hood — THE END CARD (story round 1.12.2026; the owner's screenplay, "the end card", share approved 29.11).
 * One sentence from what he did at the door, the last night he lived as the archive records it, the club, and the
 * question. Offered only after the last shot (`story/ending.ts`). The picture is painted here, in the browser: nothing is
 * sent anywhere, nothing posted by us, no name or anything personal on it. Shared through the Web Share API with the
 * file when the device can, otherwise saved as a picture.
 *
 * Its own look: a torn stub from a turnstile, the line written across it, the question stamped at the foot. Two
 * layouts: a tall card for a phone (stories), a square one for a desktop. Hapoel's own host may lay it on THE WORKER's
 * drawn page (rule two-logos: that badge only there).
 */
import {useEffect, useRef, useState} from 'react'
import {BODY, HEAD} from './type'
import {END_CARD_INK} from '@/lib/life/hood/endCardInk'
import type {EndCard as Model} from '@/lib/life/hood/story/ending'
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
export async function paintEndCard(o: {format: Format; line: string; ask: string; club: string; date: string | null; result: string | null; brand: string; kicker: string; page: string | null}): Promise<Blob | null> {
  const {w, h} = SIZE[o.format], c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) return null
  const paper = token('--life-scene-cream', END_CARD_INK.paper), ink = token('--life-scene-black', END_CARD_INK.ink), accent = token('--life-scene-car-red', END_CARD_INK.accent)
  if (o.page) {
    const img = new Image(); img.src = o.page
    await img.decode().catch(() => null)
    if (img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, w, h)
  } else { ctx.fillStyle = ink; ctx.fillRect(0, 0, w, h) }
  // the stub: a paper slip, its top edge torn, as tall as what is written on it, in the middle of the picture
  const m = Math.round(w * 0.08), pad = m + 56, width = w - pad * 2
  const big = o.format === 'story' ? 76 : 62, lh = o.format === 'story' ? 96 : 78
  // a canvas does not wait for a face: ask for it with the very words
  await Promise.all([document.fonts?.load(`700 ${big}px Karantina`, o.line + o.ask), document.fonts?.load(`500 38px Heebo`, o.kicker)]).catch(() => null)
  ctx.font = `700 ${big}px ${HEAD}`
  const said = lines(ctx, o.line, width).slice(0, 6), facts = [o.date, o.result, o.club].filter((x): x is string => !!x)
  const height = 90 + 60 + said.length * lh + 30 + facts.length * 52 + 230
  const top = Math.round((h - height) / 2), bottom = top + height
  ctx.save(); ctx.fillStyle = paper; ctx.beginPath(); ctx.moveTo(m, top)
  for (let x = m, i = 0; x <= w - m; x += 18, i++) ctx.lineTo(x, top + (i % 2 ? 9 : -5))
  ctx.lineTo(w - m, bottom); ctx.lineTo(m, bottom); ctx.closePath(); ctx.fill()
  // the perforation across the foot of the stub
  ctx.fillStyle = ink; for (let x = m + 14; x < w - m; x += 28) { ctx.beginPath(); ctx.arc(x, bottom - 150, 4, 0, Math.PI * 2); ctx.fill() }
  ctx.restore()
  ctx.fillStyle = accent; ctx.font = `700 34px ${BODY}`; ctx.fillText(o.kicker.toUpperCase(), pad, top + 90)
  ctx.fillStyle = ink; ctx.font = `700 ${big}px ${HEAD}`
  let y = top + 90 + 60 + big * 0.8
  for (const l of said) { ctx.fillText(l, pad, y); y += lh }
  // the night, as the archive records it, and the club
  ctx.font = `500 38px ${BODY}`; y += 10
  for (const l of facts) { ctx.fillText(l, pad, y); y += 52 }
  // the question, stamped
  ctx.save(); ctx.translate(pad, bottom - 50); ctx.rotate(-0.04); ctx.strokeStyle = accent; ctx.lineWidth = 5
  ctx.font = `700 ${o.format === 'story' ? 84 : 70}px ${HEAD}`; const qw = ctx.measureText(o.ask).width
  ctx.strokeRect(-18, -66, qw + 36, 88); ctx.fillStyle = accent; ctx.fillText(o.ask, 0, 0); ctx.restore()
  ctx.fillStyle = paper; ctx.font = `700 30px ${BODY}`; ctx.fillText(o.brand, m, h - Math.round(m * 0.9))
  return await new Promise(r => c.toBlob(b => r(b), 'image/png'))
}

export function EndCard({w, card, club, page, onClose, rival = null, onAlbum, onNew}: {w: W; /** U12 · Open memory album (the cupboard's memories) and New life */ onAlbum?: () => void; onNew?: () => void; card: Model; /** the rival who reached the end with him (streetPeople.ts) */ rival?: string | null; club: string; /** THE WORKER's drawn page, on Hapoel's own host only */ page: string | null; onClose: () => void}) {
  useHoldLane()
  const [url, setUrl] = useState<string | null>(null)
  const blobRef = useRef<Blob | null>(null)
  const line = w(card.lineKey), ask = w(card.askKey)
  useEffect(() => {
    let gone = false, made: string | null = null
    const format: Format = window.innerWidth < window.innerHeight ? 'story' : 'square'
    void paintEndCard({format, line, ask, club, date: card.night?.date ?? null, result: card.night?.result ?? null, brand: w('story.end.brand'), kicker: w('story.end.kicker'), page}).then(b => {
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
    <section className={css.lgEnd + " z-[60]"} role="dialog" aria-modal="true" aria-label={ask} data-life="hood-end-card">
      <div className={css.lgEndBody}>
        <div className={css.lgEndText}>
          <p className={css.lgKicker}>{w('story.end.kicker')}</p>
          <h1 className={css.lgH1}>{ask}</h1>
          <p className={css.lgEndBecame}>{[card.roleKey ? w(card.roleKey) : w(card.becameKey), card.identityKey ? w(card.identityKey) : null].filter(Boolean).join(' · ')}</p>
          <p className={css.lgEndLine}>{w(card.becameLineKey)}</p>
          <p className={css.lgEndLine}>{w(card.wealthKey)} {w(card.loveKey)} {w(card.kidsKey)}</p>
          <p className={css.lgEndLine}>{w(card.companyKey)}</p>
          <p className={css.lgEndLine}>{line}</p>
          {rival && <p>{w(rival)}</p>}
          {card.night && <p className={css.lgEndNight}>{[card.night.date, card.night.result, club].filter(Boolean).join(' · ')}</p>}
          <div className={css.lgEndActs}>
            {card.share && <>
              <button type="button" className={css.lgEndBtn + ' min-h-tap'} data-main="true" onClick={() => { void share() }} disabled={!url}>{w('story.end.share')}</button>
              <button type="button" className={css.lgEndBtn + ' min-h-tap'} onClick={save} disabled={!url}>{w('story.end.save')}</button>
            </>}
            {onAlbum && <button type="button" className={css.lgEndBtn + ' min-h-tap'} data-life="hood-end-album" onClick={onAlbum}>{w('story.end.album')}</button>}
            <button type="button" className={css.lgEndBtn + ' min-h-tap'} data-life="hood-end-city" onClick={onClose}>{w('story.end.close')}</button>
            {onNew && <button type="button" className={css.lgEndBtn + ' min-h-tap'} data-life="hood-end-new" onClick={onNew}>{w('story.end.new')}</button>}
          </div>
        </div>
        {url && <img className={css.lgEndPic} src={url} alt={w('story.end.alt')} />}
      </div>
    </section>
  )
}
