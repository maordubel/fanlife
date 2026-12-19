'use client'
/** LIFE · the game — the screens that are not the street: boot, title, name entry, cinematic, pause, settings, help, job card. */
import {LANGS, screenLang} from '@/lib/life/hood/lang'
import Link from 'next/link'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {MUSIC_STEPS, type HoodSettings} from '@/lib/life/hood/save'
import {Icon} from './Icons'
import {Spin} from './Spin'
import {CardBtn, LgCard} from './card/Card'
import {useHoldLane} from './card/bus'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
const LOGO = '/brand/life/life-logo-light'

export function Wordmark({className}: {className?: string}) {
  // the owner's LIFE wordmark, cream outline for dark screens
  return <span className={className}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`${LOGO}-600.webp`} srcSet={`${LOGO}-300.webp 300w, ${LOGO}-600.webp 600w, ${LOGO}-1200.webp 1200w`} sizes="(min-width: 900px) 340px, 62vw" alt="LIFE" decoding="async" /></span>
}

/** the line under the loading bar (owner, 19.12.2026: "lines that put the player in the story while it loads"): one of LORE_N, turning */
export const LORE_N = 12
export function useLore(stop = false, ms = 3600): number {
  const [n, setN] = useState(1)
  useEffect(() => { setN(1 + Math.floor(Math.random() * LORE_N)) }, [])
  useEffect(() => { if (stop) return; const t = window.setInterval(() => setN(v => (v % LORE_N) + 1), ms); return () => window.clearInterval(t) }, [stop, ms])
  return n
}
export function Boot({w, out, k = 0}: {w: (k: string) => string; out: boolean; /** how much of the street is ready, 0..1 (scripts, people, the street, its textures and shaders) */ k?: number}) {
  const pc = Math.round(Math.max(0, Math.min(1, k)) * 100), lore = useLore(out)
  return <div className={css.lgBoot} style={out ? {opacity: 0, pointerEvents: 'none'} : undefined} role="status" aria-label={w('hood.boot')}><Wordmark /><p><Spin w={w} />{w('hood.boot')}</p><div className={css.lgBootBar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pc} aria-label={w('hood.boot')}><i style={{transform: `scaleX(${pc / 100})`}} /></div><p key={lore} className={css.lgBootLore} aria-live="off">{w(`hood.lore.${lore}`)}</p></div>
}

/** whose game this is: the edition's own mark beside the words (FAN LIFE's roundel; rule two-logos) */
export function Brand({w, mark}: {w: W; mark?: string | null}) {
  return <span className={css.lgBrandMark} data-mark={!!mark}>{mark && <img src={mark} alt="" width={26} height={26} decoding="async" />}{w(mark ? 'hood.brand.game' : 'hood.brand')}</span>
}

export function Title({w, mark, crest, club, clubHref, hasSave, saveName, onContinue, onNew, onSettings, cloud, onCloud, install}: {w: W; mark?: string | null; crest?: string | null; club: string; clubHref: string; hasSave: boolean; saveName: string; onContinue: () => void; onNew: () => void; onSettings: () => void; /** the account (cloud.ts): off in a build without one, out = offer sign-in, in = saved to it */ cloud?: 'off' | 'out' | 'in'; onCloud?: () => void; /** install LIFE as its own app (components/pwa), shown only where the browser can */ install?: React.ReactNode}) {
  const first = useRef<HTMLButtonElement | null>(null)
  useEffect(() => { first.current?.focus({preventScroll: true }) }, [])
  let i = 0
  return (
    <section className={css.lgScreen + ' ' + css.lgTitle} aria-label={w('hood.brand')} data-life="hood-title">
      <div className={css.lgTitleTop}><Brand w={w} mark={mark} /></div>
      <Wordmark className={css.lgWordmark + ' ' + css.lgIn} />
      <p className={css.lgKicker + ' ' + css.lgIn} style={{'--i': 1} as React.CSSProperties}>{w('hood.kicker.game')}</p>
      <h1 className={css.lgTagline + ' ' + css.lgIn} style={{'--i': 2} as React.CSSProperties}>{w('hood.tagline')}</h1>
      <p className={css.lgTrue + ' ' + css.lgIn} style={{'--i': 3} as React.CSSProperties}>{w('hood.true')}</p>
      <p className={css.lgClub + ' ' + css.lgIn} data-crest={!!crest} style={{'--i': 3} as React.CSSProperties}>{crest && <img src={crest} alt="" width={34} height={34} decoding="async" />}{club}</p>
      <div className={css.lgMenu}>
        {hasSave && <button ref={first} type="button" className={css.lgBtn + ' ' + css.lgIn} data-primary="true" style={{'--i': 4 + i++} as React.CSSProperties} onClick={onContinue}>{w('hood.title.continue')}<Icon n="chevron" /></button>}
        <button ref={hasSave ? undefined : first} type="button" className={css.lgBtn + ' ' + css.lgIn} data-primary={!hasSave} style={{'--i': 4 + i++} as React.CSSProperties} onClick={onNew}>{w('hood.title.new')}<Icon n="chevron" /></button>
        <button type="button" className={css.lgBtn + ' ' + css.lgIn} style={{'--i': 4 + i++} as React.CSSProperties} onClick={onSettings}>{w('hood.title.settings')}<Icon n="chevron" /></button>
        {install}
        <Link href={clubHref} className={css.lgBtn + ' ' + css.lgIn} data-quiet="true" style={{'--i': 4 + i++, textDecoration: 'none'} as React.CSSProperties}>{w('hood.title.club')}<Icon n="back" /></Link>
      </div>
      <p className={css.lgFoot} data-life="hood-title-foot">{hasSave ? [saveName ? w('hood.title.saved', {name: saveName}) : '', w('hood.title.continue.sub')].filter(Boolean).join(' · ') : ''}</p>
      <CloudLine w={w} cloud={cloud} onCloud={onCloud} />
    </section>
  )
}

