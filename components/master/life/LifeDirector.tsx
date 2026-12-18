import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import {CITY_PILOTS} from '@/lib/life/admin/city'
import css from './life-desk.module.css'

/**
 * LIFE · Mission jump (rule life-director-and-secrets): every mission of the canonical script, searchable; a take opens in
 * its own tab on an in-memory save (nothing written to the cloud, the album or the economy). Unavailable paths stop
 * before launch. Shared by the admin's LIFE desk and /master/admin/director.
 */
export function LifeDirector({club: want, q, kind, base}: {club?: string; q?: string; kind?: string; base: string}) {
  const club = (CITY_PILOTS as readonly string[]).includes(want ?? '') ? want! : CITY_PILOTS[0]
  const born = trackBorn(club) ?? 0
  const terms = String(q ?? '').toLowerCase().trim().split(/\s+/).filter(Boolean).slice(0, 10)
  const rows = LIFE_MISSIONS.filter(m => !m.needs?.has?.some(k => k.startsWith('track:') && k !== 'track:' + club))
  const results = rows.filter(m => {
    const data = (JSON.stringify(m) + ' ' + (born + m.age)).toLowerCase()
    return (!kind || m.kind === kind) && terms.every(t => data.includes(t))
  })
  return <section className={css.panel} aria-labelledby="dir-h">
    <h2 id="dir-h" className={css.h2}>Mission jump</h2>
    <p className="desk-fine">Default-route rehearsal in the real city. Each take opens in a new tab with an in-memory save; close it to return. A path that needs another route says so and stops.</p>
    <form className={css.form} action={base}>
      <input type="hidden" name="section" value="life" /><input type="hidden" name="view" value="director" />
      <select aria-label="Club" name="club" defaultValue={club} className="min-h-tap">{CITY_PILOTS.map(c => <option key={c} value={c}>{c}</option>)}</select>
      <input className="min-h-tap" name="q" aria-label="Search missions" placeholder="Year, id, character, flag…" defaultValue={q} />
      <select name="kind" aria-label="Mission type" defaultValue={kind} className="min-h-tap"><option value="">All types</option>{Array.from(new Set(rows.map(m => m.kind))).map(k => <option key={k}>{k}</option>)}</select>
      <button className="desk-btn min-h-tap" type="submit">Search</button>
    </form>
    <p className="desk-fine">{results.length} missions · {club}</p>
    <ul className={css.list}>{results.slice(0, 200).map(m => <li key={m.id}><details>
      <summary className="min-h-tap">{born + m.age} · {m.stage} · <b>{m.id}</b> · {m.giver} · {m.place}</summary>
      <p className="desk-fine">Age {m.age} · {m.day} · {m.kind} · requires {JSON.stringify(m.needs ?? {})}</p>
      {m.approaches.map(a => <p key={a.id} className="desk-fine">{a.id}: {a.steps.map(s => s.do).join(' → ')} → {m.converge.do}</p>)}
      <a target="_blank" rel="noopener noreferrer" className="desk-btn min-h-tap" href={`/clubs/${club}/life?city=1&take=${encodeURIComponent(m.id)}`}>Rehearse in the city ↗</a>
    </details></li>)}</ul>
  </section>
}
