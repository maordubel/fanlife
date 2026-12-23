'use client'
/**
 * LIFE · THE ENTRY SCREEN (owner, 19.12.2026). `/life` opens here: a slide of the crests of the clubs whose 3D city is
 * built, the language on the screen, the player's name, Settings, and Continue for a life already saved. Starting hands
 * the choice to the club's game (lib/life/entry.ts) under a loading card that puts him in the story while it opens.
 * Words: lib/life/hood/words.ts (`hood.entry.*`, `hood.lore.*`), translated in i18n/<lang>.json. Logical properties only.
 */
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {useRouter} from 'next/navigation'
import {keepFresh} from '@/lib/life/hood/fresh'
import {LANGS, clubLang, langDir, type Lang} from '@/lib/life/hood/lang'
import {chose, highHolds, renew, sessionOf, tabName} from '@/lib/life/hood/spare'
import {ENTRY_MUSIC as MUSIC_STEPS, LAST_KEY, cleanEntryName as cleanName, peekSave, putEntry, readEntrySettings, writeEntrySettings, type EntryClub, type EntrySettings as HoodSettings, type SavePeek as Saved} from '@/lib/life/entry'
import {gamePath} from '@/lib/life/lock/pilots'
import {entryWord} from '@/lib/life/entry-words'
import {primeSound} from '@/components/clubs/life/soundPrime'
import {LORE_N, useLore} from './lore'
import css from './entry.module.css'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type W = (k: string, v?: Record<string, string>) => string
const DEFAULT_SETTINGS: HoodSettings = {sound: true, music: MUSIC_STEPS.full, quality: null, reduced: false, captions: true}
function browserStore(): Store | null { try { const s = window.localStorage; s.getItem('x'); return s } catch { return null } }

/** every button carries the shared tap height (min-h-tap) on top of its own class */
const cx = (c: string | undefined) => (c ? c + ' min-h-tap' : 'min-h-tap')

