// A wide film on the business Facebook Page, as an ordinary Page video (a reel has to be upright; meta-publish.mjs does those).
//   FILM=<json file> node scripts/marketing/page-film.mjs   {key, title, text, comment?, at?, video: https url, thumb?: https url}
//   at    an ISO time: Facebook keeps the film and shows it then (10 minutes to 30 days ahead). DRY=1 only checks the sheet.
//   LINK  the address that stands in for {film} in the text, so a short leads to its film
// Manual only (.github/workflows/social-film.yml), one film a run. It looks at the Page first and never posts the same title twice.
import {readFileSync} from 'node:fs'

const V = process.env.META_GRAPH_VERSION || 'v23.0', PAGE = process.env.META_PAGE_ID, G = `https://graph.facebook.com/${V}`
let token = process.env.META_PAGE_TOKEN || ''
const hide = s => String(s).split(token || '\0').join('[token]').slice(0, 300)
async function api(path, body, method = 'POST') {
  const q = body instanceof FormData ? body : new URLSearchParams(body)
  if (body instanceof FormData) q.append('access_token', token); else q.set('access_token', token)
  const r = await fetch(method === 'GET' ? `${G}/${path}?${q}` : `${G}/${path}`, method === 'GET' ? {} : {method, body: q})
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.error) throw new Error(j.error?.message || `${path} ${r.status}`)
  return j
}
try {
  // FILM=check:<id>,<id> only asks the Page whether those films are out; nothing is written
  if (/^check:[0-9,]+$/.test(process.env.FILM || '')) {
    const own = await api(PAGE, {fields: 'access_token'}, 'GET').catch(() => null); if (own?.access_token) token = own.access_token
    for (const id of process.env.FILM.slice(6).split(',').filter(Boolean)) { const s = await api(id, {fields: 'published,status,privacy,created_time,scheduled_publish_time,permalink_url'}, 'GET').catch(e => ({error: hide(e.message)})); console.log(`${id} · ${s.error || `published ${s.published} · ${s.privacy?.value || ''} · ${s.status?.video_status} · ${s.created_time} · scheduled ${s.scheduled_publish_time || '-'} · https://www.facebook.com${s.permalink_url}`}`) }
    process.exit(0)
  }
  const f = JSON.parse(readFileSync(process.env.FILM, 'utf8'))
  if (!f.title || !f.text || !/^https:\/\//.test(f.video)) throw new Error('title, text and an https video are needed')
  if (f.text.includes('{film}')) { if (!/^https:\/\/\S+$/.test(process.env.LINK || '')) throw new Error('this text needs LINK, the address of the film'); f.text = f.text.replaceAll('{film}', process.env.LINK) }
  const at = f.at ? Math.floor(Date.parse(f.at) / 1000) : 0, wait = at - Date.now() / 1000
  if (f.at && !(wait > 660 && wait < 30 * 86400)) throw new Error(`at ${f.at} is not between 11 minutes and 30 days ahead`)
  for (const u of [f.video, f.thumb].filter(Boolean)) { const r = await fetch(u, {method: 'HEAD'}); if (!r.ok) throw new Error(`${r.status} ${u}`) }
  if (process.env.DRY) { console.log(`${f.key} · ${f.at || 'now'}\n${f.title}\n${f.text}`); process.exit(0) }
  const own = await api(PAGE, {fields: 'access_token'}, 'GET').catch(() => null)
  if (own?.access_token) token = own.access_token
  const seen = (await api(`${PAGE}/videos`, {fields: 'id,title,permalink_url', limit: '50'}, 'GET')).data || []
  const twin = seen.find(v => v.title === f.title)
  if (twin) { console.log(`already on the Page: ${twin.id} ${twin.permalink_url}`); process.exit(0) }
  const {id} = await api(`${PAGE}/videos`, {file_url: f.video, title: f.title, description: f.text, ...(at ? {published: 'false', scheduled_publish_time: String(at)} : {})})
  console.log(`uploaded ${id}${at ? ` · goes out ${f.at}` : ''}`)
  let ready = false
  for (let i = 0; i < 40 && !ready; i++) {
    await new Promise(r => setTimeout(r, 10_000))
    const s = await api(id, {fields: 'status,permalink_url,published,length'}, 'GET').catch(() => null)
    const st = s?.status?.video_status
    if (st === 'error') throw new Error('Facebook could not process the film')
    if (st === 'ready') { ready = true; console.log(`ready · published ${s.published} · ${s.length}s · https://www.facebook.com${s.permalink_url}`) }
  }
  if (!ready) console.log('still processing at Facebook')
  if (f.thumb) try {
    const form = new FormData(); form.append('source', await (await fetch(f.thumb)).blob(), 'thumb.jpg'); form.append('is_preferred', 'true')
    await api(`${id}/thumbnails`, form); console.log('picture set')
  } catch (e) { console.log(`picture not set: ${hide(e.message)}`) }
  if (f.comment && !at) await api(`${id}/comments`, {message: f.comment}).then(() => console.log('first comment set'), e => console.log(`comment not set: ${hide(e.message)}`))
} catch (e) { console.error(hide(e.message)); process.exit(1) }