export function NameEntry({w, onGo, onBack, clean}: {w: W; onGo: (name: string) => void; onBack: () => void; clean: (s: string) => string}) {
  const [v, setV] = useState('')
  const ref = useRef<HTMLInputElement | null>(null)
  useEffect(() => { ref.current?.focus({preventScroll: true}) }, [])
  const go = () => onGo(clean(v) || w('hood.name.default'))
  return (
    <form className={css.lgScreen + ' ' + css.lgName} onSubmit={e => { e.preventDefault(); go() }} aria-label={w('hood.name.title')} data-life="hood-name">
      <p className={css.lgKicker + ' ' + css.lgIn}>{w('hood.name.kicker')}</p>
      <h1 className={css.lgH1 + ' ' + css.lgIn} style={{'--i': 1} as React.CSSProperties}>{w('hood.name.title')}</h1>
      <div className={css.lgField + ' ' + css.lgIn} style={{'--i': 2} as React.CSSProperties}>
        <label htmlFor="lg-name">{w('hood.name.label')}</label>
        <input id="lg-name" ref={ref} value={v} maxLength={14} autoComplete="off" autoCapitalize="words" spellCheck={false} placeholder={w('hood.name.default')} onChange={e => setV(e.target.value.slice(0, 14))} />
        <small>{w('hood.name.hint')}</small>
      </div>
      <div className={css.lgMenu + ' ' + css.lgIn} style={{'--i': 3} as React.CSSProperties}>
        <button type="submit" className={css.lgBtn} data-primary="true">{w('hood.name.go')}<Icon n="chevron" /></button>
        <button type="button" className={css.lgBtn} data-quiet="true" onClick={onBack}>{w('hood.name.back')}<Icon n="back" /></button>
      </div>
    </form>
  )
}

/** letterbox bars, a few beats of subtitle text over the live street, SKIP. `onBeat` lets the host move the camera's subject. */
export function Cinematic({lines, w, reduced, onBeat, onDone, ms = 2800}: {lines: string[]; w: W; reduced: boolean; onBeat?: (i: number) => void; onDone: () => void; ms?: number}) {
  const [i, setI] = useState(0)
  const done = useRef(onDone), beat = useRef(onBeat)
  done.current = onDone; beat.current = onBeat
  useEffect(() => { beat.current?.(i) }, [i])
  useEffect(() => {
    const t = window.setTimeout(() => { if (i + 1 >= lines.length) done.current(); else setI(i + 1) }, ms)
    return () => window.clearTimeout(t)
  }, [i, lines.length, ms])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (i + 1 >= lines.length) done.current(); else setI(i + 1) } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [i, lines.length])
  return (
    <div className={css.lgCine} data-life="hood-cine" role="region" aria-label={w('hood.skip')} onClick={() => { if (i + 1 >= lines.length) onDone(); else setI(i + 1) }}>
      <div className={css.lgBarT} /><div className={css.lgBarB} />
      <button type="button" className={'min-h-tap ' + css.lgCineSkip} onClick={e => { e.stopPropagation(); onDone() }}>{w('hood.skip')}</button>
      <p key={i} className={css.lgCineText} aria-live="polite" style={reduced ? {animation: 'none'} : undefined}>{lines[i]}</p>
      <div className={css.lgDots} aria-hidden="true">{lines.map((_, k) => <i key={k} data-on={k <= i} />)}</div>
    </div>
  )
}

