import {readFileSync, writeFileSync} from 'node:fs'

const prefix = 'public/club-kits/zrinjski-mostar/svg/'
const manifest = JSON.parse(readFileSync('content/manual/kit-sash-zrinjski-mostar.json', 'utf8'))
const marks = JSON.parse(readFileSync('content/manual/kit-marks-zrinjski-mostar.json', 'utf8'))
const sponsorShirts = new Map([['kit-2024-25-home','#bd1023'],['fka-k-168611','#bd1023'],['fka-k-274028','#ce1b27'],['fka-k-396094','#b40d20'],['fka-k-396095','#fff'],['w-k-2026-home','#aa0c24']])
const escapeAttr = text => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function fragment(entry, previous) {
  if (entry.style === 'mirror') {
    // The existing sash is in the 340-unit shirt frame. Mirror only that layer.
    return '<g transform="translate(340 0) scale(-1 1)">' + previous + '</g>'
  }
  const main = entry.ink
  const top = '205,48 255,60 218,138 169,138'
  const lower = '147,192 197,192 144,317 92,317'
  const broken = '<polygon points="' + top + '" fill="' + main + '"/><polygon points="' + lower + '" fill="' + main + '"/>'
  if (entry.style === 'broken') return broken
  if (entry.style === 'broken-blocks') {
    return broken + '<path d="M197 70h42l-12 25h-41Zm-65 150h46l-10 23h-45Zm-20 47h45l-10 23h-46Z" fill="#72091c" opacity=".23"/>'
  }
  if (entry.style === 'fine-lines') {
    const lines = Array.from({length: 7}, (_, i) =>
      '<path d="M'+(204+i*6)+' 49l-36 86M'+(148+i*6)+' 191l-54 128" fill="none" stroke="'+main+'" stroke-width="4.3"/>').join('')
    return '<defs><linearGradient id="zs-fade" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".34" stop-color="#fff"/><stop offset=".45" stop-color="#000"/><stop offset=".56" stop-color="#000"/><stop offset=".72" stop-color="#fff"/></linearGradient><mask id="zs-mask"><rect x="0" y="46" width="340" height="273" fill="url(#zs-fade)"/></mask></defs><g mask="url(#zs-mask)">'+lines+'</g>'
  }
  const strips = Array.from({length: 24}, (_, i) => {
    const y = 50+i*12
    return '<path d="M65 '+(y+22)+'L265 '+y+'" stroke="'+main+'" stroke-width="6"/>'
  }).join('')
  const white = entry.style.endsWith('two-tone') ? '<defs><clipPath id="zs-half"><path d="M245 42h35l-54 99h-31zm-77 146h40l-61 139h-27z"/></clipPath></defs><g clip-path="url(#zs-half)">'+strips.replaceAll(main,'#f8f6f0')+'</g>' : ''
  return '<defs><clipPath id="zs-window"><polygon points="'+top+'"/><polygon points="'+lower+'"/></clipPath></defs><g clip-path="url(#zs-window)">'+strips+white+'</g>'
}

function replaceLayer(svg, layer, content) {
  const pattern = /<g\b[^>]*\bdata-layer="([^"]+)"[^>]*>/g
  let begin
  for (const match of svg.matchAll(pattern)) if (match[1] === layer) { begin = match; break }
  if (!begin) throw new Error('Missing layer: ' + layer)
  const start = begin.index + begin[0].length
  const nodes = /<\/?g(?:\s[^>]*|)>/g
  nodes.lastIndex = start
  let depth = 1
  for (let hit; (hit = nodes.exec(svg)); ) {
    depth += hit[0].startsWith('</') ? -1 : 1
    if (depth === 0) return svg.slice(0,start) + content(svg.slice(start,hit.index)) + svg.slice(hit.index)
  }
  throw new Error('Unclosed layer: ' + layer)
}

// Leave untouched all layers that do not have reviewed evidence for this kit id.
export function applyVerifiedSash(svg, entry) {
  if (!entry || svg.includes('data-sash-front=')) return svg
  return replaceLayer(svg, 'shirt-design', old => fragment(entry, old))
    .replace('<svg ', '<svg data-sash-front="'+entry.front+'" data-sash-source="'+escapeAttr(entry.source)+'" ')
}

function renderMark(mark, x, y, width, colour) {
  return '<path data-mark-evidence="'+escapeAttr(marks.evidence)+'" transform="translate('+x+' '+y+') scale('+(width/mark.width)+')" fill="'+colour+'" d="'+mark.path+'"/>'
}

export function correctZrinjskiSash(club, id, svg) {
  if (club !== 'zrinjski-mostar') return svg
  let out = applyVerifiedSash(svg, manifest[id])
  const sponsor = sponsorShirts.get(id)
  if (sponsor && !out.includes('data-zrinjski-chest-marks=')) {
    out = replaceLayer(out, 'sponsor', () => renderMark(marks.sponsor, 130, 143, 81, sponsor))
    out = replaceLayer(out, 'manufacturer', () => renderMark(marks.maker, 113, 92, 21, sponsor))
    out = out.replace('<svg ', '<svg data-zrinjski-chest-marks="reference-trace" ')
  }
  return out
}

if (process.argv.includes('--apply')) {
  for (const id of Object.keys(manifest)) {
    const file = prefix + id + '.svg'
    const old = readFileSync(file, 'utf8'), next = correctZrinjskiSash('zrinjski-mostar', id, old)
    if (next !== old) writeFileSync(file, next)
  }
  console.log(Object.keys(manifest).length + ' referenced sash corrections')
}
