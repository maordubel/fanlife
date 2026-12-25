/* LIFE · the paper films: stills of any second of any film, from the stand /qa/life-world?paper=, laid out as one sheet.
   node scripts/life/paper/sheet.cjs <out.jpg> [films, comma] [seconds between stills] [width x height] [query]
   A sheet every 0.6 s shows the beats; every 0.05 s of one second shows a camera move frame by frame. */
const {chromium} = require('playwright')
const [out, films = '', step = '0.7', size = '390x844', extra = '', from = '0', till = '99'] = process.argv.slice(2)
const base = process.env.BASE ?? 'http://127.0.0.1:3261'
;(async () => {
  const [w, h] = size.split('x').map(Number), b = await chromium.launch({executablePath: process.env.CHROMIUM ?? '/opt/pw-browsers/chromium'}), p = await b.newPage({viewport: {width: w, height: h}, deviceScaleFactor: 1}), rows = []
  p.on('pageerror', e => console.log('page error', String(e).slice(0, 300)))
  for (const f of films.split(',')) {
    await p.goto(`${base}/qa/life-world?paper=${f}&t=0${extra}`, {waitUntil: 'load', timeout: 100000}); await p.waitForSelector('[data-life="hood-paper"]', {timeout: 60000}); await p.waitForTimeout(700)
    const len = await p.evaluate(() => window.__paper.len), row = []
    for (let t = +from; t < Math.min(len, +till); t += +step) { await p.evaluate(n => { window.__paper.seek(n) }, t); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); row.push([t, (await p.screenshot({type: 'jpeg', quality: 70})).toString('base64')]) }
    rows.push([f, len, row]); console.log(f, len.toFixed(2), row.length)
  }
  const cell = Math.round(+(process.env.CELL ?? 180)), q = await b.newPage({viewport: {width: 1900, height: 600}})
  await q.setContent(`<body style="margin:0;background:#222;color:#fff;font:11px monospace">${rows.map(([f, len, row]) => `<div>${f} ${len.toFixed(1)}s</div><div style="display:flex;flex-wrap:wrap;gap:3px">${row.map(([t, d]) => `<div><img src="data:image/jpeg;base64,${d}" width="${cell}"><br>${t.toFixed(2)}</div>`).join('')}</div>`).join('')}`)
  await q.screenshot({path: out, fullPage: true, type: 'jpeg', quality: 82}); await b.close()
})()