export function LifeEntry({clubs, build = null}: {clubs: EntryClub[]; build?: string | null}) {
  useEffect(() => keepFresh(build, () => window.location.reload()), [build])
  const store = useRef<Store | null>(null)
  const [ix, setIx] = useState(0)
  const [settings, setSettings] = useState<HoodSettings>(DEFAULT_SETTINGS)
  const [saves, setSaves] = useState<Record<string, Saved>>({})
  const [name, setName] = useState(''), [named, setNamed] = useState(false)
  const router = useRouter()
  const [sheet, setSheet] = useState<'settings' | 'over' | null>(null)
  const [going, setGoing] = useState<EntryClub | null>(null)
  const rail = useRef<HTMLDivElement | null>(null)
  const club = clubs[ix] ?? null
  const lang: Lang = settings.lang ?? (club ? clubLang(club.id) : 'en')
  const saved = club ? saves[club.id] ?? null : null

  useEffect(() => { setGoing(null) }, [clubs])
  // storage: the settings LIFE already uses, every club's saved life, the club chosen last time
  useEffect(() => {
    const s = browserStore(); store.current = s
    // High is shown only while it will really be used (spare.ts → openOn): a phone's old choice is shown as what opens
    const kept = readEntrySettings(s), e = renew(s, kept); if (e !== kept) writeEntrySettings(s, e); setSettings(highHolds(s, e, window.matchMedia('(pointer: coarse)').matches, tabName(sessionOf())) ? e : {...e, quality: 'lite'})
    const all: Record<string, Saved> = {}
    for (const c of clubs) { const v = peekSave(s, c.id); if (v) all[c.id] = v }
    setSaves(all)
    let last = 0; try { const id = s?.getItem(LAST_KEY); const i = clubs.findIndex(c => c.id === id); if (i >= 0) last = i } catch { /* nothing */ }
    setIx(last); window.requestAnimationFrame(() => scrollTo(last, 'auto'))
  }, [clubs]) // eslint-disable-line react-hooks/exhaustive-deps
  // the name: the saved life's, until he types his own
  useEffect(() => { if (!named) setName(saved?.name ?? '') }, [saved, named])
  // the heavy part comes after the screen is up (owner, 19.12.2026): once it is idle, the chosen club's game is fetched behind it
  useEffect(() => {
    if (!club) return
    const go = () => { try { router.prefetch(gamePath(club.id)) } catch { /* it loads on the tap */ } }
    const ric = (window as {requestIdleCallback?: (f: () => void, o?: {timeout: number}) => number}).requestIdleCallback
    const id = ric ? ric(go, {timeout: 2500}) : window.setTimeout(go, 1200)
    return () => { if (ric) (window as {cancelIdleCallback?: (n: number) => void}).cancelIdleCallback?.(id); else window.clearTimeout(id) }
  }, [club, router])

  const w: W = useMemo(() => (k, v) => entryWord(lang, k, v), [lang])
  const change = useCallback((next: HoodSettings) => { const s = chose(store.current, settings, next); setSettings(s); writeEntrySettings(store.current, s) }, [settings])

  function scrollTo(i: number, behavior: ScrollBehavior = 'smooth') {
    const el = rail.current?.children[i] as HTMLElement | undefined
    el?.scrollIntoView({behavior, inline: 'center', block: 'nearest'})
  }
  const pick = (i: number) => { const n = (i + clubs.length) % clubs.length; setIx(n); scrollTo(n); try { store.current?.setItem(LAST_KEY, clubs[n]!.id) } catch { /* nothing */ } }
  // the slide follows the swipe: the card nearest the middle is the club
  const onScroll = () => {
    const r = rail.current; if (!r) return
    const mid = r.getBoundingClientRect().left + r.clientWidth / 2
    let best = ix, d = Infinity
    Array.from(r.children).forEach((c, i) => { const b = (c as HTMLElement).getBoundingClientRect(), dd = Math.abs(b.left + b.width / 2 - mid); if (dd < d) { d = dd; best = i } })
    if (best !== ix) { setIx(best); try { store.current?.setItem(LAST_KEY, clubs[best]!.id) } catch { /* nothing */ } }
  }

  const start = (go: 'new' | 'continue') => {
    if (!club || going) return
    putEntry({club: club.id, go, name: go === 'new' ? cleanName(name) || undefined : undefined})
    if (settings.sound) primeSound() // inside the tap: the opening has its music with no further touch
    setSheet(null); setGoing(club)
    window.setTimeout(() => router.push(gamePath(club.id)), 180)
  }
  const onNew = () => { if (saved) setSheet('over'); else start('new') }

  if (!club) return <main className={css.root}><p className={css.none}>{w('hood.entry.none')}</p></main>

  return (
    <main className={css.root} dir={langDir(lang)} lang={lang} style={{'--club': club.primary, '--club-on': club.on} as React.CSSProperties} data-life="entry">
      <picture className={css.art}>
        <source media="(min-width: 900px)" srcSet="/life-soon/terrace-1080.webp" />
        <img src="/life-soon/terrace-540.webp" alt="" width={540} height={960} decoding="async" fetchPriority="high" />
      </picture>
      <div className={css.veil} aria-hidden="true" />

      <header className={css.top}>
        <img className={css.logo} src="/brand/life/life-logo-light-600.webp" alt="LIFE" width={600} height={240} decoding="async" />
        <button type="button" className={cx(css.gear)} onClick={() => setSheet('settings')} aria-label={w('hood.entry.settings')} data-life="entry-settings">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.3 2.5h4l.4-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)" /></svg>
        </button>
      </header>

      <section className={css.stage} aria-labelledby="entry-pick">
        <p className={css.kicker}>{w('hood.entry.kicker')}</p>
        <h1 id="entry-pick" className={css.pick}>{w('hood.entry.pick')}</h1>
        <div className={css.slider} dir="ltr">
          {clubs.length > 1 && <button type="button" className={cx(css.arrow)} data-side="prev" onClick={() => pick(ix - 1)} aria-label={w('hood.entry.prev')}><Chevron left /></button>}
          <div ref={rail} className={css.rail} onScroll={onScroll} role="radiogroup" aria-label={w('hood.entry.pick')}
            onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(ix + (e.key === 'ArrowRight' ? 1 : -1)) } }}>
            {clubs.map((c, i) => (
              <button key={c.id} type="button" role="radio" aria-checked={i === ix} tabIndex={i === ix ? 0 : -1} className={cx(css.card)} data-on={i === ix} style={{'--c': c.primary} as React.CSSProperties} onClick={() => pick(i)} data-life={`entry-club-${c.id}`}>
                <span className={css.crest}>{c.crest ? <img src={c.crest} alt="" width={160} height={160} decoding="async" /> : <b>{c.name.slice(0, 2)}</b>}</span>
                <span className={css.cname}>{c.name}</span>
              </button>
            ))}
          </div>
          {clubs.length > 1 && <button type="button" className={cx(css.arrow)} data-side="next" onClick={() => pick(ix + 1)} aria-label={w('hood.entry.next')}><Chevron /></button>}
        </div>
        <p className={css.place}><small>{w('hood.entry.city')}</small><span dir="auto">{club.place}</span></p>
        {clubs.length > 1 && <div className={css.dots} aria-hidden="true">{clubs.map((c, i) => <i key={c.id} data-on={i === ix} />)}</div>}
      </section>

      <section className={css.panel}>
        <div className={css.field}>
          <span className={css.label} id="entry-lang">{w('hood.entry.lang')}</span>
          <div className={css.seg} role="radiogroup" aria-labelledby="entry-lang">
            {LANGS.map(l => <button key={l} type="button" role="radio" aria-checked={l === lang} className={cx(css.segBtn)} onClick={() => change({...settings, lang: l})} lang={l} data-life={`entry-lang-${l}`}>{w(`hood.entry.l.${l}`)}</button>)}
          </div>
          <span className={css.note}>{w('hood.entry.lang.note')}</span>
        </div>
        <label className={css.field}>
          <span className={css.label}>{w('hood.entry.name')}</span>
          <input className={css.input} value={name} maxLength={24} autoComplete="nickname" enterKeyHint="go" placeholder={w('hood.entry.name.ph')} dir="auto"
            onChange={e => { setNamed(true); setName(e.target.value) }} onKeyDown={e => { if (e.key === 'Enter') saved ? start('continue') : onNew() }} data-life="entry-name" />
        </label>
        <div className={css.actions}>
          {saved && <button type="button" className={cx(css.primary)} onClick={() => start('continue')} data-life="entry-continue">
            <span>{w('hood.entry.continue')}</span>{saved.name && <small>{saved.age !== null ? w('hood.entry.saved', {name: saved.name, age: String(saved.age)}) : saved.name}</small>}
          </button>}
          <button type="button" className={cx(saved ? css.ghost : css.primary)} onClick={onNew} data-life="entry-new"><span>{w(saved ? 'hood.entry.new.over' : 'hood.entry.new')}</span></button>
        </div>
        <p className={css.truth}>{w('hood.entry.true')}</p>
      </section>

      {sheet === 'settings' && <Settings w={w} s={settings} onChange={change} onClose={() => setSheet(null)} />}
      {sheet === 'over' && (
        <div className={css.scrim} onClick={() => setSheet(null)}>
          <section className={css.sheet + ' z-[70]'} role="alertdialog" aria-modal="true" aria-labelledby="entry-over" onClick={e => e.stopPropagation()}>
            <p id="entry-over" className={css.sheetTitle}>{w('hood.entry.over.warn', {club: club.name})}</p>
            <div className={css.actions}>
              <button type="button" className={cx(css.primary)} onClick={() => start('new')} data-life="entry-over-yes"><span>{w('hood.entry.over.yes')}</span></button>
              <button type="button" className={cx(css.ghost)} onClick={() => setSheet(null)} autoFocus><span>{w('hood.entry.over.no')}</span></button>
            </div>
          </section>
        </div>
      )}
      {going && <Going w={w} club={going} />}
    </main>
  )
}

