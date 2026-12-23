import Link from 'next/link'
import {CORE_CLUB_IDS} from '@/lib/clubs/resolver'
import {REGISTRY} from '@/lib/master/registry'
import {listReports} from '@/lib/life/admin/reports'
import {ATHENS_FILES, CITY_PILOTS, cityFacts} from '@/lib/life/admin/city'
import {SECRET_CATALOGUE, codeOf, siteKind, siteOpen} from '@/lib/life/hood/district/secrets'
import {hoodWord} from '@/lib/life/hood/words'
import {BASKETBALL_CLUBS} from '@/lib/life/hood/story/drama/worker'
import {LifeDirector} from './LifeDirector'
import {LifeReports} from './LifeReports'
import css from './life-desk.module.css'

export const LIFE_VIEWS = ['overview', 'play', 'director', 'reports', 'city', 'secrets'] as const
export type LifeView = typeof LIFE_VIEWS[number]
const LABEL: Record<LifeView, string> = {overview: 'Overview', play: 'Play', director: 'Mission jump', reports: 'Reports', city: 'City maps', secrets: 'Secrets'}
const href = (view: LifeView, extra = '') => `/master/admin?section=life&view=${view}${extra}`
const REPO = 'https://github.com/maordubel/fanlife'

/**
 * The admin's LIFE desk (rule life-admin-desk): one place to run the game while it is closed — play every club,
 * rehearse any mission, read the reports made in the game, see the city maps and their bench, keep the secrets.
 */