export function Pause({w, mark, crest, club, name, thought, captions, onCaptions, welcome, onResume, onMap, onBag, onCupboard, onSettings, onHelp, onQuit, cloud, onCloud, unsaved = false, onShops, onPhoto, onPeople}: {/** back from another tab or app (GOLD 27) */ welcome?: boolean; /** U10: captions and visual sound cues, one tap */ captions?: boolean; onCaptions?: () => void; /** U11: people & work */ onPeople?: () => void; /** U13: the shops, as places to walk to */ onShops?: () => void; /** U27: photo mode */ onPhoto?: () => void; /** the last checkpoint did not reach this device's storage: never say saved (GOLD U34) */ unsaved?: boolean; cloud?: 'off' | 'out' | 'in'; onCloud?: () => void; w: W; mark?: string | null; crest?: string | null; club: string; name: string; /** the one line he leaves with (resume.ts → thoughtOf) */ thought?: string | null; onResume: () => void; onMap: () => void; onBag: () => void; onCupboard?: () => void; onSettings: () => void; onHelp: () => void; onQuit: () => void}) {
  useHoldLane()
  const first = useRef<HTMLButtonElement | null>(null)
  useEffect(() => { first.current?.focus({preventScroll: true}) }, [])
  // every way out of the pause with its own mark (owner, 18.12.2026: "LIFE's kit on every button, a full experience")
  type Ic = import('./Icons').IconName
  const items: [string, () => void, Ic, boolean?][] = [[w('hood.pause.resume'), onResume, 'play', true], [w('hood.pause.map'), onMap, 'map'], [w('hood.pause.bag'), onBag, 'bag'], ...(onCupboard ? [[w('hood.pause.cupboard'), onCupboard, 'trophy'] as [string, () => void, Ic]] : []), ...(onPeople ? [[w('hood.pause.people'), onPeople, 'people'] as [string, () => void, Ic]] : []), ...(onShops ? [[w('hood.pause.shops'), onShops, 'cart'] as [string, () => void, Ic]] : []), ...(onPhoto ? [[w('hood.pause.photo'), onPhoto, 'photo'] as [string, () => void, Ic]] : []), ...(onCaptions ? [[w(captions ? 'hood.pause.captions.on' : 'hood.pause.captions.off'), onCaptions, 'captions'] as [string, () => void, Ic]] : []), [w('hood.pause.settings'), onSettings, 'cog'], [w('hood.pause.help'), onHelp, 'help'], [w('hood.pause.quit'), onQuit, 'leave']]
  return (
    <section className={css.lgScreen + ' ' + css.lgPause} data-solid="true" aria-label={w('hood.pause.title')} data-life="hood-pause">
      <div className={css.lgPauseHead}><Brand w={w} mark={mark} />{/* eslint-disable-next-line @next/next/no-img-element */}<img className={css.lgBrush} src="/life/ui/life-logo.webp" alt="" aria-hidden="true" width={508} height={326} decoding="async" /><h1 className={css.lgH1 + ' ' + css.lgPausedTitle}>{w('hood.pause.title')}</h1><p className={css.lgClub} data-crest={!!crest} style={{margin: 0}}>{crest && <img src={crest} alt="" width={34} height={34} decoding="async" />}{[club, name].filter(Boolean).join(' · ')}</p></div>
      <div className={css.lgPauseList}>
        {items.map(([label, fn, icon, primary], i) => <button key={label} ref={i === 0 ? first : undefined} type="button" className={css.lgBtn + ' ' + css.lgTile} data-primary={!!primary} data-out={i === items.length - 1} style={{'--i': i} as React.CSSProperties} onClick={fn}><i aria-hidden="true"><Icon n={icon} /></i><span>{label}</span>{primary && <b aria-hidden="true"><Icon n="chevron" /></b>}</button>)}
      </div>
      {thought && <p className={css.lgThought} data-life="hood-thought"><small>{w('hood.thought.kicker')}</small>{thought}</p>}
      {welcome && <p className={css.lgSaved} role="status" data-life="hood-welcome">{w('hood.pause.welcome')}</p>}
      <p className={css.lgSaved} data-life="hood-saved" data-unsaved={unsaved || undefined}>{w(unsaved ? 'hood.pause.unsaved' : 'hood.pause.saved')}</p>
      <CloudLine w={w} cloud={cloud} onCloud={onCloud} />
    </section>
  )
}

