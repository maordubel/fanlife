'use client'
/**
 * LIFE · THE TABLE on the notebook's first page, and the picture he sends from it (`lib/life/hood/prideTable.ts`,
 * `prideShare.ts`; rule life-pride-table). What place he has reached, who is right above him, what counts, and one button:
 * himself, as he is dressed now, and a link that puts him in his friend's table. No words in code.
 */
import {useEffect, useRef, useState} from 'react'
import type React from 'react'
import {aheadOf, pointsOf, rankOf, RANKS, rankShare, WORTH, WORTHS, type Life, type Row} from '@/lib/life/hood/prideTable'
import {paintPride, type PrideInk} from '@/lib/life/hood/prideShare'
import {SHAPES, SIZE, type Shape} from '@/lib/life/hood/displayShare'
import {FANLIFE_LOGO} from '@/lib/brand/logos'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {loadHead} from '@/lib/life/type'
import {Icon} from './Icons'
import {Portrait} from './Portrait'
import hood from './hood.module.css'
import sc from './screens.module.css'
import room from './Studio.module.css'
import css from './PrideTable.module.css'

type W = (k: string, extra?: Record<string, string>) => string

export function PrideTable({w, rows, me, who, face, clubName, onSend, onPart}: {w: W; rows: readonly Row[]; me: Life; who: (r: Row) => string; face: (r: Row) => string | null; clubName: (id: string) => string; onSend: () => void; onPart: (r: Row) => void}) {
  const points = pointsOf(me), rank = rankOf(points), next = RANKS[rank + 1], up = aheadOf(rows)
  return <section className={hood.lgNoteList + ' ' + sc.nbList + ' ' + css.table} data-life="hood-table">
    <p className={sc.hand}>{w('hood.table.title')}</p>
    <div className={css.at}>
      <b>{w(`hood.table.rank.${rank}`)}</b>
      <span className={css.bar} aria-hidden="true"><i style={{'--k': rankShare(points)} as React.CSSProperties} /></span>
      {next !== undefined && <small>{w('hood.table.next', {n: String(next - points), rank: w(`hood.table.rank.${rank + 1}`)})}</small>}
    </div>
    <ol className={css.rows}>
      {rows.map(r => { const src = face(r), name = who(r); return <li key={r.id} data-me={r.kind === 'me' || undefined} aria-label={`${w('hood.table.place', {n: String(r.place)})} · ${name} · ${w('hood.table.points', {n: String(r.points)})}`}>
        <em aria-hidden="true">{r.place}</em>
        <span className={css.face} aria-hidden="true">{src ? <Portrait src={src} lazy /> : <b>{name.charAt(0)}</b>}</span>
        <span className={css.name}><b dir="auto">{name}</b>{r.kind === 'friend' && <small>{clubName(r.club)} · {w('hood.table.age', {age: String(r.age)})}</small>}</span>
        <strong aria-hidden="true">{r.points}</strong>
        {r.kind === 'friend' && <button type="button" className={css.part + ' min-h-tap'} aria-label={w('hood.table.part', {who: name})} onClick={() => onPart(r)}><Icon n="close" /></button>}
      </li> })}
    </ol>
    <p className={css.up}>{up ? w('hood.table.ahead', {n: String(up.by), who: who(up.row)}) : w('hood.table.first')}</p>
    <button type="button" className={hood.lgBtn + ' min-h-tap'} data-primary="true" data-life="hood-table-send" onClick={onSend}>{w('hood.table.send')}</button>
    <small className={css.sub}>{w('hood.table.send.sub')}</small>
    <details className={css.how}><summary className="min-h-tap">{w('hood.table.how')}</summary><dl>{WORTHS.map(k => <div key={k}><dt>{w(`hood.table.worth.${k}`)}</dt><dd><bdi>{me[k]} × {WORTH[k]}</bdi></dd></div>)}</dl></details>
  </section>
}

