'use client'
/**
 * LIFE · HIS DISPLAY, before and after the act (mini-games wave 3). Before: the one he folded in the corner or a new one,
 * the workshop (`Studio.tsx`), and the question that makes it a night with friends: does he paint it with them, or do
 * they. After it went up: his pictures, three shapes, to send or to keep (`displayShare.ts`). Every answer is his; nothing
 * is posted by us and nothing leaves the phone unless he sends it.
 */
import {useEffect, useMemo, useRef, useState} from 'react'
import {DESIGN_FLAG, dyeOf, keep, opened, PAINT_FLAG, starters, type Design} from '@/lib/life/hood/studio'
import {loadFigures, paintDesign, wornDesign, type Figures, type Paint} from '@/lib/life/hood/studioDraw'
import {displayArt, showDisplay} from '@/lib/life/hood/displayArt'
import {CLOTH, rollOf} from '@/lib/life/hood/acts3d/cloth'
import {paintShare, SHAPES, SIZE, type Shape} from '@/lib/life/hood/displayShare'
import {FANLIFE_LOGO} from '@/lib/brand/logos'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {BODY, HEAD, loadHead} from '@/lib/life/type'
import {Studio} from './Studio'
import css from './Studio.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type Bench = {pots: readonly string[]; club: string; /** his club's colour, and what reads on it */ ink: {p: string; on: string}; crest: string | null; wall: string | null}
type Flags = Readonly<Record<string, unknown>>
const rtlNow = () => langDir(screenLang()) === 'rtl'
const picture = async (src: string | null): Promise<HTMLImageElement | null> => { if (!src) return null; const i = new Image(); i.crossOrigin = 'anonymous'; i.src = src; await i.decode().catch(() => null); return i.naturalWidth ? i : null }
/** the colour his club's cloth is dyed in: the badge's own (`studio.ts → dyeOf`) */
export async function clubDye(p: string, crest: string | null): Promise<string> {
  const i = await picture(crest); if (!i) return p
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d', {willReadFrequently: true}); if (!x) return p
  try { x.drawImage(i, 0, 0, 48, 48); return dyeOf(p, x.getImageData(0, 0, 48, 48).data) } catch { return p }
}
const wordsOf = (w: W, club: string) => ({club, home: w('hood.studio.line.home'), dad: w('hood.studio.line.dad'), loud: w('hood.studio.line.loud')})

/** hand the renderer his drawing: as he drew it, and as it came out of the paint. A life that never drew gets the first idea on the wall. */
export async function hangDisplay(b: Bench, flags: Flags, w: W): Promise<void> {
  const d = opened(flags[DESIGN_FLAG]) ?? starters({pots: b.pots, words: wordsOf(w, b.club)})[0]!, said = d.things.map(t => (t.k === 'word' ? t.text : '')).join(' ')
  const [figures, crest] = await Promise.all([loadFigures() as Promise<Figures>, picture(b.crest), loadHead(said)]), p: Paint = {pots: b.pots, figures, font: HEAD, rtl: rtlNow(), crest, wall: b.wall}
  const clean = paintDesign(d, p, 768), roll = rollOf(flags[PAINT_FLAG])
  showDisplay({clean, worn: roll ? wornDesign(clean, roll, {cols: CLOTH.cols, raw: displayArt.raw, ink: displayArt.ink}) : clean})
}

