'use client'
/**
 * LIFE · the game's front door on a club's own address (`/clubs/<id>/life`). The street, its people and the picture are a
 * large piece of code that only this page needs: it is fetched after the page has painted, behind the game's own first
 * screen, so the address answers at once on a phone (owner, 23.11.2026: a first-time visitor must never think it is stuck).
 */
import {createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties} from 'react'
import {keepFresh} from '@/lib/life/hood/fresh'
import {isOpenLife, peekSave, readEntrySettings, takeEntry, type EntryHandoff} from '@/lib/life/entry'
import {hotFor} from '@/lib/life/hood/shell'
import {clubLang, langDir} from '@/lib/life/hood/lang'
import {walkEra, type WalkEra} from '@/lib/life/hood/walk'
import {Way} from '@/components/life/entry/Way'
import {noteBack, seesBack} from '@/lib/life/hood/comeBack'
import {killedHere, sessionOf, upKey} from '@/lib/life/hood/spare'
import dynamic from 'next/dynamic'
import type {HoodHostProps} from './HoodHost'
import {hoodWord} from '@/lib/life/hood/words'
import way from './Walk.module.css'
import css from './hood.module.css'

/** the way to the light with its lights still out: the entry screen left it so, and the game's loading takes it up from here */
const Left = createContext<{era: WalkEra; dir: 'rtl' | 'ltr'; cloth?: string}>({era: 'child', dir: 'ltr'})
function Dark() {
  const {era, dir, cloth} = useContext(Left)
  return <div className={css.lgDoor} style={cloth ? {'--lg-club': cloth} as CSSProperties : undefined} data-dir={dir} role="status" aria-live="polite" aria-label={hoodWord('hood.boot')}><div className={way.walk} data-step="boot"><Way era={era} lit={0} /><span className={way.mark}><img src="/brand/life/life-logo-light-600.webp" alt="LIFE" width={600} height={393} decoding="async" /></span><div className={way.boot}><p /><div className={way.bar} /></div></div></div>
}
const Host = dynamic(() => import('./HoodHost').then(m => m.HoodHost), {ssr: false, loading: () => <Dark />})

export function HoodDoor(props: Pick<HoodHostProps, 'club' | 'quality' | 'mark' | 'district' | 'rehearsal' | 'owner' | 'build'>) {
  const checked = useRef(false), openedAt = useRef(0), fresh = useRef(false)
  /** the page is opened anew: into the life he is in, or (none is open, or he has only just asked for a new one) to the front door */
  const again = useRef(() => {
    let store: Storage | null = null; try { store = window.localStorage } catch { /* none */ }
    const asked = fresh.current && Date.now() - openedAt.current < 20_000
    if (!asked && isOpenLife(store, props.club.id)) { noteBack(sessionOf(), props.club.id, 'same'); window.location.reload() } else window.location.replace('/life')
  })
  const [entry, setEntry] = useState<EntryHandoff | null>(null)
  useEffect(() => {
    if (props.rehearsal || checked.current) return
    checked.current = true
    const choice = takeEntry(props.club.id)
    // the phone closed the page while he played and the browser opened it again: he is never sent to the front door for it
    if (!choice) { let store: Storage | null = null; try { store = window.localStorage } catch { /* nothing to go back to */ }
      const here = sessionOf(), club = props.club.id
      if (peekSave(store, club) && (seesBack(here, club) || killedHere(store, here?.getItem(upKey) ?? ''))) { setEntry({club, go: 'continue', at: Date.now(), crashed: true}); return }
      // the screen was closed on him, or he opened the address again: the life that was open goes on where it stopped
      if (isOpenLife(store, club)) { noteBack(here, club, 'same'); setEntry({club, go: 'continue', at: Date.now(), crashed: true}); return }
      window.location.replace('/life'); return }
    openedAt.current = Date.now(); fresh.current = choice.go === 'new'
    setEntry(choice)
  }, [props.club.id, props.rehearsal])
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => { if (event.persisted) again.current() }
    window.addEventListener('pageshow', restored)
    return () => window.removeEventListener('pageshow', restored)
  }, [])
  useEffect(() => keepFresh(props.build, () => { if (props.rehearsal) window.location.reload(); else again.current() }), [props.build, props.rehearsal])
  // the picture he was left with: as old as the life he goes back to, turned the way his language reads
  const left = useMemo(() => { let store: Storage | null = null; try { store = window.localStorage } catch { /* the child, in the club's language */ }
    return {era: walkEra(entry?.go === 'continue' ? peekSave(store, props.club.id)?.age : null), dir: langDir(readEntrySettings(store).lang ?? clubLang(props.club.id)), cloth: hotFor(props.club.skin, props.club.id).hot} }, [entry, props.club.id, props.club.skin])
  if (!props.rehearsal && !entry) return <div className={css.lgDoor} aria-hidden="true" />
  return <Left.Provider value={left}><Host {...props} entry={entry ?? undefined} reduced={false} /></Left.Provider>
}
