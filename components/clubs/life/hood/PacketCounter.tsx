'use client'
/**
 * LIFE · the hood — STICKERS ON THE COUNTER (lib/life/hood/packets.ts; owner, 27.12.2026: "improve buying an envelope, the
 * whole experience"). He picks an envelope off the kiosk's counter, pulls its strip off with his thumb, turns the stickers one
 * by one and sees what he has: new men, doubles, the one that is hard to find. The second page is the swap: his doubles for
 * a man he names. The envelope is bought, dealt and saved the moment he pays, so closing the screen half way loses nothing.
 * No words in code; the host does what a press means.
 */
import {manShown} from '@/lib/life/hood/i18n/archive'
import {useEffect, useId, useRef, useState, type CSSProperties} from 'react'
import type {Pack, PackKind, Pulled, Swap} from '@/lib/life/hood/packets'
import {PACK_SIZE} from '@/lib/life/hood/packets'
import type {AlbumPage} from '@/lib/life/hood/album'
import type {StickerWing} from '@/lib/life/hood/things'
import {LifeSticker} from './LifeSticker'
import {useHoldLane} from './card/bus'
import pc from './packet.module.css'

type W = (k: string, v?: Record<string, string>) => string
type Phase = 'counter' | 'tear' | 'turn' | 'sum'
const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms) } catch { /* no buzz here */ } }
/** the torn line, the same on both halves: across, how far down (per cent of the envelope) */
const TEAR = Array.from({length: 25}, (_, i) => [i * 100 / 24, 15.4 + (i % 2 ? 1.1 : -.7) + ((i * 7) % 5) * .22] as const)
const line = TEAR.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`)
const TOP = `polygon(0 0, 100% 0, ${[...line].reverse().join(', ')})`, BODY = `polygon(${line.join(', ')}, 100% 100%, 0 100%)`

/** the envelope itself: printed paper in the club's colour, the season's numerals across it, crimped at both ends */
export function Envelope({season, crest, old = false, cut}: {season: string; crest: string | null; old?: boolean; /** which half is drawn */ cut?: 'top' | 'body'}) {
  const id = useId().replace(/:/g, ''), [a = '', b = ''] = season.split('–')
  return <svg className={pc.env} viewBox="0 0 300 420" data-old={old || undefined} style={cut ? {clipPath: cut === 'top' ? TOP : BODY} : undefined} aria-hidden="true">
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" className={pc.shLo} /><stop offset=".12" className={pc.shHi} /><stop offset=".3" className={pc.shNo} /><stop offset=".72" className={pc.shNo} /><stop offset=".88" className={pc.shHi} /><stop offset="1" className={pc.shLo} /></linearGradient>
      <pattern id={`${id}c`} width="7" height="30" patternUnits="userSpaceOnUse"><rect width="3" height="30" className={pc.crimp} /></pattern>
      <clipPath id={`${id}b`}><rect x="6" y="30" width="288" height="360" /></clipPath>
    </defs>
    <path className={pc.paper} d={`M6 6 ${Array.from({length: 24}, (_, i) => `l6 ${i % 2 ? 5 : -5} l6 ${i % 2 ? -5 : 5}`).join(' ')} V414 ${Array.from({length: 24}, (_, i) => `l-6 ${i % 2 ? -5 : 5} l-6 ${i % 2 ? 5 : -5}`).join(' ')} Z`} />
    <g clipPath={`url(#${id}b)`}>
      <path className={pc.band} d="M-20 330 L320 190 V262 L-20 402 Z" /><path className={pc.band2} d="M-20 300 L320 160 V176 L-20 316 Z" />
      <text className={pc.num} x="150" y="236" textAnchor="middle">{a.slice(2) || '★'}</text>
    </g>
    {crest && <image href={crest} x="112" y="262" width="76" height="76" />}
    <text className={pc.years} x="150" y="368" textAnchor="middle" direction="ltr">{a}{b ? `/${b}` : ''}</text>
    <rect x="6" y="10" width="288" height="22" fill={`url(#${id}c)`} /><rect x="6" y="388" width="288" height="22" fill={`url(#${id}c)`} />
    <rect x="6" y="6" width="288" height="408" fill={`url(#${id}s)`} />
    <path className={pc.dash} d="M10 64 H290" />
  </svg>
}