/** where his life is kept: a one-tap way to an account, or the quiet line that it is already there */
function CloudLine({w, cloud, onCloud}: {w: W; cloud?: 'off' | 'out' | 'in'; onCloud?: () => void}) {
  if (!cloud || cloud === 'off') return null
  if (cloud === 'in') return <p className={'min-h-tap ' + css.lgCloudBtn} data-on="true" data-life="hood-cloud-on">{w('hood.cloud.on')}</p>
  return <button type="button" className={'min-h-tap ' + css.lgCloudBtn} onClick={onCloud} data-life="hood-cloud-cta">{w('hood.cloud.cta')}<Icon n="chevron" /></button>
}

function Switch({label, on, onChange, w}: {label: string; on: boolean; onChange: (v: boolean) => void; w: W}) {
  return (
    <div className={css.lgRow}><span id={`lg-${label}`}>{label}</span>
      <div className={css.lgSeg} role="radiogroup" aria-labelledby={`lg-${label}`}>
        <button type="button" role="radio" aria-checked={on} onClick={() => onChange(true)}>{w('hood.set.on')}</button>
        <button type="button" role="radio" aria-checked={!on} onClick={() => onChange(false)}>{w('hood.set.off')}</button>
      </div>
    </div>
  )
}

/** U33 — Settings: five sections (Controls / Graphics / Audio / Accessibility / Keep screen awake), stacked tabs on a phone,
 *  side tabs on a desktop; arrows move between tabs, every row is one tap */
export const SETTINGS_TABS = ['controls', 'graphics', 'audio', 'access', 'awake'] as const
export type SettingsTab = typeof SETTINGS_TABS[number]