export async function LifeDesk({view: v, q}: {view: string | null; q: {club?: string; q?: string; kind?: string}}) {
  const view: LifeView = (LIFE_VIEWS as readonly string[]).includes(v ?? '') ? v as LifeView : 'overview'
  const clubs = REGISTRY.filter(c => CORE_CLUB_IDS.includes(c.id))
  const [reports, facts] = await Promise.all([listReports().catch(() => []), Promise.all([...CITY_PILOTS, ...ATHENS_FILES].map(cityFacts))])
  const open = reports.filter(r => r.status === 'open').length
  const sha = process.env.APP_SHA ?? null
  return <div className="desk-content">
    <header className="desk-head"><p className="desk-kicker">LIFE · owner only</p><h1 className="desk-h1">LIFE control</h1>
      <p className="desk-fine">LIFE is closed to fans; your session plays it. Live build {sha ? <a href={`${REPO}/commit/${sha}`}>{sha.slice(0, 8)}</a> : 'unknown (dev)'} · rules: <a href={`${REPO}/blob/main/docs/rules/life-master-bible.md`}>master bible</a>, <a href={`${REPO}/blob/main/docs/rules/life-admin-desk.md`}>this desk</a>.</p></header>
    <nav aria-label="LIFE" className={css.tabs}>{LIFE_VIEWS.map(k => <Link key={k} href={href(k)} scroll={false} aria-current={view === k ? 'page' : undefined} className="pcc-chip min-h-tap">{LABEL[k]}{k === 'reports' && open ? <span className="crm-n">{open}</span> : null}</Link>)}</nav>

    {view === 'overview' && <div className={css.grid}>
      <section className={css.card}><h2 className={css.h2}>Reports</h2><p className={css.big}>{open}</p><p className="desk-fine">open from the game</p><Link className="desk-btn min-h-tap" href={href('reports')}>Read →</Link></section>
      <section className={css.card}><h2 className={css.h2}>City method</h2><p className="desk-fine">Pilots: Tel Aviv (Hapoel) and Athens (Panathinaikos). Once both are final, every club’s map is built the same way.</p><Link className="desk-btn min-h-tap" href={href('city')}>Maps →</Link></section>
      <section className={css.card}><h2 className={css.h2}>Mission jump</h2><p className="desk-fine">Rehearse any mission in the real city on a save that writes nothing.</p><Link className="desk-btn min-h-tap" href={href('director')}>Open →</Link></section>
      <section className={css.card}><h2 className={css.h2}>Basketball</h2><p className="desk-fine">Clubs with a basketball road: {Array.from(BASKETBALL_CLUBS).join(', ')}.</p></section>
    </div>}

    {view === 'play' && <section className={css.panel}><h2 className={css.h2}>Play</h2>
      <ul className={css.list}>{clubs.map(c => {
        const pilot = (CITY_PILOTS as readonly string[]).includes(c.id)
        return <li key={c.id} className={css.item}><span><b>{c.name}</b><small>{c.city} · {pilot ? 'real city map (pilot)' : 'street (city map after the pilots)'}</small></span>
          <span className={css.actions}>{pilot && <a className="desk-btn min-h-tap" href={`/clubs/${c.id}/life?city=1`} target="_blank" rel="noopener noreferrer">City ↗</a>}<a className="desk-btn min-h-tap" href={`/life/${c.id}`} target="_blank" rel="noopener noreferrer">Street ↗</a></span></li>
      })}</ul>
      <p className="desk-fine">Light studies: <Link href="/master/life">the owner’s door</Link>.</p>
    </section>}

    {view === 'director' && <LifeDirector club={q.club} q={q.q} kind={q.kind} base="/master/admin" />}
    {view === 'reports' && <LifeReports />}

    {view === 'city' && <section className={css.panel}><h2 className={css.h2}>City maps</h2>
      <div className="desk-table-wrap"><table className="desk-table"><thead><tr><th>District</th><th>Streets</th><th>Buildings</th><th>Height estimated</th><th>Lights</th><th>Places</th><th>Bus stops</th><th>Data</th></tr></thead>
        <tbody>{facts.map((f, i) => f ? <tr key={f.club}><td>{f.name}</td><td>{f.streets}</td><td>{f.buildings}</td><td>{f.buildings ? Math.round(f.estimated / f.buildings * 100) : 0}%</td><td>{f.signals}</td><td>{f.rooms}</td><td>{f.stops}</td><td>{f.fetched ?? '—'} · {f.licence ?? '—'}</td></tr> : <tr key={i}><td colSpan={8}>{[...CITY_PILOTS, ...ATHENS_FILES][i]}: no district file</td></tr>)}</tbody></table></div>
      <p className="desk-fine">Bench: every change to the city runs <code>npm run life:city-bench</code> on its branch. <a href={`${REPO}/actions/workflows/life-city-bench.yml`}>Runs</a> · shots on branches <code>life-city-bench/&lt;branch&gt;</code>.</p>
      <p className="desk-fine">Other clubs: {clubs.filter(c => !(CITY_PILOTS as readonly string[]).includes(c.id)).map(c => c.name).join(', ')} wait for the method to be final (rule life-city-method).</p>
    </section>}

    {view === 'secrets' && <section className={css.panel}><h2 className={css.h2}>Street secrets · private</h2>
      <p className="desk-fine">Cosmetic, time-limited, free roam only; Tel Aviv and Athens. Never in public help.</p>
      <div className="desk-table-wrap"><table className="desk-table"><thead><tr><th>Code</th><th>Where</th><th>What</th><th>Seconds</th></tr></thead>
        <tbody>{SECRET_CATALOGUE.flatMap((r, i) => (typeof r.code === 'function' ? [...CITY_PILOTS] : [CITY_PILOTS[0]]).map(club => ({r, i, club}))).map(({r, i, club}) => <tr key={i + club}>
          <td><code>{codeOf(r, club)}</code>{typeof r.code === 'function' ? ` (${club})` : ''}</td>
          <td>{r.sites.map(s => `${siteKind(s)}${siteOpen(s, 1970) ? '' : ' (1980–2006)'}`).join(', ')}</td>
          <td>{hoodWord(r.fx.line)}</td><td>{r.fx.seconds}</td></tr>)}</tbody></table></div>
    </section>}
  </div>
}
