import type { Metadata } from 'next'
import Link from 'next/link'

import { Shell } from '@/components/master/Shell'
import { CONTACT_EMAIL } from '@/components/master/DocShell'
import { CreditsSearch } from '@/components/credits/CreditsSearch'
import css from '@/components/credits/credits.module.css'
import { creditsIndex, type CommunityShelf, type CreditEntry, type CreditGroup } from '@/lib/credits'
import { albumFaces, clubShelves, mapSources, shirtPublishers, type AlbumFaces, type ClubShelf, type MapSource, type ShirtPublisher } from '@/lib/credits/extra'
import { SITE_URL } from '@/lib/brand'
import type { ScanManifest, ScanRow } from '@/lib/life/rush-render/look/scans'
import scanManifest from '@/public/life/scans/manifest.json'
import petManifest from '@/public/life/pets/manifest.json'
import filmManifest from '@/public/life/film/manifest.json'
import copy from '@/messages/en.credits.json'

/**
 * Credits & sources — the ONE page of FAN LIFE that names where anything came from
 * (owner, 30.11.2026 — `docs/rules/145.md`).
 *
 * The owner's decision: a supporter is not shown our sources unless he goes looking for
 * them. So no inner page, card, sheet, sticker or share image prints a source, a credit, a
 * photographer or a licence; every one of them is here, linked once from the footer, with
 * the disclaimer that makes the use of names, crests, kits and pictures legally sound.
 *
 * **Nothing on this page is typed by hand.** The shelves are read from the data the product
 * itself shows: `lib/credits` (THE WORKER's `content/manual` citations, asset provenance,
 * LIFE's historical sources, the community shelf) and `lib/credits/extra` (the album's
 * faces, the shirt photographs, every playable club's research sources). A source appears
 * here the day its first fact does, and leaves with it.
 *
 * The list renders complete on the server — readable without JavaScript and by a crawler —
 * and `CreditsSearch` only hides what does not match. Phone: one column, the search box
 * sticky under the masthead. Desktop: the weekly's back-pages spread (`.wkh-src`), the
 * search in the sticky side column and the shelves two-up. `/sources` redirects here
 * permanently (next.config.mjs). Every outbound link opens a new tab, `noopener noreferrer`.
 */
export const metadata: Metadata = {
  title: copy.title,
  description: copy.lead,
  alternates: { canonical: `${SITE_URL}/credits` },
}
export const dynamic = 'force-dynamic'

const SHELF_FIRST = 6
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all))
const q = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' ').toLocaleLowerCase()
const two = (n: number) => String(n).padStart(2, '0')
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const

type GroupKey = CreditGroup['key']
const groupTitle = (key: GroupKey) => copy[`group.${key}.title` as keyof typeof copy] as string
const groupDesc = (key: GroupKey) => copy[`group.${key}.desc` as keyof typeof copy] as string