export function Settings({w, s, quality, onChange, onBack, hud, keys}: {w: W; /** Controls: his own keys (KeyBindsRow) */ keys?: ReactNode; s: HoodSettings; quality: 'lite' | 'high'; onChange: (s: HoodSettings) => void; onBack: () => void; /** his HUD rows for a tab (HudSettings) */ hud?: (part: 'controls' | 'graphics' | 'access') => ReactNode}) {
  useHoldLane()
  const [tab, setTab] = useState<SettingsTab>('controls')
  const tabsEl = useRef<HTMLDivElement>(null)
  const onKey = (e: React.KeyboardEvent) => {
    const i = SETTINGS_TABS.indexOf(tab)
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? SETTINGS_TABS.length - 1 : step ? (i + step + SETTINGS_TABS.length) % SETTINGS_TABS.length : -1
    if (to < 0) return
    e.preventDefault()
    setTab(SETTINGS_TABS[to] ?? tab)
    tabsEl.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[to]?.focus()
  }
  return (
    <section className={css.lgScreen + ' ' + css.lgPanelPage} data-solid="true" aria-label={w('hood.set.title')} data-life="hood-settings">
      <div className={css.lgBar}><button type="button" className={css.lgIconBtn} aria-label={w('hood.back')} onClick={onBack}><Icon n="back" /></button><span className={css.lgBrandMark}>{w('hood.brand')}</span><span style={{inlineSize: 44}} /></div>
      <h1 className={css.lgH1}>{w('hood.set.title')}</h1>
      <div className={css.lgSetWrap}>
        <div ref={tabsEl} className={css.lgSetTabs} role="tablist" aria-label={w('hood.set.title')} onKeyDown={onKey}>
          {SETTINGS_TABS.map(k => <button key={k} type="button" role="tab" id={`lg-set-tab-${k}`} aria-controls={`lg-set-${k}`} aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} className="min-h-tap" data-life={`hood-set-tab-${k}`} onClick={() => setTab(k)}>{w(`hood.set.tab.${k}`)}</button>)}
        </div>
        <div className={css.lgRows} role="tabpanel" id={`lg-set-${tab}`} aria-labelledby={`lg-set-tab-${tab}`} data-life={`hood-set-${tab}`}>
          {tab === 'controls' && <>
            <Switch w={w} label={w('hood.set.invert')} on={s.invert} onChange={v => onChange({...s, invert: v})} />
            {hud?.('controls')}
            {keys}
          </>}
          {tab === 'graphics' && <>
            <div className={css.lgRow}><span id="lg-quality">{w('hood.set.quality')}</span>
              <div className={css.lgSeg} role="radiogroup" aria-labelledby="lg-quality">
                <button type="button" role="radio" aria-checked={quality === 'lite'} onClick={() => onChange({...s, quality: 'lite'})}>{w('hood.set.lite')}</button>
                <button type="button" role="radio" aria-checked={quality === 'high'} onClick={() => onChange({...s, quality: 'high'})}>{w('hood.set.high')}</button>
              </div>
            </div>
            {hud?.('graphics')}
          </>}
          {tab === 'audio' && <>
            <Switch w={w} label={w('hood.set.sound')} on={s.sound} onChange={v => onChange({...s, sound: v})} />
            <div className={css.lgRow}><span id="lg-music">{w('hood.set.music')}</span>
              <div className={css.lgSeg} role="radiogroup" aria-labelledby="lg-music">
                {(['off', 'low', 'full'] as const).map(k => <button key={k} type="button" role="radio" aria-checked={Math.abs(s.music - MUSIC_STEPS[k]) < 0.05} disabled={!s.sound} onClick={() => onChange({...s, music: MUSIC_STEPS[k]})}>{w(`hood.set.music.${k}`)}</button>)}
              </div>
            </div>
          </>}
          {tab === 'access' && <>
            <div className={css.lgRow}><span id="lg-lang">{w('hood.set.lang')}</span>
              <div className={css.lgSeg} role="radiogroup" aria-labelledby="lg-lang" data-life="hood-set-lang">
                {LANGS.map(k => <button key={k} type="button" role="radio" lang={k} aria-checked={screenLang() === k} onClick={() => onChange({...s, lang: k})}>{w(`hood.set.lang.${k}`)}</button>)}
              </div>
            </div>
            <p className={css.lgNote}>{w('hood.set.note.lang')}</p>
            <Switch w={w} label={w('hood.set.reduced')} on={s.reduced} onChange={v => onChange({...s, reduced: v})} />
            {hud?.('access')}
            <p className={css.lgNote}>{w('hood.set.note.reduced')}</p>
          </>}
          {tab === 'awake' && <>
            <Switch w={w} label={w('hood.set.awake')} on={s.keepAwake} onChange={v => onChange({...s, keepAwake: v})} />
            <Switch w={w} label={w('hood.set.voices')} on={s.voices !== false} onChange={v => onChange({...s, voices: v})} />
            <Switch w={w} label={w('hood.set.captions')} on={s.captions !== false} onChange={v => onChange({...s, captions: v})} />
            <Switch w={w} label={w('hood.set.perf')} on={!!s.perf} onChange={v => onChange({...s, perf: v})} />
            <p className={css.lgNote}>{w('hood.set.note.awake')}</p>
          </>}
        </div>
      </div>
    </section>
  )
}

export function Help({w, onBack}: {w: W; onBack: () => void}) {
  useHoldLane()
  return (
    <section className={css.lgScreen + ' ' + css.lgPanelPage} data-solid="true" aria-label={w('hood.help.title')} data-life="hood-help">
      <div className={css.lgBar}><button type="button" className={css.lgIconBtn} aria-label={w('hood.back')} onClick={onBack}><Icon n="back" /></button><span className={css.lgBrandMark}>{w('hood.brand')}</span><span style={{inlineSize: 44}} /></div>
      <h1 className={css.lgH1}>{w('hood.help.title')}</h1>
      <div className={css.lgHelpCols}>
        <div className={css.lgHelpCol}><h2>{w('hood.help.touch')}</h2>{[1, 2, 3, 4].map(n => <p key={n}>{w(`hood.help.t${n}`)}</p>)}</div>
        <div className={css.lgHelpCol}><h2>{w('hood.help.keys')}</h2>{[1, 2, 3, 4].map(n => <p key={n}>{w(`hood.help.k${n}`)}</p>)}</div>
      </div>
    </section>
  )
}