/** his picture, ready to send: made on his phone, sent only by his own hand, and the link goes with it */
export function PrideShare({w, me, rows, year, club, ink, him, link, cue, reduced, onClose}: {w: W; me: Life; rows: readonly Row[]; year: number | null; club: string; ink: {p: string; on: string}; /** himself, cut out, as he is dressed now (stage.ts → heroPhoto) */ him: () => string | null; link: string; cue: (n: string) => void; reduced: boolean; onClose: () => void}) {
  const [shape, setShape] = useState<Shape>('story'), [made, setMade] = useState<Partial<Record<Shape, {url: string; blob: Blob}>>>({}), root = useRef<HTMLElement>(null)
  const points = pointsOf(me), rank = w(`hood.table.rank.${rankOf(points)}`), text = w('hood.table.pic.text', {rank, n: String(points)})
  const street = rows.filter(r => r.kind !== 'friend'), place = street.findIndex(r => r.kind === 'me') + 1
  useEffect(() => { let gone = false; const urls: string[] = [], el = root.current; if (!el) return; el.focus({preventScroll: true})
    const v = (n: string) => getComputedStyle(el).getPropertyValue(n).trim(), rtl = langDir(screenLang()) === 'rtl', k: PrideInk = {...ink, paper: v('--lg-cream'), ink: v('--lg-navy'), rtl}, photo = him()
    const t = {rank, who: [`\u2068${me.name}\u2069`, w('hood.table.age', {age: String(me.age)}), year ? String(year) : ''].filter(Boolean).join(' · '), points: w('hood.table.points', {n: String(points)}), place: w('hood.table.pic.of', {place: String(place), all: String(street.length)}), ask: w('hood.table.pic.ask'), club, link: 'fanlife.dubelteam.com'}
    void (async () => { await loadHead(Object.values(t).join(' '))
      for (const s of SHAPES) { const c = await paintPride(s, photo, me.age, t, k, FANLIFE_LOGO[512]), blob = c && await new Promise<Blob | null>(r => c.toBlob(r, 'image/png')); if (gone) return; if (blob) { const url = URL.createObjectURL(blob); urls.push(url); setMade(m => ({...m, [s]: {url, blob}})) } } })()
    return () => { gone = true; urls.forEach(u => URL.revokeObjectURL(u)) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const now = made[shape], name = `fanlife-life-${shape}.png`
  const save = () => { if (!now) return; const a = document.createElement('a'); a.href = now.url; a.download = name; a.click(); cue('keep') }
  const send = async () => { if (!now) return; const file = new File([now.blob], name, {type: 'image/png'}), with_ = {files: [file], title: rank, text: `${text} ${link}`}
    try { if (navigator.canShare?.(with_)) { await navigator.share(with_); return } if (navigator.share) { await navigator.share({title: rank, text, url: link}); return } } catch { return /* he changed his mind */ }
    try { await navigator.clipboard.writeText(`${text} ${link}`) } catch { /* the picture is his all the same */ } save() }
  return <section ref={root} className={`${room.room} z-[82]`} data-life="table-share" data-reduced={reduced} dir={langDir(screenLang())} role="dialog" aria-modal="true" aria-label={w('hood.table.pic.title')} tabIndex={-1} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }}>
    <header className={room.top}><h2 className={room.title}>{w('hood.table.pic.title')}</h2></header>
    <div className={room.floor}><span className={room.shot} style={{aspectRatio: `${SIZE[shape].w} / ${SIZE[shape].h}`, '--ar': SIZE[shape].w / SIZE[shape].h} as React.CSSProperties}>{now && <img key={shape} src={now.url} alt={w('hood.table.pic.alt')} />}</span></div>
    <div className={room.answer + ' ' + css.send}>
      <div className={room.shapes} role="radiogroup" aria-label={w('hood.table.pic.title')}>{SHAPES.map(s => <button key={s} type="button" className="min-h-tap" role="radio" aria-checked={shape === s} data-life={`table-${s}`} onClick={() => { setShape(s); cue('click') }}><i style={{aspectRatio: `${SIZE[s].w} / ${SIZE[s].h}`}} aria-hidden="true" /><span>{w(`hood.studio.share.${s}`)}</span></button>)}</div>
      <button type="button" className={room.big + ' min-h-tap'} data-life="table-send" disabled={!now} onClick={() => { void send() }}>{w('hood.studio.share.send')}</button>
      <div className={room.pair}><button type="button" className={room.small + ' min-h-tap'} data-life="table-save" disabled={!now} onClick={save}>{w('hood.studio.share.save')}</button><button type="button" className={room.small + ' min-h-tap'} data-life="table-back" onClick={onClose}>{w('hood.table.pic.back')}</button></div>
    </div>
  </section>
}
