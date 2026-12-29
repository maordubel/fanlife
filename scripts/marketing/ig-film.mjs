// The films and shorts of scripts/life/film/sheets on the business Instagram account, as reels in the feed.
//   node scripts/marketing/ig-film.mjs   puts out every sheet that carries {instagram: {text, video?, cover?}, at} and whose hour has come
// Instagram's API keeps nothing for later, so a run looks for what is due (its hour is within 25 minutes, or passed in the last 14
// hours), waits for the hour, and skips a caption the account already has. A run that was missed is made good by the next one.
// DRY=1 checks the sheets and the account and publishes nothing. NOW=1 with FILM=<sheet> puts one sheet out at once.
import {readFileSync, readdirSync} from 'node:fs'
const DIR = 'scripts/life/film/sheets/', env = process.env, G = `https://graph.facebook.com/${env.META_GRAPH_VERSION || 'v23.0'}`
let token = env.META_PAGE_TOKEN || ''
const wait = ms => new Promise(r => setTimeout(r, ms)), hide = s => String(s).split(token || '\0').join('[token]').slice(0, 300)
async function api(path, q = {}, method = 'GET') {
  const p = new URLSearchParams({...q, access_token: token})
  const r = await fetch(method === 'GET' ? `${G}/${path}?${p}` : `${G}/${path}`, method === 'GET' ? {} : {method, body: p}), j = await r.json().catch(() => ({}))
  if (!r.ok || j.error) throw new Error(j.error?.message || `${path} ${r.status}`)
  return j
}
const same = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 100)
export const due = (sheets, now) => sheets.filter(f => f.instagram && f.at && Date.parse(f.at) - now < 25 * 60e3 && now - Date.parse(f.at) < 14 * 3600e3).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))

async function main() {
  const files = env.FILM ? [env.FILM] : readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => DIR + f)
  const all = files.map(f => JSON.parse(readFileSync(f, 'utf8'))).filter(f => f.instagram), list = env.NOW || env.DRY ? all : due(all, Date.now())
  if (!list.length) return console.log('nothing is due')
  const own = await api(env.META_PAGE_ID, {fields: 'access_token,instagram_business_account'}).catch(() => null)
  if (own?.access_token) token = own.access_token
  const ig = env.META_IG_USER_ID || own?.instagram_business_account?.id
  if (!ig) throw new Error('no Instagram account is joined to the Page')
  let bad = 0
  for (const f of list) try {
    const video = f.instagram.video || f.video, cover = f.instagram.cover || f.thumb, text = f.instagram.text
    if (!text || text.length > 2200) throw new Error('the caption is missing or over 2,200 characters')
    for (const u of [video, cover]) { const r = await fetch(u, {method: 'HEAD'}); if (!r.ok) throw new Error(`${r.status} ${u}`) }
    const seen = (await api(`${ig}/media`, {fields: 'id,caption,permalink', limit: '50'})).data || [], twin = seen.find(m => same(m.caption) === same(text))
    if (twin) { console.log(`${f.key}: already there ${twin.permalink}`); continue }
    if (env.DRY) { console.log(`${f.key}: ready for ${f.at}`); continue }
    const id = (await api(`${ig}/media`, {media_type: 'REELS', video_url: video, cover_url: cover, caption: text, share_to_feed: 'true'}, 'POST')).id
    let st = ''
    for (let i = 0; i < 60 && st !== 'FINISHED'; i++) {
      await wait(10_000); const s = await api(id, {fields: 'status_code,status'}).catch(() => ({})); st = s.status_code || ''
      if (st === 'ERROR' || st === 'EXPIRED') throw new Error(`Instagram could not process it: ${s.status}`)
    }
    if (st !== 'FINISHED') throw new Error('Instagram is still processing it')
    if (!env.NOW) await wait(Math.max(0, Date.parse(f.at) - Date.now()))
    const m = await api(`${ig}/media_publish`, {creation_id: id}, 'POST')
    console.log(`${f.key}: published ${(await api(m.id, {fields: 'permalink'}).catch(() => m)).permalink || m.id}`)
  } catch (e) { bad++; console.error(`${f.key}: ${hide(e.message)}`) }
  if (bad) process.exitCode = 1
}
if (process.argv[1]?.endsWith('ig-film.mjs')) main().catch(e => { console.error(hide(e.message)); process.exit(1) })
