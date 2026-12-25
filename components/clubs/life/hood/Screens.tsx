'use client'
/** LIFE · the game — the screens that are not the street: boot, title, name entry, cinematic, pause, settings, help, job card. */
import {langDir, LANGS, screenLang} from '@/lib/life/hood/lang'
import {useEffect, useId, useRef, useState, type ReactNode} from 'react'
import {MUSIC_STEPS, type HoodSettings} from '@/lib/life/hood/save'
import type {Insert} from '@/lib/life/hood/keepArt'
import {KeepInsert} from './KeepObject'
import {Icon} from './Icons'
import {CardBtn, LgCard} from './card/Card'
import {useHoldLane} from './card/bus'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
const LOGO = '/brand/life/life-logo-light'

export function Wordmark({className}: {className?: string}) {
  // the owner's LIFE wordmark, cream outline for dark screens
  return <span className={className}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`${LOGO}-600.webp`} srcSet={`${LOGO}-300.webp 300w, ${LOGO}-600.webp 600w, ${LOGO}-1200.webp 1200w`} sizes="(min-width: 900px) 340px, 62vw" alt="LIFE" decoding="async" /></span>
}


/** whose game this is: the edition's own mark beside the words (FAN LIFE's roundel; rule two-logos) */
export function Brand({w, mark}: {w: W; mark?: string | null}) {
  return <span className={css.lgBrandMark} data-mark={!!mark}>{mark && <img src={mark} alt="" width={26} height={26} decoding="async" />}{w(mark ? 'hood.brand.game' : 'hood.brand')}</span>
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

function CloudLine({w, cloud, onCloud}: {w: W; cloud?: 'off' | 'out' | 'in'; onCloud?: () => void}) {
  if (!cloud || cloud === 'off') return null
  if (cloud === 'in') return <p className={'min-h-tap ' + css.lgCloudBtn} data-on="true" data-life="hood-cloud-on">{w('hood.cloud.on')}</p>
  return <button type="button" className={'min-h-tap ' + css.lgCloudBtn} onClick={onCloud} data-life="hood-cloud-cta">{w('hood.cloud.cta')}<Icon n="chevron" /></button>
}

export function Pause({w, mark, crest, club, name, thought, captions, onCaptions, welcome, onResume, onMap, onBag, onCupboard, onSettings, onHelp, onQuit, cloud, onCloud, unsaved = false, onShops, onPhoto, onPeople}: {/** back from another tab or app (GOLD 27) */ welcome?: boolean; /** U10: captions and visual sound cues, one tap */ captions?: boolean; onCaptions?: () => void; /** U11: people & work */ onPeople?: () => void; /** U13: the shops, as places to walk to */ onShops?: () => void; /** U27: photo mode */ onPhoto?: () => void; /** the last checkpoint did not reach this device's storage: never say saved (GOLD U34) */ unsaved?: boolean; cloud?: 'off' | 'out' | 'in'; onCloud?: () => void; w: W; mark?: string | null; crest?: string | null; club: string; name: string; /** the one line he leaves with (resume.ts → thoughtOf) */ thought?: string | null; onResume: () => void; onMap: () => void; onBag: () => void; onCupboard?: () => void; onSettings: () => void; onHelp: () => void; onQuit: () => void}) {
  useHoldLane()
  const first = useRef<HTMLButtonElement | null>(null)
  useEffect(() => { first.current?.focus({preventScroll: true}) }, [])
  // every way out of the pause with its own mark (owner, 18.12.2026: "LIFE's kit on every button, a full experience")
  type Ic = import('./Icons').IconName
  const items: [string, () => void, Ic, boolean?][] = [[w('hood.pause.resume'), onResume, 'play', true], [w('hood.pause.map'), onMap, 'map'], [w('hood.pause.bag'), onBag, 'bag'], ...(onCupboard ? [[w('hood.pause.cupboard'), onCupboard, 'trophy'] as [string, () => void, Ic]] : []), ...(onPeople ? [[w('hood.pause.people'), onPeople, 'people'] as [string, () => void, Ic]] : []), ...(onShops ? [[w('hood.pause.shops'), onShops, 'cart'] as [string, () => void, Ic]] : []), ...(onPhoto ? [[w('hood.pause.photo'), onPhoto, 'photo'] as [string, () => void, Ic]] : []), ...(onCaptions ? [[w(captions ? 'hood.pause.captions.on' : 'hood.pause.captions.off'), onCaptions, 'captions'] as [string, () => void, Ic]] : []), [w('hood.pause.settings'), onSettings, 'cog'], [w('hood.pause.help'), onHelp, 'help'], [w('hood.pause.quit'), onQuit, 'leave']]
  return (
    <section className={css.lgScreen + ' ' + css.lgPause} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.pause.title')} data-life="hood-pause">
      <div className={css.lgPauseHead}><Brand w={w} mark={mark} /><h1 className={css.lgH1}>{w('hood.pause.title')}</h1><p className={css.lgClub} data-crest={!!crest} style={{margin: 0}}>{crest && <img src={crest} alt="" width={34} height={34} decoding="async" />}{[club, name].filter(Boolean).join(' · ')}</p></div>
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


function Switch({label, on, onChange, w}: {label: string; on: boolean; onChange: (v: boolean) => void; w: W}) {
  const id = useId()
  return (
    <div className={css.lgRow}><span id={id}>{label}</span>
      <div className={css.lgSeg} role="radiogroup" aria-labelledby={id}>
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
    <section className={css.lgScreen + ' ' + css.lgPanelPage} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.set.title')} data-life="hood-settings">
      <div className={css.lgBar}><button type="button" className={css.lgIconBtn} aria-label={w('hood.back')} onClick={onBack}><Icon n="back" /></button><span className={css.lgBrandMark}>{w('hood.brand')}</span><span style={{inlineSize: 48}} /></div>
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
            <Switch w={w} label={w('hood.set.perf')} on={!!s.perf} onChange={v => onChange({...s, perf: v})} />
          </>}
          {tab === 'audio' && <>
            <Switch w={w} label={w('hood.set.sound')} on={s.sound} onChange={v => onChange({...s, sound: v})} />
            <Switch w={w} label={w('hood.set.voices')} on={s.voices !== false} onChange={v => onChange({...s, voices: v})} />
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
            <Switch w={w} label={w('hood.set.captions')} on={s.captions !== false} onChange={v => onChange({...s, captions: v})} />
            {hud?.('access')}
            <p className={css.lgNote}>{w('hood.set.note.reduced')}</p>
          </>}
          {tab === 'awake' && <>
            <Switch w={w} label={w('hood.set.awake')} on={s.keepAwake} onChange={v => onChange({...s, keepAwake: v})} />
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
    <section className={css.lgScreen + ' ' + css.lgPanelPage} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.help.title')} data-life="hood-help">
      <div className={css.lgBar}><button type="button" className={css.lgIconBtn} aria-label={w('hood.back')} onClick={onBack}><Icon n="back" /></button><span className={css.lgBrandMark}>{w('hood.brand')}</span><span style={{inlineSize: 48}} /></div>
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
  /** a painted thing beside it: what went in the Box, the bus ticket, the paper */
  art?: string | null
  /** what went in the Box, or the thing the line itself names, drawn: it lands on the table under the words (keepArt.ts → insertOf) */
  things?: readonly Insert[]; /** the street's year: how a ticket was made then */ year?: number | null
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
  // a chapter's card is read, not pressed (rule life-one-yes): it goes on by itself when there has been time to read it. A
  // touch on the page holds it, and the button still goes at once; what a night left behind (the aftermath) waits for him
  const go = useRef(onGo); go.current = onGo
  const reads = view.kind === 'chapter' && !reduced && !extra ? Math.min(8000, 2600 + 260 * [view.title, ...view.lines].join(' ').split(/\s+/).length) : 0
  useEffect(() => {
    if (!reads) return
    const t = window.setTimeout(() => go.current(), reads), hold = () => window.clearTimeout(t)
    window.addEventListener('pointerdown', hold); window.addEventListener('keydown', hold)
    return () => { hold(); window.removeEventListener('pointerdown', hold); window.removeEventListener('keydown', hold) }
  }, [reads])
  return (
    <LgCard kind="chapter" label={view.title} kicker={view.kicker} title={view.title} plate={view.plate} life="hood-story"
      tone={view.kind === 'aftermath' ? 'warm' : 'note'} key={view.title}
      actions={<>{view.remember && onRemember && <CardBtn quiet onClick={onRemember} disabled={view.remember.done} life="hood-story-remember">{view.remember.label}</CardBtn>}<CardBtn primary onClick={onGo}>{view.go}</CardBtn></>}>
      {view.lines.map((l, i) => <p key={i}>{l}</p>)}
      {extra}
      {view.things && <KeepInsert things={view.things} year={view.year} row={view.archive} />}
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
