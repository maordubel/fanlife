import {Shell} from '@/components/master/Shell'
import {requireAdmin} from '@/lib/master/admin'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {trackBorn} from '@/lib/life/hood/story/tracks'

export const dynamic='force-dynamic'
export default function Director({searchParams:q}:{searchParams:{club?:string;q?:string;kind?:string}}){
  requireAdmin('/master/admin/director')
  const club=q.club==='panathinaikos'?'panathinaikos':'hapoel-tel-aviv'
  const born=trackBorn(club)??0
  const terms=String(q.q??'').toLowerCase().trim().split(/\s+/).slice(0,10)
  const rows=LIFE_MISSIONS.filter(m=>!m.needs?.has?.some(k=>k.startsWith('track:')&&k!=='track:'+club))
  const results=rows.filter(m=>{
    const data=(JSON.stringify(m)+' '+(born+m.age)).toLowerCase()
    return (!q.kind||m.kind===q.kind)&&terms.every(t=>data.includes(t))
  })
  return <Shell><main id="main" className="section mx-auto max-w-3xl p-4">
    <a href="/master/admin">Back to desk</a><h1>LIFE · Mission jump</h1>
    <p>Default route rehearsal. Each take opens in a separate tab with an in-memory save. Close it to return. Unavailable paths stop before launch.</p>
    <form className="flex flex-wrap gap-2">
      <select aria-label="Club" name="club" defaultValue={club}><option value="hapoel-tel-aviv">Hapoel Tel Aviv</option><option value="panathinaikos">Panathinaikos</option></select>
      <input className="min-h-tap" name="q" aria-label="Search missions" placeholder="Year, ID, character, flag…" defaultValue={q.q}/>
      <select name="kind" aria-label="Mission type" defaultValue={q.kind}><option value="">All types</option>{Array.from(new Set(rows.map(m=>m.kind))).map(k=><option key={k}>{k}</option>)}</select>
      <button className="min-h-tap px-4" type="submit">Search</button>
    </form>
    <p>{results.length} scripts · {club}</p>
    {results.map(m=><details key={m.id} className="py-2">
      <summary>{born+m.age} · {m.stage} · {m.id} / {m.giver} · {m.place}</summary>
      <p>Age {m.age} · {m.day} · {m.kind}</p>
      <p>Requires {JSON.stringify(m.needs??{})}</p>
      {m.approaches.map(a=><p key={a.id}>{a.id} · {a.steps.map(s=>s.do).join(' → ')} → {m.converge.do} {JSON.stringify(a.needs??{})}</p>)}
      <a target="_blank" rel="noopener noreferrer" className="block min-h-tap py-3 underline" href={'/clubs/'+club+'/life?city=1&take='+encodeURIComponent(m.id)}>Rehearse in city ↗</a>
    </details>)}
  </main></Shell>
}
