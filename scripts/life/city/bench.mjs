/**
 * LIFE · the city bench: pictures and weight of a real district in seconds, not a 45-minute CI build.
 * Bundles scripts/life/city/bench/entry.ts with esbuild (the game's own dressDistrict), serves public/ on a local port,
 * opens headless Chromium (SwiftShader), and for every viewpoint writes a JPEG plus draw calls, triangles and the CPU cost of submitting a frame
 * (firstMs includes shader compiles).
 *
 *   npm run life:city-bench                                   # both pilot cities, day, high
 *   BENCH_VIEWS=route,over npm run life:city-bench           # only the walk and the look over the district
 *   BENCH_CLUBS=panathinaikos BENCH_NIGHT=1 BENCH_LITE=1 npm run life:city-bench
 *   BENCH_OUT=/tmp/bench BENCH_YEAR=1990 BENCH_SIZE=390x844 BENCH_CHROME=/path/to/chrome ...
 *
 * Output: $BENCH_OUT/<club>/<nn>-<view>.jpg, $BENCH_OUT/report.json. Software GL: the numbers compare one commit with
 * another on the same machine; they are not a phone's frame rate (rule life-master-bible §5).
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs'
import path from 'node:path'

function pathFor(d){
 const home=d.rooms.find(r=>r.id==='home').door, gate=d.rooms.find(r=>r.id==='ground').door
 const nodes=[], ids=new Map()
 function node(p){
   const key=p.x+','+p.z
   if(!ids.has(key)){ids.set(key,nodes.length);nodes.push({...p,links:[],dist:Infinity,prev:-1})}
   return ids.get(key)
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 for(const s of d.streets){
   let last=-1
   for(const p of s.p){
     const n=node(p)
     if(last>=0){const a=nodes[last],b=nodes[n],m=Math.ceil(distance(a,b)/4)
          let tail=last
          for(let t=1;t<=m;t++){
            const mid=t===m?n:node({x:a.x+(b.x-a.x)*t/m,z:a.z+(b.z-a.z)*t/m})
            nodes[tail].links.push(mid);nodes[mid].links.push(tail);tail=mid
          }}
     last=n
   }
 }
 const grid=new Map()
 for(let i=0;i<nodes.length;i++){
   const p=nodes[i],x=Math.floor(p.x/7),z=Math.floor(p.z/7)
   for(let j=x-1;j<=x+1;j++)for(let k=z-1;k<=z+1;k++)for(const n of grid.get(j+','+k)||[]){
     if(distance(p,nodes[n])<5.5){p.links.push(n);nodes[n].links.push(i)}
   }
   const key=x+','+z
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(i)
 }
 const near=(p)=>nodes.reduce((k,n,i)=>distance(n,p)<distance(nodes[k],p)?i:k,0)
 const start=near(home)
 nodes[start].dist=0
 const queue=new Set([start])
 while(queue.size){
   let i=-1
   for(const n of queue)if(i<0||nodes[n].dist<nodes[i].dist)i=n
   queue.delete(i)
   const a=nodes[i]
   for(const j of a.links){
     const b=nodes[j],cost=a.dist+distance(a,b)
     if(cost<b.dist){b.dist=cost;b.prev=i;queue.add(j)}
   }
 }
 const target={x:gate.x,z:gate.z+10}
 let finish=-1,score=Infinity
 for(let i=0;i<nodes.length;i++){
   const n=nodes[i],s=distance(n,target)+Math.max(0,gate.z-n.z)*3
   if(isFinite(n.dist)&&s<score){score=s;finish=i}
 }
 const points=[]
 for(let i=finish;i>=0;i=nodes[i].prev)points.unshift({x:nodes[i].x,z:nodes[i].z})
 if(score>35)throw new Error("No road connection to stadium")
 return [home,...points.filter(p=>distance(p,gate)>11),target,gate,{x:gate.x,z:gate.z-31}]
}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..')
const out = process.env.BENCH_OUT || '/tmp/life-city-bench'
const clubs = (process.env.BENCH_CLUBS || 'hapoel-tel-aviv,panathinaikos').split(',')
const [w, h] = (process.env.BENCH_SIZE || '960x600').split('x').map(Number)
const night = process.env.BENCH_NIGHT === '1', lite = process.env.BENCH_LITE === '1'
const year = Number(process.env.BENCH_YEAR || 1995)
const only = (process.env.BENCH_VIEWS || '').split(',').filter(Boolean) // e.g. route,over,door-kiosk
const TOWN = {'hapoel-tel-aviv': 'tlv', panathinaikos: 'ath'}
const t0 = Date.now()
mkdirSync(out, {recursive: true})

const stub = {name: 'stub', setup(b) {
  b.onResolve({filter: /^server-only$/}, () => ({path: 'server-only', namespace: 'stub'}))
  b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: 'export {}', loader: 'js'}))
}}
const bundle = await build({entryPoints: [path.join(root, 'scripts/life/city/bench/entry.ts')], bundle: true, write: false, format: 'iife',
  platform: 'browser', target: 'es2020', alias: {'@': root}, plugins: [stub], logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'}, banner: {js: 'var process={env:{}};'}})
const js = bundle.outputFiles[0].text
const html = `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}canvas{display:block}</style><body><script>${js}</script>`

const MIME = {'.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg'}
const server = createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (u === '/') { res.writeHead(200, {'content-type': 'text/html'}); return res.end(html) }
  const f = path.join(root, 'public', path.normalize(u).replace(/^(\.\.[/\\])+/, ''))
  if (!f.startsWith(path.join(root, 'public')) || !existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}); res.end(readFileSync(f))
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const base = `http://127.0.0.1:${server.address().port}/`

const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
const report = {commit: process.env.GITHUB_SHA || null, size: `${w}x${h}`, night, lite, year, gl: 'swiftshader', clubs: {}}
try {
  for (const club of clubs) {
    const id = JSON.parse(readFileSync(path.join(root, 'club-packs', club, 'identity.json'), 'utf8'))
    const policy = id.colorPolicy?.legacyRules ?? [], rivals = id.colorPolicy?.rivalForbiddenColors ?? id.rivalForbiddenColors ?? []
    const page = await browser.newPage({viewport: {width: w, height: h}})
    const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 300)))
    await page.goto(base, {waitUntil: 'load'})
    if (!await page.evaluate(() => !!window.__bench)) throw new Error('bench did not load: ' + errors.join(' | '))
    const walk=pathFor(JSON.parse(readFileSync(path.join(root,'public/life/city',club+'.json'),'utf8')))
    const info = await page.evaluate(o => window.__bench.run(o), {walk, club, town: TOWN[club] || 'other', year, night, lite, w, h, policy, rivals})
    const dir = path.join(out, club); mkdirSync(dir, {recursive: true})
    const views = []
    for (let i = 0; i < info.views.length; i++) {
      if (only.length && !only.some(k => info.views[i].startsWith(k))) continue
      const v = await page.evaluate(k => window.__bench.shot(k), i)
      const file = `${String(i).padStart(2, '0')}-${v.view}.jpg`
      const frame=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.86).split(',')[1])
      writeFileSync(path.join(dir,file),Buffer.from(frame,'base64'))
      views.push({file, ...v.stats, view: v.view})
    }
    const calls = views.map(v => v.calls).sort((a, b) => a - b), tris = views.map(v => v.triangles).sort((a, b) => a - b)
    report.clubs[club] = {buildMs: info.build, buildings: info.buildings, streets: info.streets, wide: info.wide ?? null, errors,
      maxCalls: calls.at(-1), medianCalls: calls[calls.length >> 1], maxTriangles: tris.at(-1), views}
    console.log(`${club}: build ${info.build} ms · ${views.length} views · calls ≤ ${calls.at(-1)} · tris ≤ ${tris.at(-1)} · errors ${errors.length}`)
    await page.close()
  }
} finally { await browser.close(); server.close() }
report.seconds = Math.round((Date.now() - t0) / 1000)
writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
console.log(`done in ${report.seconds} s → ${out}`)
if (Object.values(report.clubs).some(c => c.errors.length)) process.exitCode = 1