export function PacketCounter({w, crest, wing, packs, left, money, pages, doubles, swaps, at, canPlay = false, reduced, cue, onOpen, onSwap, onPlay, onStick}: {
  w: W; crest: string | null; wing: StickerWing | null | undefined; packs: readonly Pack[]; /** envelopes he may still have this week */ left: number; money: number; pages: readonly AlbumPage[]
  doubles: number; /** null: nobody swaps here */ swaps: readonly Swap[] | null; at: 'packs' | 'swaps'; /** the week's game for a sticker is open at the wall */ canPlay?: boolean
  reduced: boolean; cue: (n: string) => void; onOpen: (kind: PackKind) => Pulled[] | null; onSwap: (id: string) => Pulled | null; onPlay?: () => void; onStick: () => void
}) {
  useHoldLane()
  const [tab, setTab] = useState(at), [phase, setPhase] = useState<Phase>('counter'), [got, setGot] = useState<Pulled[]>([]), [ix, setIx] = useState(0), [up, setUp] = useState(false), [pick, setPick] = useState<string | null>(null)
  const [env, setEnv] = useState<Pack | null>(null), [pull, setPull] = useState(0), [gone, setGone] = useState(false), drag = useRef<{x: number; wide: number; dir: number} | null>(null), later = useRef(0)
  useEffect(() => () => window.clearTimeout(later.current), [])
  const frameOf = (p: Pulled) => { const pg = pages.find(q => q === env?.page || q.year !== null && q.year === env?.page.year && q.slots.some(s => s.card.id === p.card.id)) ?? pages.find(q => q.now && q.slots.some(s => s.card.id === p.card.id)) ?? pages.find(q => q.slots.some(s => s.card.id === p.card.id)), s = pg?.slots.find(q => q.card.id === p.card.id); return pg && s ? w('hood.pack.frame', {no: String(s.no), season: pg.season || w('hood.album.all')}) : '' }

  const buy = (p: Pack) => { const r = onOpen(p.kind); if (!r) return; cue('coins'); buzz(10); setEnv(p); setGot(r); setIx(0); setUp(false); setPull(0); setGone(false); setPhase('tear') }
  const torn = () => { if (gone) return; drag.current = null; setPull(1); setGone(true); cue('envelope-tear'); buzz([14, 30, 22]); later.current = window.setTimeout(() => setPhase('turn'), reduced ? 0 : 760) }
  const turn = () => {
    const c = got[ix]; if (!c) return
    if (!up) { setUp(true); cue(c.scarce ? 'keep' : c.double ? 'page' : 'sticker'); buzz(c.scarce ? [12, 40, 12, 40, 30] : 10); return }
    if (ix + 1 < got.length) { setIx(ix + 1); setUp(false); cue('page') } else { setPhase('sum'); cue('objective') }
  }
  const swap = () => { const s = swaps?.find(q => q.card.id === pick); if (!s?.can) return; const r = onSwap(s.card.id); if (!r) return; setPick(null); setEnv(null); setGot([r]); setIx(0); setUp(false); setPhase('turn') }
  const back = () => { setPhase('counter'); setGot([]); setEnv(null) }

  if (phase === 'tear' && env) return (
    <div className={pc.stage} data-life="hood-pack-tear">
      <div className={pc.packet} data-gone={gone || undefined} style={{'--pull': pull} as CSSProperties}>
        <div className={pc.peek} aria-hidden="true">{got.map((_, i) => <span key={i} style={{'--i': i} as CSSProperties}><Back crest={crest} /></span>)}</div>
        <div className={pc.half}><Envelope season={env.page.season} crest={crest} old={env.kind === 'old'} cut="body" /></div>
        <div className={pc.half + ' ' + pc.top}><Envelope season={env.page.season} crest={crest} old={env.kind === 'old'} cut="top" /></div>
        <div className={pc.strip} data-life="hood-pack-strip"
          onPointerDown={e => { if (gone) return; const b = e.currentTarget.getBoundingClientRect(); drag.current = {x: e.clientX, wide: b.width, dir: 0}; e.currentTarget.setPointerCapture?.(e.pointerId) }}
          onPointerMove={e => { const d = drag.current; if (!d || gone) return; const dx = e.clientX - d.x; if (!d.dir && Math.abs(dx) > 6) d.dir = Math.sign(dx); const p = Math.max(0, Math.min(1, dx * d.dir / (d.wide * .72))); if (Math.floor(p * 9) > Math.floor(pull * 9)) buzz(5); setPull(p); if (p >= 1) torn() }}
          onPointerUp={() => { if (drag.current) { drag.current = null; if (!gone) setPull(0) } }} onPointerCancel={() => { drag.current = null; setPull(0) }}><i aria-hidden="true" /></div>
      </div>
      <p className={pc.hint}>{w('hood.pack.tear')}</p>
      <button type="button" className={pc.go + ' min-h-tap'} disabled={gone} onClick={torn} data-life="hood-pack-open">{w('hood.pack.tear.go')}</button>
    </div>
  )
  if (phase === 'turn' && got[ix]) { const c = got[ix]!; return (
    <div className={pc.stage} data-life="hood-pack-turn">
      {got.length > 1 && <p className={pc.of}>{w('hood.pack.of', {n: String(ix + 1), all: String(got.length)})}</p>}
      <button type="button" className={pc.card} key={ix} data-up={up || undefined} data-scarce={up && c.scarce || undefined} data-double={up && c.double || undefined} onClick={turn} aria-label={up ? manShown(c.card.name) : w('hood.pack.turn')}>
        {got.slice(ix + 1).map((_, k) => <span key={k} className={pc.behind} style={{'--i': k + 1} as CSSProperties} aria-hidden="true"><Back crest={crest} /></span>)}
        <span className={pc.flip}><span className={pc.side}><Back crest={crest} /></span><span className={pc.side + ' ' + pc.front}><LifeSticker card={c.card} wing={wing} big />{c.scarce && <i className={pc.foil} aria-hidden="true" />}</span></span>
      </button>
      <div className={pc.said} aria-live="polite" data-on={up || undefined}>
        {up && <><b className={pc.tag} data-k={c.double ? 'double' : 'new'}>{w(c.double ? 'hood.pack.double' : 'hood.pack.new')}</b>{c.scarce && <b className={pc.tag} data-k="scarce">{w('hood.pack.scarce')}</b>}<h2>{manShown(c.card.name)}</h2><p>{frameOf(c)}</p></>}
      </div>
      <button type="button" className={pc.go + ' min-h-tap'} onClick={turn} data-life="hood-pack-next">{w(!up ? 'hood.pack.turn' : 'hood.next')}</button>
    </div>
  ) }
  if (phase === 'sum') { const fresh = got.filter(g => !g.double).length; return (
    <div className={pc.stage} data-life="hood-pack-sum">
      <h2 className={pc.sum}>{got.length === 1 ? manShown(got[0]!.card.name) : w(`hood.pack.sum.${fresh}`)}</h2>
      <ul className={pc.row}>{got.map((g, i) => <li key={g.card.id} data-double={g.double || undefined} style={{'--i': i} as CSSProperties}><span><LifeSticker card={g.card} wing={wing} />{g.scarce && <i className={pc.foil} aria-hidden="true" />}</span><b className={pc.tag} data-k={g.double ? 'double' : 'new'}>{w(g.double ? 'hood.pack.double' : 'hood.pack.new')}</b></li>)}</ul>
      <p className={pc.hint}>{w('hood.pack.sum.doubles', {n: String(doubles)})}</p>
      <div className={pc.acts}>
        {fresh > 0 && <button type="button" className={pc.go + ' min-h-tap'} onClick={onStick} data-life="hood-pack-stick">{w('hood.pack.stick')}</button>}
        <button type="button" className={(fresh > 0 ? pc.quiet : pc.go) + ' min-h-tap'} onClick={back} data-life="hood-pack-back">{w(tab === 'packs' && packs.some(p => p.can) ? 'hood.pack.again' : 'hood.pack.back')}</button>
      </div>
    </div>
  ) }
  return (
    <div className={pc.counter} data-life="hood-pack-counter">
      {swaps && packs.length > 0 && at === 'packs' && <div className={pc.tabs} role="tablist">{(['packs', 'swaps'] as const).map(t => <button key={t} type="button" role="tab" aria-selected={tab === t} className="min-h-tap" onClick={() => { cue('click'); setTab(t) }} data-life={`hood-pack-tab-${t}`}>{w(`hood.pack.tab.${t}`)}{t === 'swaps' && doubles > 0 && <i>{doubles}</i>}</button>)}</div>}
      {tab === 'packs' ? <>
        <ul className={pc.shelf} data-n={packs.length}>{packs.map(p => (
          <li key={p.kind}>
            <span className={pc.show} data-out={left === 0 || undefined}><Envelope season={p.page.season} crest={crest} old={p.kind === 'old'} /></span>
            <h2>{p.kind === 'season' ? w('hood.pack.season') : w('hood.pack.old', {season: p.page.season})}</h2>
            <p>{w('hood.pack.inside', {n: String(PACK_SIZE)})}</p>
            <span className={pc.bar} style={{'--p': p.page.got / p.page.all} as CSSProperties} aria-hidden="true"><u /></span>
            <p>{w('hood.pack.page', {n: String(p.page.got), all: String(p.page.all)})}</p>
            <button type="button" className={pc.go + ' min-h-tap'} disabled={!p.can} onClick={() => buy(p)} data-life={`hood-pack-buy-${p.kind}`}>{left > 0 && money < p.price ? w('hood.pack.short', {n: String(p.price - money)}) : w('hood.pack.buy', {price: String(p.price)})}</button>
          </li>))}</ul>
        <p className={pc.hint}>{left === 0 ? w('hood.pack.none') : left === 1 ? w('hood.pack.left.one') : w('hood.pack.left', {n: String(left)})}</p>
      </> : <>
        <p className={pc.lead}>{w(!swaps?.length ? 'hood.pack.swap.none' : doubles === 0 ? 'hood.pack.swap.zero' : 'hood.pack.swap.line')} <b>{w('hood.pack.swap.have', {n: String(doubles)})}</b></p>
        <ul className={pc.wants}>{(swaps ?? []).map(s => <li key={s.card.id}><button type="button" aria-pressed={pick === s.card.id} data-can={s.can || undefined} onClick={() => { cue('click'); setPick(pick === s.card.id ? null : s.card.id) }} aria-label={manShown(s.card.name)} data-life="hood-pack-want">
          <LifeSticker card={s.card} wing={wing} />{s.scarce && <i className={pc.foil} aria-hidden="true" />}<b>{w('hood.pack.swap.price', {n: String(s.price)})}</b></button></li>)}</ul>
        <div className={pc.acts} data-stick="true">
          {(swaps?.length ?? 0) > 0 && <button type="button" className={pc.go + ' min-h-tap'} disabled={!swaps?.find(s => s.card.id === pick)?.can} onClick={swap} data-life="hood-pack-swap">{(() => { const s = swaps?.find(q => q.card.id === pick); return s ? w('hood.pack.swap.do', {n: String(s.price)}) : w('hood.pack.trade') })()}</button>}
          {canPlay && onPlay && <button type="button" className={pc.quiet + ' min-h-tap'} onClick={onPlay} data-life="hood-pack-play">{w('hood.pack.swap.play')}</button>}
        </div>
      </>}
    </div>
  )
}

/** a sticker lying face down */
const Back = ({crest}: {crest: string | null}) => <span className={pc.back}>{crest && <img src={crest} alt="" decoding="async" />}</span>
