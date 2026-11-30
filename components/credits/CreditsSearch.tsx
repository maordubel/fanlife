'use client'

import { useEffect, useId, useRef, useState } from 'react'

import css from './credits.module.css'

export type CreditsSearchCopy = { label: string; placeholder: string; clear: string; all: string; hits: string; none: string }

/**
 * The one search box of `/credits` (owner, 30.11.2026): a supporter who wants to know where
 * something came from types a site, a photographer, a licence or a club, and every shelf
 * narrows to the rows that say it.
 *
 * The list itself is rendered on the server — complete, readable without JavaScript and
 * by a crawler — and this only hides what does not match. Each row carries its searchable
 * words in `data-credit-q`; a section (`data-credit-section`) with nothing left hides too,
 * and a closed fold (`<details>`) that holds a match opens, then closes again when the box
 * is cleared.
 */
export function CreditsSearch({ target, copy }: { target: string; copy: CreditsSearchCopy }) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState<number | null>(null)
  const total = useRef(0)

  useEffect(() => {
    const root = document.getElementById(target)
    if (!root) return
    const rows = [...root.querySelectorAll<HTMLElement>('[data-credit-q]')]
    total.current = rows.length
    const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
    let hits = 0
    for (const row of rows) {
      const hay = row.dataset.creditQ ?? ''
      const match = words.every((word) => hay.includes(word))
      row.hidden = !match
      if (match) hits += 1
    }
    for (const fold of root.querySelectorAll<HTMLDetailsElement>('details')) {
      const has = !!fold.querySelector('[data-credit-q]:not([hidden])')
      if (words.length > 0 && has && !fold.open) {
        fold.open = true
        fold.dataset.searchOpened = ''
      } else if (words.length === 0 && fold.dataset.searchOpened !== undefined) {
        fold.open = false
        delete fold.dataset.searchOpened
      }
    }
    for (const section of root.querySelectorAll<HTMLElement>('[data-credit-section]')) {
      section.hidden = words.length > 0 && !section.querySelector('[data-credit-q]:not([hidden])')
    }
    setShown(words.length > 0 ? hits : null)
  }, [query, target])

  const status = shown === null ? copy.all.replace('{n}', String(total.current)) : shown === 0 ? copy.none : copy.hits.replace('{n}', String(shown))

  return (
    <div role="search" className={css.search} aria-label={copy.label}>
      <label className={css.searchLabel} htmlFor={id}>
        {copy.label}
      </label>
      <div className={css.searchRow}>
        <input
          id={id}
          className={css.searchInput}
          type="search"
          inputMode="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={copy.placeholder}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-describedby={`${id}-status`}
        />
        {query !== '' && (
          <button type="button" className={`min-h-tap ${css.searchClear}`} onClick={() => setQuery('')}>
            {copy.clear}
          </button>
        )}
      </div>
      <p id={`${id}-status`} className={css.searchStatus} role="status" aria-live="polite">
        {total.current > 0 || shown !== null ? status : ' '}
      </p>
    </div>
  )
}
