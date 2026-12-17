'use client'
import {useEffect, useState, useSyncExternalStore} from 'react'
import {bannerDue, installWay, isIos, storeKey, type InstallApp, type InstallWay} from '@/lib/pwa/install'
import css from './install.module.css'

type Prompt = Event & {prompt: () => Promise<void>; userChoice?: Promise<{outcome: string}>}
export type InstallLabels = {install: string; iosTitle: string; iosShare: string; iosAdd: string; close: string; bannerTitle: string; bannerBody: string; later: string}

// One prompt for the page, caught as early as this bundle loads: the button and the banner share it.
let held: Prompt | null = null
let done = false
const subs = new Set<() => void>()
const tell = () => subs.forEach(f => f())
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); held = e as Prompt; tell() })
  window.addEventListener('appinstalled', () => { held = null; done = true; tell() })
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode: forget quietly */ } }

function useWay(app: InstallApp): InstallWay {
  const v = useSyncExternalStore(subscribe, () => (held ? 1 : 0) + (done ? 2 : 0), () => -1)
  const [env, setEnv] = useState<{standalone: boolean; ios: boolean; installed: boolean} | null>(null)
  useEffect(() => {
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?: boolean}).standalone === true
    setEnv({standalone, ios: isIos(navigator.userAgent, navigator.maxTouchPoints || 0), installed: read(storeKey(app, 'installed')) === '1'})
  }, [app])
  useEffect(() => { if (done) write(storeKey(app, 'installed'), '1') }, [v, app])
  if (!env || v < 0) return 'none'
  return installWay({...env, installed: env.installed || done, hasPrompt: !!held})
}

async function promptNow(app: InstallApp) {
  const p = held; if (!p) return
  held = null; tell()
  await p.prompt()
  const r = await p.userChoice?.catch(() => null)
  if (r?.outcome === 'accepted') { done = true; write(storeKey(app, 'installed'), '1'); tell() }
}

function IosSheet({labels, tone, onClose}: {labels: InstallLabels; tone: 'mag' | 'life'; onClose: () => void}) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  return <div className={`${css.scrim} ${css[tone]}`} onClick={onClose} data-testid="pwa-ios">
    <div className={`${css.sheet} relative z-[70]`} role="dialog" aria-modal="true" aria-label={labels.iosTitle} onClick={e => e.stopPropagation()}>
      <p className={css.title}>{labels.iosTitle}</p>
      <ol className={css.steps}>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" /></svg><span>{labels.iosShare}</span></li>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></svg><span>{labels.iosAdd}</span></li>
      </ol>
      <button type="button" className={`${css.btn} min-h-tap`} onClick={onClose}>{labels.close}</button>
    </div>
  </div>
}

/** "Install": a button where the browser can install, nothing where it can't or already has. */
export function InstallButton({app, labels, tone, className}: {app: InstallApp; labels: InstallLabels; tone: 'mag' | 'life'; className?: string}) {
  const way = useWay(app)
  const [sheet, setSheet] = useState(false)
  if (way === 'none' && !sheet) return null
  return <>
    <button type="button" className={`${className ?? css.btn} min-h-tap`} data-testid={`pwa-install-${app}`} onClick={() => way === 'ios' ? setSheet(true) : void promptNow(app)}>{labels.install}</button>
    {sheet && <IosSheet labels={labels} tone={tone} onClose={() => setSheet(false)} />}
  </>
}

/** The quiet offer from the second visit on: one tap installs, "not now" keeps it away for two weeks. */
export function InstallBanner({app, labels, tone}: {app: InstallApp; labels: InstallLabels; tone: 'mag' | 'life'}) {
  const way = useWay(app)
  const [visits, setVisits] = useState(0)
  const [dismissedAt, setDismissedAt] = useState<number | null>(null)
  const [sheet, setSheet] = useState(false)
  useEffect(() => {
    let n = Number(read(storeKey(app, 'visits')) || 0)
    try { if (!sessionStorage.getItem(storeKey(app, 'visits'))) { n += 1; write(storeKey(app, 'visits'), String(n)); sessionStorage.setItem(storeKey(app, 'visits'), '1') } } catch { /* storage off */ }
    setVisits(n)
    const d = Number(read(storeKey(app, 'dismissed')) || 0); setDismissedAt(d > 0 ? d : null)
  }, [app])
  const later = () => { const t = Date.now(); write(storeKey(app, 'dismissed'), String(t)); setDismissedAt(t) }
  if (sheet) return <IosSheet labels={labels} tone={tone} onClose={() => { setSheet(false); later() }} />
  if (!bannerDue({way, visits, dismissedAt, now: Date.now()})) return null
  return <aside className={`${css.banner} ${css[tone]}`} aria-label={labels.bannerTitle} data-testid={`pwa-banner-${app}`}>
    <img src={app === 'life' ? '/brand/life/app-192.png' : '/brand/fanlife/logo-96.webp'} alt="" width={44} height={44} />
    <p><b>{labels.bannerTitle}</b><span>{labels.bannerBody}</span></p>
    <button type="button" className={`${css.btn} min-h-tap`} onClick={() => way === 'ios' ? setSheet(true) : void promptNow(app)}>{labels.install}</button>
    <button type="button" className={`${css.quiet} min-h-tap`} onClick={later}>{labels.later}</button>
  </aside>
}
