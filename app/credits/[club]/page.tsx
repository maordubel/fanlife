import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Shell } from '@/components/master/Shell'
import { CreditsSearch } from '@/components/credits/CreditsSearch'
import css from '@/components/credits/credits.module.css'
import { clubShelf, type ClubShelf } from '@/lib/credits/extra'
import copy from '@/messages/en.credits.json'

/** One club's drawer of `/credits`: every source of its archive, link by link (rule 145; apart since 31.12.2026, rule vercel-free-tier). */
type Props = { params: { club: string } }

export const dynamic = 'force-dynamic'
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const club = await clubShelf(params.club)
  return { title: club ? `${club.name} · ${copy.title}` : copy.title, robots: { index: false, follow: false } }
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all))
const q = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' ').toLocaleLowerCase()

export default async function ClubCreditsPage({ params }: Props) {
  const club = await clubShelf(params.club)
  if (!club) notFound()
  return (
    <Shell locale="en">
      <main id="main" className="wkh-src" data-credits-page="">
        <div className="wkh-src-side">
          <header className="wkh-src-head" id="top">
            <p className="wk-banner">{copy.title}</p>
            <h1 className="wk-logo cyan wkh-src-title">
              <span>{club.name}</span>
            </h1>
            <p className="wk-head wkh-src-lead">{fill(copy.clubsSum, { n: club.count, p: club.publishers.length })}</p>
          </header>
          <p className="wkh-src-note">{copy.clubsDesc}</p>
          <div className={css.searchDock}>
            <CreditsSearch
              target="credits-shelves"
              copy={{ label: copy.searchLabel, placeholder: copy.searchPlaceholder, clear: copy.searchClear, all: copy.searchAll, hits: copy.searchHits, none: copy.searchNone }}
            />
          </div>
          <p className={css.legalActions}>
            <Link className={`${css.btn} ${css.btnGhost}`} href="/credits#club-archives" prefetch={false}>
              {copy.clubsTitle}
            </Link>
          </p>
        </div>
        <div className="wkh-src-main">
          <ul id="credits-shelves" className="wkh-pubs">
            {club.publishers.map((publisher) => (
              <li key={publisher.title} data-credit-section="">
                <h2 className="wkh-pub" dir="auto">
                  <bdi>{publisher.title}</bdi> <small className="wk-k">· {publisher.rows.length}</small>
                </h2>
                <ClubRows rows={publisher.rows} club={club.name} publisher={publisher.title} />
              </li>
            ))}
          </ul>
          <p className={css.foot}>
            <span>{copy.built}</span>
            <a href="#top">↑ {copy.backTop}</a>
          </p>
        </div>
      </main>
    </Shell>
  )
}

function ClubRows({ rows, club, publisher }: { rows: ClubShelf['publishers'][number]['rows']; club: string; publisher: string }) {
  return (
    <ul className="wkh-src-rows">
      {rows.map((row) => (
        <li key={row.id} dir="auto" data-credit-q={q(row.title, row.host, publisher, club)} data-credit-entry="">
          {row.url ? (
            <a href={row.url} target="_blank" rel="noopener noreferrer">
              <span className="t">
                <bdi>{row.title}</bdi>
              </span>
              <span className="wk-k wk-muted">{row.host} ↗</span>
            </a>
          ) : (
            <span className="wkh-src-plain">
              <span className="t">
                <bdi>{row.title}</bdi>
              </span>
              <span className="wk-k wk-muted">{copy.noLink}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
