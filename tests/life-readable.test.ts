import {readFileSync} from 'node:fs'
import postcss, {type Root} from 'postcss'
import {describe, expect, it} from 'vitest'
import {clubLife} from '@/lib/clubs/life/pack'
import {accentFor, hotFor, inkFor} from '@/lib/life/hood/shell'
import {loadClub} from '@/lib/clubs/resolver'

/**
 * LIFE · every banner, toast, pop-up, first-use tip and street bubble can be read (the owner, 23.12.2026: "banners and
 * pop-ups are not always readable"; a report showed white words on a white field). The stylesheets themselves are read:
 * for each piece the winning text colour is laid on the winning ground, over the brightest and the darkest street there
 * is, in the colours of both clubs. Words need 4.5 to 1.
 */
const DIR = 'components/clubs/life/hood/'
const css = new Map<string, Root>()
const sheet = (f: string): Root => { let r = css.get(f); if (!r) css.set(f, r = postcss.parse(readFileSync(f, 'utf8'))); return r }

/* ── a very small cascade: enough for the flat selectors these modules use ── */
type El = {c: string[]; a?: Record<string, string>; tag?: string; /** tags of its own children, for :has(> x) */ kids?: string[]}
type Rule = {parts: string[]; spec: number; order: number; decls: [string, string][]}
const split = (s: string, by: RegExp): string[] => { const out: string[] = []; let d = 0, at = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '(' || s[i] === '[') d++; else if (s[i] === ')' || s[i] === ']') d--; else if (d === 0 && by.test(s[i]!)) { out.push(s.slice(at, i)); at = i + 1 } } out.push(s.slice(at)); return out.map(x => x.trim()).filter(Boolean) }
/** :is(a, b) at any place becomes one selector for each */
const spread = (s: string): string[] => { const i = s.indexOf(':is('); if (i < 0) return [s]; let d = 0, j = i + 3; for (; j < s.length; j++) { if (s[j] === '(') d++; if (s[j] === ')' && --d === 0) break } return split(s.slice(i + 4, j), /,/).flatMap(x => spread(s.slice(0, i) + x + s.slice(j + 1))) }
const rulesOf = (f: string): Rule[] => { const out: Rule[] = []; let order = 0
  sheet(f).walkRules(r => { if (r.parent?.type === 'atrule') return
    const decls = r.nodes.flatMap((n): [string, string][] => (n.type === 'decl' ? [[n.prop, n.value]] : []))
    for (const s of split(r.selector, /,/).flatMap(spread)) if (!/::|:(active|hover|focus|disabled|not|where|first|last)/.test(s)) out.push({parts: split(s, /[\s>]/), spec: (s.match(/[.[]/g) ?? []).length * 100 + (s.match(/(^|[\s>(])[a-z]/g) ?? []).length, order: order++, decls})
  }); return out }
const fits = (p: string, e: El): boolean => { let s = p
  s = s.replace(/:has\(>\s*([a-z]+)\)/g, (_, k: string) => (e.kids?.includes(k) ? '' : '!'))
  s = s.replace(/\[([\w-]+)(?:='([^']*)')?\]/g, (_, k: string, v?: string) => { const h = e.a?.[k]; return h !== undefined && (v === undefined || h === v) ? '' : '!' })
  s = s.replace(/\.([\w-]+)/g, (_, k: string) => (e.c.includes(k) ? '' : '!'))
  return s === '' || s === '*' || s === e.tag }
const hits = (r: Rule, path: El[]): boolean => { if (!r.parts.length || !fits(r.parts.at(-1)!, path.at(-1)!)) return false; let i = path.length - 2; for (const p of r.parts.slice(0, -1).reverse()) { while (i >= 0 && !fits(p, path[i]!)) i--; if (i < 0) return false; i-- } return true }
const won = (f: string, path: El[], prop: RegExp): string | null => { let best: Rule | null = null, v: string | null = null
  for (const r of rulesOf(f)) for (const [k, x] of r.decls) if (prop.test(k) && hits(r, path) && (!best || r.spec > best.spec || (r.spec === best.spec && r.order >= best.order))) { best = r; v = x }
  return v }

/* ── colours ── */
type C = [number, number, number, number]
const hex = (h: string): C => { const x = h.length === 4 ? h.slice(1).replace(/./g, '$&$&') : h.slice(1); return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)).concat(1) as C }
const over = (a: C, b: C): C => [0, 1, 2].map(i => a[i]! * a[3] + b[i]! * (1 - a[3])).concat(1) as C
const colour = (v: string, vars: Map<string, string>, n = 0): C => {
  const s = v.trim(); if (n > 40) throw new Error('loop ' + s)
  if (s === 'transparent' || s === 'none') return [0, 0, 0, 0]
  if (/^#[\da-f]{3}([\da-f]{3})?$/i.test(s)) return hex(s)
  const fn = s.match(/^(var|color-mix)\((.*)\)$/s); if (!fn) throw new Error('not a colour: ' + s)
  const a = split(fn[2]!, /,/)
  if (fn[1] === 'var') { const x = vars.get(a[0]!) ?? (a.length > 1 ? a.slice(1).join(', ') : undefined); if (x === undefined) throw new Error('no value: ' + a[0]); return colour(x, vars, n + 1) }
  const one = (t: string): [C, number | null] => { const p = t.match(/\s([\d.]+)%$/); return [colour(p ? t.slice(0, p.index) : t, vars, n + 1), p ? +p[1]! / 100 : null] }
  const [x, p] = one(a[1]!), [y, q] = one(a[2]!), w = p ?? (q === null ? .5 : 1 - q), al = x[3] * w + y[3] * (1 - w)
  return al === 0 ? [0, 0, 0, 0] : ([0, 1, 2].map(i => (x[i]! * x[3] * w + y[i]! * y[3] * (1 - w)) / al).concat(al) as C) }
/** the layers of a ground laid on what is under it; a gradient is every one of its stops, since the words must be read on each */
const lay = (v: string, vars: Map<string, string>, under: C[]): C[] => split(v, /,/).reverse().reduce<C[]>((u, layer) => {
  const stops = !layer.includes('gradient(') ? [colour(layer, vars)] : split(layer.slice(layer.indexOf('(') + 1, layer.lastIndexOf(')')), /,/).flatMap(s => { try { return [colour(s.replace(/(\s[\d.]+(%|px)?)+$/, ''), vars)] } catch { return [] } })
  return u.flatMap(x => stops.map(g => over(g, x))) }, under)
const lum = (c: C): number => { const f = [0, 1, 2].map(i => { const v = c[i]! / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * f[0]! + .7152 * f[1]! + .0722 * f[2]! }
const ratio = (a: C, b: C): number => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }

type Look = {club: string; vars: Record<string, string>}
/** the colours HoodHost lays on the game's root, from the club's own pack */
const PILOTS: Look[] = await Promise.all(['hapoel-tel-aviv', 'panathinaikos'].map(async club => { const {skin} = clubLife((await loadClub(club))!.data), a = accentFor(skin, club), h = hotFor(skin, club)
  return {club, vars: {'--lg-accent': a.accent, '--lg-on-accent': a.on, '--lg-hot': h.hot, '--lg-on-hot': h.on, '--lg-paper-accent': inkFor(skin, club), '--lg-deny': 'var(--life-scene-awning-red)'}} }))
const varsOf = (look: Look): Map<string, string> => { const m = new Map<string, string>()
  sheet('app/globals.css').walkDecls(/^--life-/, d => { if (!m.has(d.prop)) m.set(d.prop, d.value) })
  for (const r of rulesOf(DIR + 'hood.module.css')) if (r.parts.join() === '.lgRoot') for (const [k, v] of r.decls) if (k.startsWith('--')) m.set(k, v)
  for (const [k, v] of Object.entries(look.vars)) m.set(k, v)
  return m }

/** the lowest ratio a piece can have; `path` goes from the panel in, `ground` is how many of its elements may carry a ground */
const worst = (f: string, path: El[], look: Look): number => {
  const file = DIR + f, vars = varsOf(look)
  path.forEach((_, i) => { for (const r of rulesOf(file)) if (hits(r, path.slice(0, i + 1))) for (const [k] of r.decls) if (k.startsWith('--')) vars.set(k, won(file, path.slice(0, i + 1), new RegExp(`^${k}$`))!) })
  let min = 99
  for (const street of ['#ffffff', '#000000']) { let under: C[] = [hex(street)], ink: C | null = null, fade = 1
    path.forEach((_, i) => { const p = path.slice(0, i + 1), bg = won(file, p, /^background$/), c = won(file, p, /^color$/), o = won(file, p, /^opacity$/)
      if (bg) under = lay(bg, vars, under)
      if (c && c !== 'inherit') ink = colour(c, vars); /* (0 is how a piece waits before it comes) */ if (o && +o > 0) fade *= +o })
    if (!ink) ink = colour('var(--lg-cream)', vars)
    for (const u of under) min = Math.min(min, ratio(over([ink[0], ink[1], ink[2], ink[3] * fade], u), u)) }
  return min }

const el = (c: string, a?: Record<string, string>, kids?: string[]): El => (c.startsWith('<') ? {c: [], tag: c.slice(1), a, kids} : {c: c.split(' '), a, kids})
const CARD = 'card/card.module.css', HOOD = 'hood.module.css', CINE = 'cinema.module.css', GLASS = 'acts/GlassShell.module.css', TALK = 'talk.module.css'
const words = (s: string, f: string, ...path: El[]): [string, string, El[]] => [s, f, path]
const bubble = (voice: string, ink: string): El => el('bubble', {'data-voice': voice, 'data-ink': ink})
const PIECES = [
  ...(['true', 'false'] as const).flatMap(m => [words(`banner with a line under it, major ${m}`, CARD, el('banner', {'data-major': m}, ['span']), el('<b')), words(`the line under a banner, major ${m}`, CARD, el('banner', {'data-major': m}, ['span']), el('<span'))]),
  ...['up', 'down', 'note'].map(t => words(`toast ${t}`, CARD, el('toast', {'data-tone': t}), el('<span'))),
  words('the place', CARD, el('place'), el('<small')),
  words('report: its words', 'signal.module.css', el('panel')), words('report: the field he types in', 'signal.module.css', el('panel'), el('<textarea')), words('street signal: its field', 'signal.module.css', el('dialog'), el('input')), words('report: the hint', 'signal.module.css', el('markHint')),
  words('first-use tip: its name', HOOD, el('lgFirst'), el('<b')), words('first-use tip', HOOD, el('lgFirst'), el('<span')),
  words('what now', HOOD, el('lgWhat')), words('what now: the way', HOOD, el('lgWhat'), el('<button', {'data-primary': 'true'})),
  words('found: how many', HOOD, el('lgFound'), el('lgFoundText'), el('<i')), words('the place slate', HOOD, el('lgSlate'), el('<b')), words('the place slate: the hour', HOOD, el('lgSlate'), el('<i')),
  words('the edge mark', HOOD, el('lgEdge'), el('<b')), words('the narrator', HOOD, el('lgNarr')), words('film line', HOOD, el('lgFilmLine')), words('film skip', HOOD, el('lgFilmSkip')), words('film title', HOOD, el('lgBridgeTitle')), words('film chapter', HOOD, el('lgChapter'), el('<span', {'data-n': '0'})), words('film card', HOOD, el('lgFilmNight'), el('<small')),
  words('match clock: the half', HOOD, el('lgMatchClock lgGlass'), el('<small')), words('stand route', HOOD, el('lgGlass lgStandRoute')), words('the stamped name', HOOD, el('lgStamp')),
  // the one set of parts (rule life-one-language): the first button, the second, the close, the skip, the tab, on each surface that dresses them itself
  words('button', HOOD, el('lgBtn')), words('first button', HOOD, el('lgBtn', {'data-primary': 'true'})), words('quiet button', HOOD, el('lgCard'), el('lgBtn', {'data-quiet': 'true'})), words('icon button', HOOD, el('lgIconBtn')), words('tab', HOOD, el('lgTab')), words('open tab', HOOD, el('lgTab', {'aria-current': 'true'})), words('stamp of a chapter', HOOD, el('lgCineText')),
  words('act: play', GLASS, el('go')), words('act: carry on', GLASS, el('go', {'data-second': 'true'})), words('act: leave', GLASS, el('icon')), words('workshop: done', 'Studio.module.css', el('go')), words('workshop: yes', 'Studio.module.css', el('big')), words('workshop: no', 'Studio.module.css', el('small')),
  words('café: again', 'Cafe.module.css', el('sheet'), el('end'), el('go')), words('club round: go on', 'ClubBreak.module.css', el('game'), el('main', {}, [])), words('entry: play', 'Walk.module.css', el('go')), words('city: travel', 'citymap.module.css', el('btn main')), words('city: a button', 'citymap.module.css', el('btn')),
  words('shop: the tag', 'shop-floor.module.css', el('tag'), el('<span')), words('shop: what is said', 'shop-floor.module.css', el('say')), words('stand: the line', 'stand.module.css', el('caption')), words('a sound as words', 'perf.module.css', el('cap')), words('signal', 'signal.module.css', el('signal')), words('signal: a button', 'signal.module.css', el('btn')),
  words('the thing in his hand: an answer', 'objectAction.module.css', el('scene'), el('<button')), words('the thing in his hand: a small answer', 'objectAction.module.css', el('scene'), el('<button', {'data-role': 'minor'})),
  words('meet', CINE, el('cnMeet'), el('<small')), words('chapter: its number', CINE, el('cnChapter'), el('<small')), words('voice over', CINE, el('cnVo'), el('<small')), words('head', CINE, el('cnHead'), el('<small')), words('road', CINE, el('cnRoad'), el('<small')), words('stage', CINE, el('cnStage'), el('<p')),
  words('answer', TALK, el('choice')), words('small answer', TALK, el('choice', {'data-role': 'minor'})), words('aside', TALK, bubble('aside', 'plain'), el('words'), el('<p')),
  ...['talk', 'whisper', 'shout', 'thought', 'radio', 'phone'].flatMap(v => ['plain', 'side', 'hero'].map(i => words(`who says it: ${v}, ${i}`, TALK, bubble(v, i), el('name')))),
]

describe('LIFE · every banner, pop-up, tip and bubble can be read (rule life-screen-language, WCAG 1.4.3)', () => {
  for (const look of PILOTS) {
    it(`${look.club}: the words stand 4.5 to 1 on their own ground, over any street`, () => {
      const low = PIECES.map(([name, f, path]) => [name, worst(f, path, look)] as const).filter(([, r]) => r < 4.5).map(([n, r]) => `${n}: ${r.toFixed(2)}`)
      expect(low).toEqual([])
    })
    it(`${look.club}: the words of a bubble stand 4.5 to 1 on its fill, the loud ones too`, () => {
      const low: string[] = []
      for (const v of ['talk', 'whisper', 'shout', 'thought', 'radio', 'phone']) for (const i of ['plain', 'side', 'hero']) { const vars = varsOf(look), p = [bubble(v, i)]
        for (const k of ['--fill', '--word', '--hard']) vars.set(k, won(DIR + TALK, p, new RegExp(`^${k}$`))!)
        for (const k of ['--word', '--hard']) for (const s of ['#ffffff', '#000000']) { const g = over(colour('var(--fill)', vars), hex(s)), r = ratio(over(colour(`var(${k})`, vars), g), g); if (r < 4.5) low.push(`${v} ${i} ${k}: ${r.toFixed(2)}`) } }
      expect(low).toEqual([])
    })
  }
  it('a banner painted with the brush has a full stroke under its words: the brush is dry in places', () => {
    const masks: string[] = []; sheet(DIR + CARD).walkRules(/^\.banner::before$/, r => r.walkDecls(/mask$/, d => { masks.push(d.value) }))
    expect(masks.length).toBeGreaterThan(0); for (const m of masks) expect(m).toMatch(/linear-gradient/)
  })
  it('a field he types in says its own ground and its own ink (the browser gives it a white ground, the panel cream words)', () => {
    for (const path of [[el('panel'), el('<textarea')], [el('dialog'), el('input')]]) { const f = DIR + 'signal.module.css'; expect(won(f, path, /^background$/)).toBeTruthy(); expect(won(f, path, /^color$/)).toBeTruthy() }
  })
})