export default async function CreditsPage() {
  const { groups, totals, community } = creditsIndex()
  const faces = albumFaces()
  const shirts = shirtPublishers()
  const maps = mapSources()
  const scans = (scanManifest as ScanManifest).rows
  const clubs = await clubShelves()
  const clubSources = clubs.reduce((n, club) => n + club.count, 0)
  const images = faces.commons.length + faces.cards.count + faces.fm.count + shirts.reduce((n, row) => n + row.count, 0)
  const hasCommunity = community.entries.length + community.shops.length > 0

  const contents: { href: string; label: string }[] = [
    { href: '#small-print', label: copy.legalTitle },
    ...(faces.commons.length ? [{ href: '#free-licences', label: copy.commonsTitle }] : []),
    { href: '#album-faces', label: copy.facesTitle },
    ...(shirts.length ? [{ href: '#shirt-photographs', label: copy.shirtsTitle }] : []),
    ...(maps.length ? [{ href: '#city-maps', label: copy.mapsTitle }] : []),
    ...(scans.length ? [{ href: '#street-scans', label: copy.scansTitle }] : []),
    { href: '#life-animals', label: copy.petsTitle },
    { href: '#life-opening', label: copy.openingTitle },
    ...(clubs.length ? [{ href: '#club-archives', label: copy.clubsTitle }] : []),
    ...(groups.length ? [{ href: '#the-worker', label: copy.workerTitle }] : []),
  ]

  return (
    <Shell locale="en">
      <main id="main" className="wkh-src" data-credits-page="">
        <div className="wkh-src-side">
          <header className="wkh-src-head" id="top">
            <p className="wk-banner">{copy.kicker}</p>
            <h1 className="wk-logo cyan wkh-src-title">
              <span>{copy.title}</span>
            </h1>
            <svg className="wkh-lens wkh-src-lens" viewBox="-12 -12 234 234" aria-hidden="true">
              <path className="h" d="M132 132 L192 192" />
              <path className="g" d="M140 140 L188 188" />
              <circle className="r" cx="86" cy="86" r="62" />
              <path className="s" d="M52 66 A40 40 0 0 1 82 42" />
            </svg>
            <p className="wk-head wkh-src-lead">{copy.lead}</p>
          </header>
          <dl className="wkh-src-stats">
            <div>
              <dt className="wk-k">{copy.statSources}</dt>
              <dd className="wk-lamp">{totals.entries + clubSources}</dd>
            </div>
            <div>
              <dt className="wk-k">{copy.statPhotos}</dt>
              <dd className="wk-lamp">{images}</dd>
            </div>
            <div>
              <dt className="wk-k">{copy.statClubs}</dt>
              <dd className="wk-lamp">{clubs.length}</dd>
            </div>
          </dl>
          <p className="wkh-src-note">{copy.note}</p>
          <div className={css.searchDock}>
            <CreditsSearch
              target="credits-shelves"
              copy={{
                label: copy.searchLabel,
                placeholder: copy.searchPlaceholder,
                clear: copy.searchClear,
                all: copy.searchAll,
                hits: copy.searchHits,
                none: copy.searchNone,
              }}
            />
          </div>
          <nav aria-label={copy.navLabel}>
            <p className="wk-k">{copy.contents}</p>
            <ul className={css.chips}>
              {contents.map((item) => (
                <li key={item.href}>
                  <a className={css.chip} href={item.href}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="wkh-src-main">
          <SmallPrint />
          <div id="credits-shelves" className={css.shelves}>
            {faces.commons.length > 0 && <CommonsShelf faces={faces} />}
            <FacesShelf faces={faces} />
            {shirts.length > 0 && <ShirtsShelf rows={shirts} />}
            {maps.length > 0 && <MapsShelf rows={maps} />}
            {scans.length > 0 && <ScansShelf rows={scans} />}
            <PetsShelf />
            <OpeningShelf />
            {clubs.length > 0 && <ClubCabinet clubs={clubs} />}
            {groups.length > 0 && (
              <header id="the-worker" className={`${css.shelf} ${css.shelfHead} ${css.wide}`}>
                <h2>{copy.workerTitle}</h2>
                <p>{copy.workerDesc}</p>
                <p className={css.shelfCount}>{fill(copy.groupCount, { entries: totals.entries, citations: totals.citations })}</p>
              </header>
            )}
            {groups.map((group) => (
              <WorkerShelf key={group.key} group={group} />
            ))}
            {hasCommunity && <CommunityShelfView shelf={community} />}
          </div>
          <p className={css.foot}>
            <span>{copy.built}</span>
            <a href="#top">↑ {copy.backTop}</a>
          </p>
        </div>
      </main>
    </Shell>
  )
}

/** The disclaimer: independence, marks, facts, images, cards, and how to ask for a change. */
function SmallPrint() {
  const clauses: { h: string; p: string }[] = [
    { h: copy.legalIndependentH, p: copy.legalIndependent },
    { h: copy.legalMarksH, p: copy.legalMarks },
    { h: copy.legalFactsH, p: copy.legalFacts },
    { h: copy.legalImagesH, p: copy.legalImages },
    { h: copy.legalCardsH, p: copy.legalCards },
    { h: copy.legalTakedownH, p: fill(copy.legalTakedown, { email: CONTACT_EMAIL }) },
  ]
  return (
    <section id="small-print" className={css.legal} aria-labelledby="small-print-h" data-credits-disclaimer="">
      <p className={css.legalKicker}>{copy.legalKicker}</p>
      <h2 id="small-print-h" className={css.legalTitle}>
        {copy.legalTitle}
      </h2>
      <ol className={css.legalList}>
        {clauses.map((clause) => (
          <li key={clause.h} className={css.legalItem}>
            <h3>{clause.h}</h3>
            <p>{clause.p}</p>
          </li>
        ))}
      </ol>
      <p className={css.legalActions}>
        <a className={css.btn} href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('FAN LIFE - credits')}`}>
          {copy.legalWrite}
        </a>
        <Link className={`${css.btn} ${css.btnGhost}`} href="/contact">
          {copy.legalContact}
        </Link>
      </p>
      <p className={css.legalFine}>{copy.legalLinks}</p>
    </section>
  )
}

/** Free-licence photographs, attributed in full: title, author, source, licence (TASL). */
function CommonsShelf({ faces }: { faces: AlbumFaces }) {
  return (
    <section id="free-licences" className={`${css.shelf} ${css.wide}`} aria-labelledby="free-licences-h" data-credit-section="" data-credits-group="commons">
      <header className={css.shelfHead}>
        <h2 id="free-licences-h">{copy.commonsTitle}</h2>
        <p>{copy.commonsDesc}</p>
        <p className={css.shelfCount}>{faces.commons.length}</p>
      </header>
      <ul className={`${css.rows} ${css.rowsTwo}`}>
        {faces.commons.map((face) => (
          <li key={face.id} className={css.row} data-credit-q={q(face.person, face.club, face.title, face.author, face.license, 'wikimedia commons')} data-credit-entry="">
            <span className={css.rowTitle} dir="auto">
              {face.page ? (
                <a href={face.page} {...ext}>
                  <bdi>{face.title}</bdi>
                </a>
              ) : (
                <bdi>{face.title}</bdi>
              )}
            </span>
            <span className={css.rowMeta}>
              <bdi>{fill(copy.commonsBy, { author: face.author })}</bdi> · {copy.commonsSource} ·{' '}
              {face.licenseUrl ? (
                <a href={face.licenseUrl} {...ext}>
                  {face.license}
                </a>
              ) : (
                face.license
              )}
            </span>
            <span className={css.rowMeta}>
              {fill(copy.commonsOf, { person: face.person, club: face.club })} · {copy.commonsChanged}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The collector cards and the Football Manager cut-out faces. */
function FacesShelf({ faces }: { faces: AlbumFaces }) {
  return (
    <section id="album-faces" className={css.shelf} aria-labelledby="album-faces-h" data-credit-section="" data-credits-group="faces">
      <header className={css.shelfHead}>
        <h2 id="album-faces-h">{copy.facesTitle}</h2>
        <p>{copy.facesDesc}</p>
      </header>
      <ul className={css.rows}>
        {faces.cards.count > 0 && (
          <li className={css.row} data-credit-q={q(copy.facesCards, 'panini collector card', ...faces.cards.sets.map((set) => set.title))} data-credit-entry="">
            <span className={css.rowTitle}>{copy.facesCards}</span>
            <span className={css.rowMeta}>{fill(copy.facesCardsDesc, { n: faces.cards.count })}</span>
          </li>
        )}
        {faces.fm.count > 0 && (
          <li className={css.row} data-credit-q={q(copy.facesFm, 'sortitoutsi football manager')} data-credit-entry="">
            <span className={css.rowTitle}>
              <a href={copy.facesFmLink} {...ext}>
                {copy.facesFm}
              </a>
            </span>
            <span className={css.rowMeta}>{fill(copy.facesFmDesc, { n: faces.fm.count })}</span>
          </li>
        )}
      </ul>
      {faces.cards.sets.length > 0 && (
        <details className={css.foldRows}>
          <summary className={`${css.subhead} min-h-tap`}>{fill(copy.clubsMore, { n: faces.cards.sets.length })}</summary>
          <ul className={css.rows}>
            {faces.cards.sets.map((set) => (
              <li key={set.title} className={css.row} data-credit-q={q(set.title, 'collector card')}>
                <span className={css.rowTop}>
                  <bdi className={css.rowTitle}>{set.title}</bdi>
                  <span className={css.n}>{fill(copy.facesCount, { n: set.count })}</span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className={css.shelfNote}>{copy.facesPainted}</p>
    </section>
  )
}

function MapsShelf({ rows }: { rows: MapSource[] }) {
  return (
    <section id="city-maps" className={css.shelf} aria-labelledby="city-maps-h" data-credit-section="" data-credits-group="maps">
      <header className={css.shelfHead}>
        <h2 id="city-maps-h">{copy.mapsTitle}</h2>
        <p>{copy.mapsDesc}</p>
        <p dir="ltr">Athens and Tel Aviv horizons — produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</p>
        <p dir="ltr">Athens footprint estimates adapted from <a href="https://eubucco.com/">EUBUCCO v0.2</a>, © OpenStreetMap contributors. <a href="/life/city/tex/height-data.json" download>Download the Athens estimates</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a></p>
        <p dir="ltr">Terrazzo Tiles, Old Mosaic Floor and Plastered Wall by Amal Kumar, Poly Haven (CC0).</p>
      </header>
      <ul className={css.rows}>
        {rows.map((row) => (
          <li key={row.title} className={css.row} data-credit-q={q(row.title, row.licence, 'map city LIFE')} data-credit-entry="">
            <span className={css.rowTop}>
              <span className={css.rowTitle}>{row.url ? <a href={row.url} {...ext}>{row.licence}</a> : row.licence}</span>
            </span>
            <span className={css.rowMeta}>{copy.mapsUsed.replace('{d}', row.districts.join(', '))}{row.fetched ? ` · ${row.fetched}` : ''}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ScansShelf({ rows }: { rows: ScanRow[] }) {
  return (
    <section id="street-scans" className={css.shelf} aria-labelledby="street-scans-h" data-credit-section="" data-credits-group="scans">
      <header className={css.shelfHead}>
        <h2 id="street-scans-h">{copy.scansTitle}</h2>
        <p>{copy.scansDesc}</p>
      </header>
      <ul className={css.rows}>
        {rows.map((row) => (
          <li key={row.slug} className={css.row} data-credit-q={q(row.name, row.author, row.authorName, row.place, 'scan LIFE')} data-credit-entry="">
            <span className={css.rowTop}>
              <span className={css.rowTitle} dir="auto"><a href={row.url} {...ext}>{row.name}</a></span>
            </span>
            <span className={css.rowMeta} dir="auto">
              {copy.scansBy.replace('{a}', row.authorName && row.authorName !== row.author ? `${row.authorName} (${row.author})` : row.author)}
              {' · '}
              {row.licenceUrl ? <a href={row.licenceUrl} {...ext}>{copy.scansLicence}</a> : row.licenceNote}
            </span>
            <span className={css.rowMeta} dir="auto">{copy.scansPlace.replace('{p}', row.place)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PetsShelf() {
  return (
    <section id="life-animals" className={css.shelf} aria-labelledby="life-animals-h" data-credit-section="" data-credits-group="scans">
      <header className={css.shelfHead}>
        <h2 id="life-animals-h">{copy.petsTitle}</h2>
        <p>{copy.petsDesc}</p>
      </header>
      <ul className={css.rows}>
        {petManifest.animals.map(({ id, base }) => (
          <li key={id} className={css.row} data-credit-q={q(base.title, base.author, 'dog cat animal LIFE')} data-credit-entry="">
            <span className={css.rowTop}>
              <span className={css.rowTitle} dir="auto"><a href={base.url} {...ext}>{base.title}</a></span>
            </span>
            <span className={css.rowMeta} dir="auto">
              {copy.scansBy.replace('{a}', base.author)}
              {' · '}
              <a href={base.licenceUrl} {...ext}>{copy.scansLicence}</a>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function OpeningShelf() {
  return (
    <section id="life-opening" className={css.shelf} aria-labelledby="life-opening-h" data-credit-section="" data-credits-group="scans">
      <header className={css.shelfHead}>
        <h2 id="life-opening-h">{copy.openingTitle}</h2>
        <p>{copy.openingDesc}</p>
      </header>
      <ul className={css.rows}>
        {filmManifest.models.map(({ id, ...base }) => (
          <li key={id} className={css.row} data-credit-q={q(base.title, base.author, 'baby cot opening film LIFE')} data-credit-entry="">
            <span className={css.rowTop}>
              <span className={css.rowTitle} dir="auto"><a href={base.url} {...ext}>{base.title}</a></span>
            </span>
            <span className={css.rowMeta} dir="auto">
              {copy.scansBy.replace('{a}', base.author)}
              {' · '}
              <a href={base.licenceUrl} {...ext}>{copy.scansLicence}</a>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ShirtsShelf({ rows }: { rows: ShirtPublisher[] }) {
  return (
    <section id="shirt-photographs" className={css.shelf} aria-labelledby="shirt-photographs-h" data-credit-section="" data-credits-group="shirts">
      <header className={css.shelfHead}>
        <h2 id="shirt-photographs-h">{copy.shirtsTitle}</h2>
        <p>{copy.shirtsDesc}</p>
      </header>
      <ul className={css.rows}>
        {rows.map((row) => (
          <li key={row.title} className={css.row} data-credit-q={q(row.title, row.host, 'shirt photograph kit')} data-credit-entry="">
            <span className={css.rowTop}>
              <span className={css.rowTitle}>
                {row.url ? (
                  <a href={row.url} {...ext}>
                    {row.title}
                  </a>
                ) : (
                  row.title
                )}
              </span>
              <span className={css.n}>{fill(copy.shirtsCount, { n: row.count })}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Every playable club's research sources: the weekly's cabinet of drawers, one fold per club. */
function ClubCabinet({ clubs }: { clubs: ClubShelf[] }) {
  return (
    <section id="club-archives" className={`${css.shelf} ${css.wide}`} aria-labelledby="club-archives-h" data-credit-section="" data-credits-group="clubs">
      <header className={css.shelfHead}>
        <h2 id="club-archives-h">{copy.clubsTitle}</h2>
        <p>{copy.clubsDesc}</p>
      </header>
      <div className={`wkh-src-folds ${css.foldWrap}`}>
        {clubs.map((club, i) => (
          <details className="wkh-src-fold" id={`src-${club.id}`} key={club.id} data-credit-section="">
            <summary>
              <span className="wk-roundel wkh-src-no">
                <b className="wk-num">{two(i + 1)}</b>
              </span>
              <span className="wkh-src-sum">
                <b className="wk-head">{club.name}</b>
                <small className="wk-k">{fill(copy.clubsSum, { n: club.count, p: club.publishers.length })}</small>
              </span>
            </summary>
            <ul className="wkh-pubs">
              {club.publishers.map((publisher) => (
                <li key={publisher.title}>
                  <h3 className="wkh-pub" dir="auto">
                    <bdi>{publisher.title}</bdi> <small className="wk-k">· {publisher.rows.length}</small>
                  </h3>
                  <ClubRows rows={publisher.rows.slice(0, SHELF_FIRST)} club={club.name} publisher={publisher.title} />
                  {publisher.rows.length > SHELF_FIRST && (
                    <details className="wkh-src-more">
                      <summary className="min-h-tap">{fill(copy.clubsMore, { n: publisher.rows.length })}</summary>
                      <ClubRows rows={publisher.rows.slice(SHELF_FIRST)} club={club.name} publisher={publisher.title} />
                    </details>
                  )}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </section>
  )
}

function ClubRows({ rows, club, publisher }: { rows: ClubShelf['publishers'][number]['rows']; club: string; publisher: string }) {
  return (
    <ul className="wkh-src-rows">
      {rows.map((row) => (
        <li key={row.id} dir="auto" data-credit-q={q(row.title, row.host, publisher, club)} data-credit-entry="">
          {row.url ? (
            <a href={row.url} {...ext}>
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

/** One shelf of THE WORKER archive (`lib/credits`), in the order the read-model declares. */
function WorkerShelf({ group }: { group: CreditGroup }) {
  const titleId = `${group.key}-title`
  return (
    <section id={group.key} aria-labelledby={titleId} className={css.shelf} data-credits-group={group.key} data-credit-section="">
      <header className={css.shelfHead}>
        <h3 id={titleId}>{groupTitle(group.key)}</h3>
        <p>{groupDesc(group.key)}</p>
        <p className={css.shelfCount}>{fill(copy.groupCount, { entries: group.entries.length, citations: group.count })}</p>
      </header>
      <ul className={css.rows}>
        {group.entries.slice(0, SHELF_FIRST).map((entry) => (
          <Entry key={entry.id} entry={entry} group={group.key} />
        ))}
      </ul>
      {group.entries.length > SHELF_FIRST && (
        <details className={css.foldRows}>
          <summary className={`${css.subhead} min-h-tap`}>{fill(copy.clubsMore, { n: group.entries.length })}</summary>
          <ul className={css.rows}>
            {group.entries.slice(SHELF_FIRST).map((entry) => (
              <Entry key={entry.id} entry={entry} group={group.key} />
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

function Entry({ entry, group }: { entry: CreditEntry; group: GroupKey }) {
  return (
    <li className={css.row} data-credit-entry="" data-credit-q={q(entry.title, entry.host, groupTitle(group), 'hapoel tel aviv the worker')}>
      <span className={css.rowTop}>
        <span className={css.rowTitle} dir="auto">
          {entry.url ? (
            <a href={entry.url} {...ext}>
              <bdi>{entry.title}</bdi>
            </a>
          ) : (
            <bdi>{entry.title}</bdi>
          )}
        </span>
        <span className={css.n}>{fill(copy.entryCount, { n: entry.count })}</span>
      </span>
      {entry.host && (
        <span className={css.rowMeta}>
          <bdi dir="ltr">{entry.host}</bdi>
        </span>
      )}
    </li>
  )
}

/** Thanks and shop links — never a source (see `lib/credits`). */
function CommunityShelfView({ shelf }: { shelf: CommunityShelf }) {
  return (
    <section id="community" aria-labelledby="community-title" className={css.shelf} data-credits-group="community" data-credit-section="">
      <header className={css.shelfHead}>
        <h3 id="community-title">{copy['group.community.title']}</h3>
        <p>{copy['group.community.desc']}</p>
      </header>
      <ul className={css.rows}>
        {shelf.entries.map((entry) => (
          <li key={entry.id} className={css.row} data-community-entry="" data-credit-q={q(entry.title, entry.host, 'community')}>
            <span className={css.rowTitle} dir="auto">
              <a href={entry.url} {...ext}>
                <bdi>{entry.title}</bdi>
              </a>
            </span>
            {entry.host && (
              <span className={css.rowMeta}>
                <bdi dir="ltr">{entry.host}</bdi>
              </span>
            )}
          </li>
        ))}
      </ul>
      {shelf.shops.length > 0 && (
        <>
          <h4 className={css.subhead}>{copy.shops}</h4>
          <ul className={css.rows}>
            {shelf.shops.map((shop) => (
              <li key={shop.id} className={css.row} data-merch-link={shop.kind} data-credit-q={q(shop.nameHe, shop.url, 'shop')}>
                <span className={css.rowTitle} dir="auto">
                  <a href={shop.url} target="_blank" rel="noopener noreferrer">
                    <bdi>{shop.nameHe}</bdi>
                  </a>
                  <span className={css.tag}>{shop.kind === 'official-club' ? copy.official : copy.independent}</span>
                </span>
                <span className={css.rowMeta} dir="auto">
                  {shop.disclosureHe}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