export function JobCard({w, title, onGo, onMap}: {w: W; title: string; onGo: () => void; onMap: () => void}) {
  return (
    <LgCard kind="dialog" tone="win" label={w('hood.card.kicker')} kicker={w('hood.card.kicker')} title={title} life="hood-card"
      actions={<><CardBtn primary onClick={onGo} i={0}>{w('hood.card.go')}</CardBtn><CardBtn quiet onClick={onMap} i={1}>{w('hood.card.map')}</CardBtn></>}>
      <p>{w('hood.card.line')}</p>
      <div className={css.lgCardStats}><div><small>{w('hood.card.steps')}</small><b>3 / 3</b></div><div><small>{w('hood.card.cash')}</small><b>0</b></div></div>
    </LgCard>
  )
}

/** what a story card prints, prepared by the host from the director and the archive row (every word already looked up) */
export type StoryCardView = {
  kind: 'chapter' | 'aftermath' | 'stage-end'
  kicker: string; title: string; lines: string[]
  chips: {label: string; value: string; tone: 'up' | 'down' | 'box'}[]
  /** the archive row's own facts; null for a personal chapter (no date, no score) */
  archive: {kicker: string; date: string | null; result: string | null; title: string | null; titleLocale: string | null; source: string | null} | null
  /** the painted Flow plate behind it, when the manifest has one */
  plate: string | null
  /** a short street film behind a time card (Tel Aviv's own, muted, looping); never when motion is reduced */
  film?: string | null
  /** a painted thing beside it: what went in the Box, the bus ticket, the paper */
  art?: string | null
  /** the paper the archive's line is printed on */
  paper?: string | null
  go: string
  /** U17 · Remember: keep this aftermath among his memories (the cupboard); `done` once kept */
  remember?: {label: string; done: boolean}
}

/** a chapter's title card, the aftermath, the end of a stage: the card system's chapter (card/Card.tsx) — the painted
 *  plate (or the street's film) behind under the floodlight, the title huge, the way on in the thumbs' reach */
export function StoryCard({view, onGo, onRemember, reduced = false, extra}: {extra?: import('react').ReactNode; view: StoryCardView; onGo: () => void; onRemember?: () => void; reduced?: boolean}) {
  // U17 on a keyboard: E keeps the memory
  useEffect(() => {
    if (!view.remember || view.remember.done || !onRemember) return
    const key = (e: KeyboardEvent) => { if (!document.querySelector('dialog[data-life="club-break"][open]') && !e.repeat && e.key.toLowerCase() === 'e') { e.preventDefault(); e.stopImmediatePropagation(); onRemember() } }
    window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true)
  }, [view.remember, onRemember])
  return (
    <LgCard kind="chapter" label={view.title} kicker={view.kicker} title={view.title} plate={view.plate} film={view.film && !reduced ? view.film : null} life="hood-story"
      tone={view.kind === 'aftermath' ? 'warm' : 'note'} key={view.title}
      actions={<>{view.remember && onRemember && <CardBtn quiet onClick={onRemember} disabled={view.remember.done} life="hood-story-remember">{view.remember.label}</CardBtn>}<CardBtn primary onClick={onGo}>{view.go}</CardBtn></>}>
      {view.lines.map((l, i) => <p key={i}>{l}</p>)}
      {extra}
      {view.art && <img className={css.lgStoryArt} src={view.art} alt="" decoding="async" />}
      {view.chips.length > 0 && <ul className={css.lgStoryChips}>{view.chips.map((c, i) => <li key={i} data-tone={c.tone}><small>{c.label}</small><b>{c.value}</b></li>)}</ul>}
      {view.archive && (
        <aside className={css.lgStoryPaper} aria-label={view.archive.kicker}>
          {view.paper && <img className={css.lgStoryPaperArt} src={view.paper} alt="" decoding="async" />}
          <small>{view.archive.kicker}</small>
          {view.archive.date && <p className={css.lgStoryDate}>{view.archive.date}</p>}
          {view.archive.result && <p className={css.lgStoryResult}><bdi dir="ltr">{view.archive.result}</bdi></p>}
          {view.archive.title && <p lang={view.archive.titleLocale ?? undefined} dir="auto">{view.archive.title}</p>}
        </aside>
      )}
    </LgCard>
  )
}
