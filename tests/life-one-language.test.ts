import {readdirSync, readFileSync} from 'node:fs'
import postcss, {type Container, type Declaration, type Rule} from 'postcss'
import {describe, expect, it} from 'vitest'

/**
 * LIFE speaks one graphic language (rule life-one-language). Every size, weight, line, corner, shadow and motion of the game
 * is one of the few named on `.lgRoot` (hood.module.css). This test reads every stylesheet and every inline style of the game
 * and fails on a value written by hand, so the look cannot drift back one screen at a time. What is a drawing and not
 * interface (a shirt, a radio, a ticket on a cork board) is named in PICTURE with its reason; what is still owed is counted in
 * LEFT, and the count is exact: a new literal fails, and so does a repaired one until its number is lowered here.
 */
const ROOT = 'components/clubs/life/', HOME = 'hood/hood.module.css'
const all = (readdirSync(ROOT, {recursive: true}) as string[]).map(f => f.replaceAll('\\', '/')).sort()
const sheets = all.filter(f => f.endsWith('.css')), screens = all.filter(f => f.endsWith('.tsx'))
const read = (f: string) => readFileSync(ROOT + f, 'utf8')
const parsed = new Map(sheets.map(f => [f, postcss.parse(read(f))]))

/** a drawing keeps its own numbers: [file, the selector or the inline style, why] */
const PICTURE: readonly [string, RegExp, string][] = [
  ['hood/citymap.module.css', /\.(districtLabel|node text|quarter text|mark text)/, 'words drawn in the map’s own units'],
  ['hood/map.module.css', /^\.\w*(Label|Text)\b|\btext\b|^\.(streetName|gGateNo)$/, 'words drawn in the map’s own units'],
  ['hood/Cafe.module.css', /^\.(tv|slate|light|crt)\b/, 'what the café’s own screens and slate show, sized by the picture'],
  ['hood/Cafe.module.css', /^\.thing\[data-thing=manager\] (strong|small)$/, 'the painted board on the counter’s front, sized by the picture'],
  ['hood/Cafe.module.css', /\.(buzz|string|stubs li|map)\b/, 'the buzzer, the cuttings’ string, the pins and the map on the cork'],
  ['hood/ClubBreak.module.css', /^\.(tiles span|rack|caseFile|face|field|sheet|radio)\b/, 'the shirt rail, the case file, the pitch, the team sheet and the radio'],
  ['hood/shop-floor.module.css', /^\.glass$/, 'the mirror’s frame and the dark around it'],
  ['hood/acts/GlassShell.module.css', /^\.count span$/, '3 · 2 · 1 fills the glass'],
  ['hood/acts3d/acts3d.module.css', /^\.(count|splash span|level)$/, 'a count and a shout that fill the glass, and the arch of the lean'],
  ['hood/paper/paper.module.css', /^\.(photo|say|pen|year|print|title)$/, 'a paper film: prints, typed strips and years lie on one sheet the camera flies over, so they are sized in the sheet’s own unit (--u)'],
  ['hood/hood.module.css', /:focus-visible$/, 'the ring that keeps the focus readable on any picture'],
  ['hood/hood.module.css', /^(\.lgFound|\.lgDial span|0%|50%|100%)$/, 'light: what was found glows, the lamp behind the dial, the breathing stick'],
  ['hood/card/card.module.css', /^\.toast\[data-tone='up'\]$/, 'light: a gain glows in the club’s colour'],
  ['hood/hud.module.css', /^(\.mapBtn|\.act\[|0%$|70%$|100%$)/, 'the round map’s rim, and light: an action that is on, a call'],
  ['hood/packet.module.css', /^\.(num|years)$/, 'the envelope’s print: numerals drawn in the envelope’s own units'],
  ['hood/birth.module.css', /^\.title\[data-as='(huge|year|line|top|centre)'\]$/, 'the opening film’s titles: lettering that is part of the picture, sized by the picture'],
  ['hood/talk.module.css', /\bp$/, 'a voice’s loudness is a multiple of the bubble’s own size (--say, --big), itself a token'],
]
/** what is still owed. Exact: lower the number with every repair, delete the line at none. Never raise it.
    The map and the bus were being rebuilt while the scale was laid, and the photo's two buttons live in the host. */
const LEFT: Readonly<Record<string, number>> = {'hood/HoodHost.tsx': 2}
/** `!important` has one honest use, stillness (reduced motion); and this one, over a place the frame loop writes on the element */
const MUST: Readonly<Record<string, number>> = {'hood/hud.module.css': 1, 'hood/map.module.css': 8}

/* ── what a value may be ── */
const split = (s: string, by: RegExp): string[] => { const o: string[] = []; let d = 0, at = 0; for (let i = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')') d--; else if (d === 0 && by.test(s[i]!)) { o.push(s.slice(at, i)); at = i + 1 } } o.push(s.slice(at)); return o.map(x => x.trim()).filter(Boolean) }
/** the two ways out: a thing that leaves gathers speed, which no arriving curve does */
const EXIT = /cubic-bezier\((\.4, 0, \.7, 1|\.5, 0, \.75, 0)\)/g
const size = (v: string) => /^(inherit|0|[\d.]+em|var\(--(fs|t)-[\w-]+\)|calc\(var\(--(fs|t)-[\w-]+\) \* [^)]*\)?[^)]*\))$/.test(v)
const weight = (v: string) => /^(inherit|var\(--fw-\w+\))$/.test(v)
const line = (v: string) => /^(inherit|0|1|var\(--lh-\d\))$/.test(v)
const corner = (v: string) => split(v, /[\s/]/).every(x => /^(0|50%|inherit|var\(--(r-(\d|pill)|lg-panel-r)\))$/.test(x))
/** (the city map is an inked plan: its plates stand on a hard edge of the plan's own ink) */
const shade = (v: string) => split(v, /,/).every(x => /^(none|inherit|var\(--(sh-\w+|lg-panel-shadow)\)|inset\b.*|0 [34]px 0 var\(--m-ink\))$/.test(x))
const motion = (v: string) => !/(?<![\w-])\d*\.?\d+m?s\b/.test(v.replace(/(?<![\w.-])0m?s\b/g, '')) && !/cubic-bezier/.test(v.replace(EXIT, ''))
const font = (v: string) => { if (/^(inherit|none)$/.test(v)) return true
  const at = split(v, /\s/).filter(x => !/^(monospace|ui-monospace,?|inherit|var\(--(lg-(head|body)|wc-head|font-courier)\),?)$/.test(x)), [w, s, ...rest] = at; if (!w || !s || rest.length) return false
  const [z, l] = split(s, /\//); return weight(w) && size(z!) && (!l || line(l)) }
const OK: Readonly<Record<string, (v: string) => boolean>> = {
  'font-size': size, 'font-weight': weight, 'line-height': line, font, 'box-shadow': shade, transition: motion, 'transition-duration': motion,
  'letter-spacing': v => /^(0|inherit|var\(--ls-(label|tight)\))$/.test(v), 'font-style': v => !/italic|oblique/.test(v), 'text-align': v => !/^(left|right)$/.test(v),
}
const literal = (prop: string, v: string): boolean => {
  if (/^border(-\w+-\w+)?-radius$/.test(prop)) return !corner(v)
  if (/^(border|margin|padding)-(left|right)(-\w+)?$/.test(prop)) return true
  if (OK[prop]) return !OK[prop]!(v)
  return /cubic-bezier/.test(v.replace(EXIT, ''))
}
const owner = (d: Declaration): string => (d.parent as Rule).selector ?? ''
const drawn = (f: string, at: string) => PICTURE.some(([p, r]) => p === f && split(at, /,/).some(s => r.test(s)))
const named = (f: string, d: Declaration) => f === HOME && owner(d) === '.lgRoot' && d.prop.startsWith('--')

/** every value written by hand in a sheet, as `line selector { prop: value }` */
const byHand = (f: string): string[] => { const bad: string[] = []
  parsed.get(f)!.walkDecls(d => { if (named(f, d) || drawn(f, owner(d))) return
    if (d.important && /duration/.test(d.prop)) return // (stillness is written as no time at all)
    if (literal(d.prop, d.value)) bad.push(`${d.source!.start!.line} ${owner(d)} { ${d.prop}: ${d.value} }`) })
  return bad }
/** the same, in a screen's inline styles */
const PROP: Readonly<Record<string, string>> = {fontSize: 'font-size', fontWeight: 'font-weight', lineHeight: 'line-height', letterSpacing: 'letter-spacing', font: 'font', borderRadius: 'border-radius', boxShadow: 'box-shadow', transition: 'transition', fontStyle: 'font-style', textAlign: 'text-align', marginLeft: 'margin-left', marginRight: 'margin-right', paddingLeft: 'padding-left', paddingRight: 'padding-right'}
const inline = (f: string): string[] => [...read(f).matchAll(/style=\{\{([^}]*)\}/g)].flatMap(m => [...m[1]!.matchAll(/(\w+): *('[^']*'|[\d.]+)/g)].flatMap(([, k, v]) => (PROP[k!] && literal(PROP[k!]!, v!.replaceAll("'", '')) ? [`${k}: ${v}`] : [])))

describe('LIFE · one graphic language (rule life-one-language)', () => {
  it('the scale is these names and no more', () => {
    const names: string[] = []; parsed.get(HOME)!.walkRules('.lgRoot', r => r.each(n => { if (n.type === 'decl' && n.prop.startsWith('--')) names.push(n.prop) }))
    const of = (p: string) => names.filter(n => n.startsWith(p)).map(n => n.slice(p.length))
    expect(of('--fs-')).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', 'line', 'h2', 'h1', 'poster'])
    expect(of('--lh-')).toEqual(['1', '2', '3', '4']); expect(of('--fw-')).toEqual(['head', 'body', 'strong']); expect(of('--ls-')).toEqual(['label', 'tight'])
    expect(of('--r-')).toEqual(['1', '2', '3', '4', '5', 'pill']); expect(of('--sh-')).toEqual(['panel', 'lift', 'paper', 'ring'])
    expect(of('--m-')).toEqual(['press', 'state', 'move', 'slow']); expect(of('--e-')).toEqual(['out', 'spring'])
  })
  it('nothing is set by hand: a size, a weight, a line, a corner, a shadow and a motion come from the scale', () => {
    const over: string[] = [], got: Record<string, number> = {}
    for (const f of [...sheets, ...screens]) { const bad = f.endsWith('.css') ? byHand(f) : inline(f); if (bad.length) got[f] = bad.length; if (bad.length > (LEFT[f] ?? 0)) over.push(...bad.map(b => `${f}:${b}`)) }
    expect(over).toEqual([]) // take the nearest name of the scale; a drawing goes into PICTURE with its reason
    expect(got).toEqual(LEFT) // repaired some: lower the number in LEFT
  })
  it('no exception outlives its reason: every drawing named above still keeps a number of its own', () => {
    const idle = PICTURE.filter(([f, r]) => { let n = 0; parsed.get(f)!.walkDecls(d => { if (literal(d.prop, d.value) && split(owner(d), /,/).some(s => r.test(s))) n++ }); return !n }).map(([f, r]) => `${f} ${r}`)
    expect(idle).toEqual([])
  })
  it('the scale is named in one place: no sheet makes a size, a corner or a curve of its own', () => {
    const bad: string[] = []
    for (const f of sheets) parsed.get(f)!.walkDecls(/^--(fs|fw|lh|ls|r|sh|m|e|t)-/, d => { if (named(f, d)) return
      // two private families: the HUD's sizes are the scale times his text size, the map's ink and paper are colours
      if (f === 'hood/hud.module.css' && /^calc\(var\(--fs-\d+\) \* var\(--u\)\)$/.test(d.value)) return
      if (f === 'hood/map.module.css' && /^--m-/.test(d.prop)) return
      bad.push(`${f} ${d.prop}`) })
    expect(bad).toEqual([])
  })
  it('every name a sheet asks for exists', () => {
    /* a screen may hand a name in on the element */ const asked = new Set(screens.flatMap(f => [...read(f).matchAll(/'(--[\w-]+)'/g)].map(m => m[1]!)))
    const known = new Set<string>(); for (const r of parsed.values()) r.walkDecls(/^--/, d => { known.add(d.prop) })
    const bad: string[] = []
    for (const f of sheets) for (const m of read(f).matchAll(/var\((--(?:fs|fw|lh|ls|r|sh|m|e|t|s)-[\w-]+)/g)) if (!known.has(m[1]!) && !asked.has(m[1]!)) bad.push(`${f} ${m[1]}`)
    for (const [f, r] of parsed) r.walkDecls(/^--/, d => { if (d.value.trim() === `var(${d.prop})`) bad.push(`${f} ${d.prop} is itself`) })
    expect(bad).toEqual([])
  })
  it('a movement has one meaning in a sheet', () => {
    const bad: string[] = []
    for (const [f, r] of parsed) { const seen = new Set<string>(); r.walkAtRules('keyframes', k => { if (seen.has(k.params)) bad.push(`${f} ${k.params}`); seen.add(k.params) }) }
    expect(bad).toEqual([])
  })
  it('!important is for stillness only', () => {
    const got: Record<string, number> = {}
    const still = (n: Container): boolean => (n.type === 'atrule' && /prefers-reduced-motion/.test((n as unknown as {params: string}).params)) || (n.type === 'rule' && /data-reduced/.test((n as Rule).selector)) || (!!n.parent && n.parent.type !== 'document' && still(n.parent as Container))
    for (const [f, r] of parsed) r.walkDecls(d => { if (d.important && !still(d.parent as Container)) got[f] = (got[f] ?? 0) + 1 })
    expect(got).toEqual(MUST)
  })
  it('every game wears the one shell, and brings no slider and no row of its own', () => {
    for (const f of ['SprayWall.tsx', 'ActCard.tsx', 'acts3d/ActWorld.tsx']) { const src = readFileSync(`components/clubs/life/hood/${f}`, 'utf8'); expect(src, f).toMatch(/GlassShell/); expect(src, f).not.toMatch(/type="range"|<select/) }
  })
  it('a button is a whole finger: 48px, or a field round it that is', () => {
    const bad: string[] = []
    for (const [f, r] of parsed) { const base = f.split('/').pop()!, on = new Set<string>()
      for (const t of screens) { const s = read(t); const as = s.match(new RegExp(`import (\\w+) from '[^']*/${base.replaceAll('.', '\\.')}'`))?.[1]; if (!as) continue
        for (const m of s.matchAll(/<(?:button|a|summary)\b[^>]*?className=\{([^}]*)/g)) for (const c of m[1]!.matchAll(new RegExp(`\\b${as}\\.(\\w+)`, 'g'))) on.add(c[1]!) }
      const last = (s: string) => split(s, /[\s>+~]/).at(-1)!, is = (s: string) => /^button\b/.test(last(s)) || [...last(s).matchAll(/\.([\w-]+)/g)].some(m => on.has(m[1]!)), padded = new Set<string>()
      r.walkRules(x => { if (x.nodes.some(n => n.type === 'decl' && n.prop === 'inset' || n.type === 'decl' && n.prop === 'inset-block')) for (const s of split(x.selector, /,/)) if (/::(before|after)$/.test(s)) for (const m of last(s).matchAll(/\.([\w-]+)/g)) padded.add(m[1]!) })
      r.walkDecls(/^(min-)?(block-size|height)$/, d => { const v = d.value.match(/^([\d.]+)px$/)?.[1]; if (!v || +v >= 48) return
        for (const s of split(owner(d), /,/)) if (!/::/.test(s) && is(s) && ![...last(s).matchAll(/\.([\w-]+)/g)].some(m => padded.has(m[1]!))) bad.push(`${f}:${d.source!.start!.line} ${s} ${v}px`) }) }
    expect(bad).toEqual([])
  })
})