/* ─────────── before ─────────── */
export function DisplayDesk({w, bench, flags, cue, reduced, onReady, onLeave}: {w: W; bench: Bench; flags: Flags; cue: (n: string) => void; reduced: boolean; onReady: (o: {flags: Record<string, string>; roll: boolean; made: boolean}) => void; onLeave: () => void}) {
  const had = useMemo(() => opened(flags[DESIGN_FLAG]), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState<'again' | 'studio' | 'who'>(had ? 'again' : 'studio'), [d, setD] = useState<Design | null>(had)
  const done = (roll: boolean) => { cue('stamp-pass'); onReady({flags: {[DESIGN_FLAG]: keep(d!), [PAINT_FLAG]: ''}, roll, made: true}) }
  if (step === 'studio') return <Studio w={w} pots={bench.pots} club={bench.club} crest={bench.crest} wall={bench.wall} start={d} rtl={rtlNow()} cue={cue} reduced={reduced} onDone={x => { setD(x); setStep('who') }} onLeave={onLeave} />
  return <Sheet w={w} bench={bench} d={d!} k={step} back={step === 'who' ? () => setStep('studio') : onLeave} reduced={reduced}>
    {step === 'again'
      ? <><button type="button" autoFocus className={css.big + ' min-h-tap'} data-life="display-same" onClick={() => { cue('page'); onReady({flags: {}, roll: false, made: false}) }}>{w('hood.studio.again.same')}</button><button type="button" className={css.small + ' min-h-tap'} data-life="display-new" onClick={() => { cue('page'); setStep('studio') }}>{w('hood.studio.again.new')}</button></>
      : <><button type="button" autoFocus className={css.big + ' min-h-tap'} data-life="display-me" onClick={() => done(true)}>{w('hood.studio.ask.me')}</button><button type="button" className={css.small + ' min-h-tap'} data-life="display-them" onClick={() => done(false)}>{w('hood.studio.ask.them')}</button></>}
  </Sheet>
}

/** his cloth on the workshop's floor, one line, two answers */
function Sheet({w, bench, d, k, back, reduced, children}: {w: W; bench: Bench; d: Design; k: 'again' | 'who'; back: () => void; reduced: boolean; children: React.ReactNode}) {
  const [url, setUrl] = useState<string | null>(null), title = w(k === 'who' ? 'hood.studio.ask.title' : 'hood.studio.again.title')
  useEffect(() => { let gone = false; void Promise.all([loadFigures(), picture(bench.crest)]).then(([figures, crest]) => { if (!gone) setUrl(paintDesign(d, {pots: bench.pots, figures, font: HEAD, rtl: rtlNow(), crest, wall: bench.wall}, 720).toDataURL('image/webp', 0.86)) }); return () => { gone = true } }, [bench, d])
  return <section className={`${css.room} z-[82]`} data-life={`display-${k}`} data-reduced={reduced} role="dialog" aria-modal="true" aria-label={title}>
    <header className={css.top}><button type="button" className={css.icon + ' min-h-tap'} data-life="display-back" aria-label={w('hood.studio.leave')} onClick={back}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 5l-7 7 7 7" /></svg></button></header>
    <div className={css.floor}>{url && <img className={css.laid} src={url} alt="" />}</div>
    <div className={css.answer}><h2>{title}</h2>{k === 'who' && <p>{w('hood.studio.ask.line')}</p>}{children}</div>
  </section>
}

/* ─────────── after ─────────── */
export function DisplayShare({w, bench, link, cue, reduced, onClose}: {w: W; bench: Bench; /** where the picture sends whoever sees it: his club on FAN LIFE */ link: string; cue: (n: string) => void; reduced: boolean; onClose: () => void}) {
  const [shape, setShape] = useState<Shape>('story'), [made, setMade] = useState<Partial<Record<Shape, {url: string; blob: Blob}>>>({}), root = useRef<HTMLElement>(null)
  const said = w('hood.studio.share.said'), ask = w('hood.studio.share.ask')
  useEffect(() => { let gone = false; const urls: string[] = [], el = root.current; if (!el) return
    const v = (n: string) => getComputedStyle(el).getPropertyValue(n).trim(), cloth = displayArt.worn ?? displayArt.clean; if (!cloth) return
    void (async () => { await loadHead(said + ask + bench.club)
      for (const s of SHAPES) { const c = await paintShare(s, cloth, {said, ask, club: bench.club, link: link.replace(/^https?:\/\//, '')}, {...bench.ink, paper: v('--lg-cream'), ink: v('--lg-navy'), head: HEAD, body: BODY, rtl: rtlNow()}, FANLIFE_LOGO[512]), blob = c && await new Promise<Blob | null>(r => c.toBlob(r, 'image/png')); if (gone || !blob) return; const url = URL.createObjectURL(blob); urls.push(url); setMade(m => ({...m, [s]: {url, blob}})) } })()
    return () => { gone = true; urls.forEach(u => URL.revokeObjectURL(u)) } }, [bench, link, said, ask])
  const now = made[shape], name = `fanlife-display-${shape}.png`
  const save = () => { if (!now) return; const a = document.createElement('a'); a.href = now.url; a.download = name; a.click(); cue('keep') }
  const send = async () => { if (!now) return; const file = new File([now.blob], name, {type: 'image/png'})
    if (navigator.canShare?.({files: [file]})) { await navigator.share({files: [file], title: said, text: `${said} ${ask} ${link}`}).catch(() => null); return }
    save() }
  return <section ref={root} className={`${css.room} z-[82]`} data-life="display-share" data-reduced={reduced} role="dialog" aria-modal="true" aria-label={w('hood.studio.share.title')} tabIndex={-1} onKeyDown={e => { if (e.key === 'Escape') onClose() }}>
    <header className={css.top}><h2 className={css.title}>{w('hood.studio.share.title')}</h2></header>
    <div className={css.floor}><span className={css.shot} style={{aspectRatio: `${SIZE[shape].w} / ${SIZE[shape].h}`, '--ar': SIZE[shape].w / SIZE[shape].h} as React.CSSProperties}>{now && <img key={shape} src={now.url} alt={w('hood.studio.share.alt')} />}</span></div>
    <div className={css.answer}>
      <div className={css.shapes} role="radiogroup" aria-label={w('hood.studio.share.line')}>{SHAPES.map(s => <button key={s} type="button" className="min-h-tap" role="radio" aria-checked={shape === s} data-life={`display-${s}`} onClick={() => { setShape(s); cue('click') }}><i style={{aspectRatio: `${SIZE[s].w} / ${SIZE[s].h}`}} />{w(`hood.studio.share.${s}`)}</button>)}</div>
      <button type="button" autoFocus className={css.big + ' min-h-tap'} data-life="display-send" disabled={!now} onClick={() => { void send() }}>{w('hood.studio.share.send')}</button>
      <div className={css.pair}><button type="button" className={css.small + ' min-h-tap'} data-life="display-save" disabled={!now} onClick={save}>{w('hood.studio.share.save')}</button><button type="button" className={css.small + ' min-h-tap'} data-life="display-go" onClick={onClose}>{w('hood.studio.share.go')}</button></div>
    </div>
  </section>
}
