'use client'
/**
 * LIFE · the game's front door on a club's own address (`/clubs/<id>/life`). The street, its people and the picture are a
 * large piece of code that only this page needs: it is fetched after the page has painted, behind the game's own first
 * screen, so the address answers at once on a phone (owner, 23.11.2026: a first-time visitor must never think it is stuck).
 */
import {useEffect, useRef, useState} from 'react'
import {keepFresh} from '@/lib/life/hood/fresh'
import {isOpenLife, peekSave, takeEntry, type EntryHandoff} from '@/lib/life/entry'
import {noteBack, seesBack} from '@/lib/life/hood/comeBack'
import {killedHere, sessionOf, upKey} from '@/lib/life/hood/spare'
import dynamic from 'next/dynamic'
import type {HoodHostProps} from './HoodHost'
import {hoodWord} from '@/lib/life/hood/words'
import {Spin} from './Spin'
import css from './hood.module.css'

const Host = dynamic(() => import('./HoodHost').then(m => m.HoodHost), {ssr: false, loading: () => <div className={css.lgDoor} role="status" aria-live="polite"><img src="/brand/life/life-logo-light-600.webp" alt="LIFE" width={240} height={157} decoding="async" /><Spin w={hoodWord} /></div>})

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
  if (!props.rehearsal && !entry) return null
  return <Host {...props} entry={entry ?? undefined} reduced={false} />
}
