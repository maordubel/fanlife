'use client'
/**
 * LIFE · THE ENTRY SCREEN (owner, 19.12.2026; remade 27.12.2026: "improve the main screen, before the game opens"). `/life`
 * opens on the game's own picture, the way to the light (Way.tsx): choosing a crest turns the street's floodlights and
 * cloth to that club. One question at a time: whose street, then what his father calls him, on the ticket he will wake up
 * holding. A saved life says who he is and how old, and the picture has grown with him. The same picture then goes dark
 * and is the game's loading: nothing changes hands. Starting gives the choice to the club's game (lib/life/entry.ts).
 * Words: lib/life/hood/words.ts (`hood.entry.*`, `hood.lore.*`), translated in i18n/<lang>.json. Logical properties only.
 */
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {useRouter} from 'next/navigation'
import {keepFresh} from '@/lib/life/hood/fresh'
import {LANGS, clubLang, langDir, type Lang} from '@/lib/life/hood/lang'
import {chose, highHolds, renew, sessionOf, tabName} from '@/lib/life/hood/spare'
import {ENTRY_MUSIC as MUSIC_STEPS, LAST_KEY, NAME_MAX_ENTRY, cleanEntryName as cleanName, peekSave, putEntry, readEntrySettings, writeEntrySettings, type EntryClub, type EntrySettings as HoodSettings, type SavePeek as Saved} from '@/lib/life/entry'
import {gamePath} from '@/lib/life/lock/pilots'
import {entryWord} from '@/lib/life/entry-words'
import {primeSound} from '@/components/clubs/life/soundPrime'
import {LINK_PARAM, meet, pointsOf, type Friend} from '@/lib/life/hood/prideTable'
import {LORE_N, useLore} from './lore'
import {walkEra} from '@/lib/life/hood/walk'
import {Way} from './Way'
import way from '@/components/clubs/life/hood/Walk.module.css'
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
  const [friend, setFriend] = useState<Friend | null>(null)
  const [asking, setAsking] = useState(false), [struck, setStruck] = useState(true)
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
    // a friend's link: his life stands in this phone's table from now on, and the address is clean again
    const q = new URLSearchParams(window.location.search), code = q.get(LINK_PARAM)
    if (code) { setFriend(meet(s, code)); q.delete(LINK_PARAM); window.history.replaceState(window.history.state, '', window.location.pathname + (q.size ? `?${q}` : '')) }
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
    // only the rail moves: scrollIntoView also pushed the picture itself off its place
    const r = rail.current, el = r?.children[i] as HTMLElement | undefined
    if (r && el) r.scrollTo({left: el.offsetLeft - (r.clientWidth - el.offsetWidth) / 2, behavior})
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

  // another club: its street goes dark for a breath and its floodlights strike in its own colour
  const lastClub = useRef<string | null>(null)
  useEffect(() => {
    if (!club || lastClub.current === club.id) return
    const first = lastClub.current === null; lastClub.current = club.id
    if (first || settings.reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setStruck(false); const t = window.setTimeout(() => setStruck(true), 180); return () => window.clearTimeout(t)
  }, [club, settings.reduced])
  // Escape steps back from the name to the clubs
  useEffect(() => { if (!asking) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setAsking(false) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [asking])

  const start = (go: 'new' | 'continue') => {
    if (!club || going) return
    putEntry({club: club.id, go, name: go === 'new' ? cleanName(name) || undefined : undefined})
    if (settings.sound) primeSound() // inside the tap: the opening has its music with no further touch
    setSheet(null); setAsking(false); setGoing(club)
    window.setTimeout(() => router.push(gamePath(club.id)), 180)
  }
  const onNew = () => { if (saved) setSheet('over'); else setAsking(true) }

  if (!club) return <main className={css.root}><p className={css.none}>{w('hood.entry.none')}</p></main>

  const step = going ? 'boot' : asking ? 'name' : 'title', many = clubs.length > 1
  return (
    <main className={css.root} dir={langDir(lang)} data-dir={langDir(lang)} lang={lang} style={{'--club': club.primary, '--club-on': club.on} as React.CSSProperties} data-life="entry">
      <div className={way.walk} dir={langDir(lang)} data-step={step} data-still={settings.reduced}>
        <Way era={walkEra(saved?.age)} lit={going || !struck ? 0 : 4} />
        <span className={way.mark}><img src="/brand/life/life-logo-light-600.webp" alt="LIFE" width={600} height={393} decoding="async" fetchPriority="high" /></span>

        {!going && <header className={css.top}>
          <button type="button" className={cx(css.gear)} onClick={() => setSheet('settings')} aria-label={w('hood.entry.settings')} data-life="entry-settings">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        </header>}

        {step === 'title' && <section className={css.low} aria-labelledby="entry-pick">
          <h1 id="entry-pick" className={css.pick}>{w(saved ? 'hood.entry.back' : 'hood.entry.pick')}</h1>
          <div className={css.slider} dir="ltr">
            {clubs.length > 3 && <button type="button" className={cx(css.arrow)} onClick={() => pick(ix - 1)} aria-label={w('hood.entry.prev')}><Chevron left /></button>}
            <div ref={rail} className={css.rail} onScroll={onScroll} role="radiogroup" aria-label={w('hood.entry.pick')}
              onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(ix + (e.key === 'ArrowRight' ? 1 : -1)) } }}>
              {clubs.map((c, i) => { const s = saves[c.id]; return (
                <button key={c.id} type="button" role="radio" aria-checked={i === ix} aria-label={s?.age ? `${c.name} · ${w('hood.entry.saved', {name: s.name, age: String(s.age)})}` : c.name} tabIndex={i === ix ? 0 : -1} className={cx(css.card)} data-on={i === ix} style={{'--c': c.primary, '--c-on': c.on} as React.CSSProperties} onClick={() => pick(i)} data-life={`entry-club-${c.id}`}>
                  <span className={css.crest}>{c.crest ? <img src={c.crest} alt="" width={160} height={160} decoding="async" /> : <b>{c.name.slice(0, 2)}</b>}</span>
                  {s?.age ? <i className={css.age} aria-hidden="true">{s.age}</i> : null}
                </button>) })}
            </div>
            {clubs.length > 3 && <button type="button" className={cx(css.arrow)} onClick={() => pick(ix + 1)} aria-label={w('hood.entry.next')}><Chevron /></button>}
          </div>
          <p className={css.who} aria-live="polite" data-many={many}><b>{club.name}</b><span>{w(`hood.entry.at.${club.id}`)}</span></p>
          {friend && <p className={css.friend} role="status" data-life="entry-friend"><b>{w('hood.entry.friend', {name: friend.life.name})}</b><bdi>{pointsOf(friend.life)}</bdi></p>}
          <button type="button" className={cx(way.go)} data-primary="true" onClick={() => { if (saved) start('continue'); else onNew() }} data-life={saved ? 'entry-continue' : 'entry-new'}>
            <b>{w(saved ? 'hood.entry.continue' : 'hood.entry.new')}</b>
            {saved && <small>{[saved.age !== null ? w('hood.entry.saved', {name: saved.name, age: String(saved.age)}) : saved.name, saved.age !== null && club.born ? String(club.born + saved.age) : ''].filter(Boolean).join(' · ')}</small>}
            <Chevron arrow />
          </button>
          <div className={css.foot}>
            <div className={css.langs} role="radiogroup" aria-label={w('hood.entry.lang')}>
              {LANGS.map(l => <button key={l} type="button" role="radio" aria-checked={l === lang} className={cx(css.lang)} onClick={() => change({...settings, lang: l})} lang={l} aria-label={w(`hood.entry.l.${l}`)} data-life={`entry-lang-${l}`}><span>{w(`hood.entry.s.${l}`)}</span></button>)}
            </div>
            {saved && <button type="button" className={cx(way.link)} onClick={onNew} data-life="entry-new">{w('hood.entry.new.over')}</button>}
          </div>
        </section>}

        {step === 'name' && <form className={way.name} onSubmit={e => { e.preventDefault(); start('new') }} aria-label={w('hood.entry.name')} data-life="entry-ask">
          <h1>{w('hood.entry.name.ph')}</h1>
          <div className={way.ticket}>
            {club.crest && <img src={club.crest} alt="" decoding="async" />}
            <NameBox label={w('hood.entry.name')} value={name} onChange={v => { setNamed(true); setName(v) }} />
            <button type="submit" className="min-h-tap" data-life="entry-go">{w('hood.entry.go')}<Chevron arrow /></button>
          </div>
          <button type="button" className={cx(way.link)} onClick={() => setAsking(false)}>{w('hood.entry.other')}</button>
          <p className={css.truth}>{w('hood.entry.true')}</p>
        </form>}

        {going && <Going w={w} club={going} />}
      </div>

      {sheet === 'settings' && <Settings w={w} lang={lang} s={settings} onChange={change} onClose={() => setSheet(null)} />}
      {sheet === 'over' && (
        <div className={css.scrim} onClick={() => setSheet(null)}>
          <section className={css.sheet + ' z-[70]'} role="alertdialog" aria-modal="true" aria-labelledby="entry-over" onClick={e => e.stopPropagation()}>
            <p id="entry-over" className={css.sheetTitle}>{w('hood.entry.over.warn', {club: club.name})}</p>
            <div className={css.actions}>
              <button type="button" className={cx(css.primary)} onClick={() => { setSheet(null); setAsking(true) }} data-life="entry-over-yes"><span>{w('hood.entry.over.yes')}</span></button>
              <button type="button" className={cx(css.ghost)} onClick={() => setSheet(null)} autoFocus><span>{w('hood.entry.over.no')}</span></button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

/** a drawn chevron: a text arrow (‹ ›) is mirrored by the browser in a Hebrew line; this one points where it is drawn, and `arrow` the way he reads */
function Chevron({left = false, arrow = false}: {left?: boolean; arrow?: boolean}) {
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" data-arrow={arrow || undefined}><path d={left ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

/** the line on the ticket: the keyboard is up as soon as the question is asked */
function NameBox({label, value, onChange}: {label: string; value: string; onChange: (v: string) => void}) {
  const ref = useRef<HTMLInputElement | null>(null)
  useEffect(() => { ref.current?.focus({preventScroll: true}) }, [])
  return <input ref={ref} value={value} maxLength={NAME_MAX_ENTRY} autoComplete="nickname" autoCapitalize="words" enterKeyHint="go" spellCheck={false} dir="auto" placeholder={label} aria-label={label} onChange={e => onChange(e.target.value.slice(0, NAME_MAX_ENTRY))} data-life="entry-name" />
}

function Settings({w, lang, s, onChange, onClose}: {w: W; lang: Lang; s: HoodSettings; onChange: (s: HoodSettings) => void; onClose: () => void}) {
  const ref = useRef<HTMLButtonElement | null>(null)
  useEffect(() => { ref.current?.focus({preventScroll: true}); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const row = (label: string, opts: {k: string; on: boolean; set: () => void}[]) => (
    <div className={css.setRow}><span className={css.label}>{w(label)}</span>
      <div className={css.seg} role="radiogroup" aria-label={w(label)}>{opts.map(o => <button key={o.k} type="button" role="radio" aria-checked={o.on} className={cx(css.segBtn)} onClick={o.set}>{w(o.k)}</button>)}</div></div>)
  const music = s.music <= 0 ? 'off' : s.music < MUSIC_STEPS.full - 0.01 ? 'low' : 'full'
  return (
    <div className={css.scrim} onClick={onClose}>
      <section className={css.sheet + ' z-[70]'} role="dialog" aria-modal="true" aria-labelledby="entry-set" onClick={e => e.stopPropagation()} data-life="entry-settings-sheet">
        <header className={css.sheetHead}>
          <h2 id="entry-set" className={css.sheetTitle}>{w('hood.entry.settings')}</h2>
          <button ref={ref} type="button" className={cx(css.gear)} onClick={onClose} aria-label={w('hood.entry.close')} data-life="entry-settings-close">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
          </button>
        </header>
        {row('hood.entry.lang', LANGS.map(l => ({k: `hood.entry.l.${l}`, on: l === lang, set: () => onChange({...s, lang: l})})))}
        <p className={css.note}>{w('hood.entry.lang.note')}</p>
        {row('hood.entry.sound', [{k: 'hood.entry.on', on: s.sound, set: () => onChange({...s, sound: true})}, {k: 'hood.entry.off', on: !s.sound, set: () => onChange({...s, sound: false})}])}
        {row('hood.entry.music', [{k: 'hood.entry.off', on: music === 'off', set: () => onChange({...s, music: MUSIC_STEPS.off})}, {k: 'hood.entry.low', on: music === 'low', set: () => onChange({...s, music: MUSIC_STEPS.low})}, {k: 'hood.entry.on', on: music === 'full', set: () => onChange({...s, music: MUSIC_STEPS.full})}])}
        {row('hood.entry.quality', [{k: 'hood.entry.auto', on: s.quality === null, set: () => onChange({...s, quality: null})}, {k: 'hood.entry.lite', on: s.quality === 'lite', set: () => onChange({...s, quality: 'lite'})}, {k: 'hood.entry.high', on: s.quality === 'high', set: () => onChange({...s, quality: 'high'})}])}
        {row('hood.entry.motion', [{k: 'hood.entry.on', on: s.reduced, set: () => onChange({...s, reduced: true})}, {k: 'hood.entry.off', on: !s.reduced, set: () => onChange({...s, reduced: false})}])}
        {row('hood.entry.captions', [{k: 'hood.entry.on', on: s.captions !== false, set: () => onChange({...s, captions: true})}, {k: 'hood.entry.off', on: s.captions === false, set: () => onChange({...s, captions: false})}])}
        <button type="button" className={cx(css.primary)} onClick={onClose}><span>{w('hood.entry.close')}</span></button>
      </section>
    </div>
  )
}

/** the lights are out and the story's lines turn under them, where the game's own loading has them (Walk.tsx → Boot) */
function Going({w, club}: {w: W; club: EntryClub}) {
  const lore = useLore(false, 2600)
  return (
    <div className={way.boot} role="status" aria-label={w('hood.entry.going', {club: club.name})} data-life="entry-going">
      <p key={lore} aria-live="off">{w(`hood.lore.${Math.min(LORE_N, lore)}`)}</p>
      <div className={way.bar + ' ' + css.wait}><i /></div>
    </div>
  )
}