/** a drawn chevron: a text arrow (‹ ›) is mirrored by the browser in a Hebrew line; this one points where it is drawn */
function Chevron({left = false}: {left?: boolean}) {
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d={left ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function Settings({w, s, onChange, onClose}: {w: W; s: HoodSettings; onChange: (s: HoodSettings) => void; onClose: () => void}) {
  const ref = useRef<HTMLButtonElement | null>(null)
  useEffect(() => { ref.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const row = (label: string, opts: {k: string; on: boolean; set: () => void}[]) => (
    <div className={css.setRow}><span className={css.label}>{w(label)}</span>
      <div className={css.seg} role="radiogroup" aria-label={w(label)}>{opts.map(o => <button key={o.k} type="button" role="radio" aria-checked={o.on} className={cx(css.segBtn)} onClick={o.set}>{w(o.k)}</button>)}</div></div>)
  const music = s.music <= 0 ? 'off' : s.music < MUSIC_STEPS.full - 0.01 ? 'low' : 'full'
  return (
    <div className={css.scrim} onClick={onClose}>
      <section className={css.sheet + ' z-[70]'} role="dialog" aria-modal="true" aria-labelledby="entry-set" onClick={e => e.stopPropagation()} data-life="entry-settings-sheet">
        <h2 id="entry-set" className={css.sheetTitle}>{w('hood.entry.settings')}</h2>
        {row('hood.entry.sound', [{k: 'hood.entry.on', on: s.sound, set: () => onChange({...s, sound: true})}, {k: 'hood.entry.off', on: !s.sound, set: () => onChange({...s, sound: false})}])}
        {row('hood.entry.music', [{k: 'hood.entry.off', on: music === 'off', set: () => onChange({...s, music: MUSIC_STEPS.off})}, {k: 'hood.entry.low', on: music === 'low', set: () => onChange({...s, music: MUSIC_STEPS.low})}, {k: 'hood.entry.on', on: music === 'full', set: () => onChange({...s, music: MUSIC_STEPS.full})}])}
        {row('hood.entry.quality', [{k: 'hood.entry.auto', on: s.quality === null, set: () => onChange({...s, quality: null})}, {k: 'hood.entry.lite', on: s.quality === 'lite', set: () => onChange({...s, quality: 'lite'})}, {k: 'hood.entry.high', on: s.quality === 'high', set: () => onChange({...s, quality: 'high'})}])}
        {row('hood.entry.motion', [{k: 'hood.entry.on', on: s.reduced, set: () => onChange({...s, reduced: true})}, {k: 'hood.entry.off', on: !s.reduced, set: () => onChange({...s, reduced: false})}])}
        {row('hood.entry.captions', [{k: 'hood.entry.on', on: s.captions !== false, set: () => onChange({...s, captions: true})}, {k: 'hood.entry.off', on: s.captions === false, set: () => onChange({...s, captions: false})}])}
        <button ref={ref} type="button" className={cx(css.primary)} onClick={onClose}><span>{w('hood.entry.close')}</span></button>
      </section>
    </div>
  )
}

/** the loading card: the crest, the club, and the story's lines turning while the street opens */
function Going({w, club}: {w: W; club: EntryClub}) {
  const lore = useLore(false, 2600)
  return (
    <div className={css.going} role="status" aria-live="polite" data-life="entry-going">
      {club.crest && <img className={css.goCrest} src={club.crest} alt="" width={120} height={120} />}
      <p className={css.goTitle}>{w('hood.entry.going', {club: club.name})}</p>
      <div className={css.goBar}><i /></div>
      <p key={lore} className={css.goLore}>{w(`hood.lore.${Math.min(LORE_N, lore)}`)}</p>
    </div>
  )
}
