// A wide film on the business Facebook Page, as an ordinary Page video (a reel has to be upright; meta-publish.mjs does those).
//   FILM=<json file> node scripts/marketing/page-film.mjs   {key, title, text, comment?, video: https url, thumb?: https url}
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
  const f = JSON.parse(readFileSync(process.env.FILM, 'utf8'))
  if (!f.title || !f.text || !/^https:\/\//.test(f.video)) throw new Error('title, text and an https video are needed')
  const own = await api(PAGE, {fields: 'access_token'}, 'GET').catch(() => null)
  if (own?.access_token) token = own.access_token
  const seen = (await api(`${PAGE}/videos`, {fields: 'id,title,permalink_url', limit: '50'}, 'GET')).data || []
  const twin = seen.find(v => v.title === f.title)
  if (twin) { console.log(`already on the Page: ${twin.id} ${twin.permalink_url}`); process.exit(0) }
  const {id} = await api(`${PAGE}/videos`, {file_url: f.video, title: f.title, description: f.text})
  console.log(`uploaded ${id}`)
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
  if (f.comment) await api(`${id}/comments`, {message: f.comment}).then(() => console.log('first comment set'), e => console.log(`comment not set: ${hide(e.message)}`))
} catch (e) { console.error(hide(e.message)); process.exit(1) }
