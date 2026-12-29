import {describe,expect,it} from 'vitest'
import {existsSync,readFileSync} from 'node:fs'
import {LOGO_MAP} from '@/ecosystem/crests/index.mjs'
import {universeCrest} from '@/lib/crests/universe'

describe('Cloud Run bundle (12.11.2026)',()=>{
 const wf=readFileSync('.github/workflows/deploy-cloudrun.yml','utf8')
 it('copies public/ INTO the standalone public folder — `cp -a public $B/public` made public/public and the logo, plates, fonts and ads 404ed',()=>{
  expect(wf).toContain('cp -a public/. $B/public/')
  expect(wf).not.toMatch(/cp -a public \$B\/public\s*$/m)
 })
 it('builds the browser bundle with the public Supabase key, or the site falls back to the device-only preview',()=>{
  expect(wf).toMatch(/NEXT_PUBLIC_SUPABASE_ANON_KEY: \$\{\{ vars\.NEXT_PUBLIC_SUPABASE_ANON_KEY \|\| 'eyJ/)
 })
 it('the deploy builds with the memory CI proves the build with: 6 GB ran out in the type check, after CI had passed at 9 (25.12.2026)',()=>{
  const heap=(f:string)=>[...readFileSync(f,'utf8').matchAll(/max-old-space-size=(\d+)/g)].map(m=>Number(m[1]))
  const ci=Math.max(...heap('.github/workflows/ci.yml'))
  for(const f of ['.github/workflows/deploy-cloudrun.yml','Dockerfile'])expect(Math.max(...heap(f)),f).toBeGreaterThanOrEqual(ci)
 })
})

describe('Google Cloud stays on the free tier (24.12.2026, rule cloud-free-tier)',()=>{
 const flows=['deploy-cloudrun','deploy-apps'].map(n=>readFileSync(`.github/workflows/${n}.yml`,'utf8'))
 it('nothing is pushed to Google before the scanning check, and a deploy cleans up after itself or is red',()=>{
  for(const f of flows){
   const guard=f.indexOf('free-tier.sh guard'),push=f.indexOf('docker push'),prune=f.indexOf('free-tier.sh prune')
   expect(guard).toBeGreaterThan(0);expect(push).toBeGreaterThan(guard);expect(prune).toBeGreaterThan(push)
   expect(f).not.toContain('continue-on-error')
   expect(f).toContain('--min-instances 0')
  }
 })
 it('a merge does not deploy by itself',()=>{expect(flows[0]).not.toMatch(/^ {2}push:/m)})
})

describe('a page of an older build keeps its files (scripts/cloudrun/keep-static.mjs, 24.12.2026)',()=>{
 const DAY=86400_000
 const setup=async()=>{
  const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path')
  const {keepStatic,KEEP_MS}=await import('../scripts/cloudrun/keep-static.mjs')
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'kept-')),kept=path.join(root,'kept')
  let n=0
  // one deploy: a new container with its own files, then the older ones laid beside them
  const deploy=(files:Record<string,string>,now:number,cap?:number)=>{
   const dir=path.join(root,`build-${n++}`)
   for(const [f,b] of Object.entries(files)){fs.mkdirSync(path.dirname(path.join(dir,f)),{recursive:true});fs.writeFileSync(path.join(dir,f),b)}
   const report=keepStatic(dir,kept,now,cap)
   return {report,read:(f:string)=>{try{return fs.readFileSync(path.join(dir,f),'utf8')}catch{return null}}}
  }
  return {deploy,KEEP_MS}
 }
 it('the new container holds the replaced build\'s stylesheet, and names it for the check on production',async()=>{
  const {deploy}=await setup()
  expect(deploy({'css/old.css':'OLD','chunks/same.js':'S'},0).report.probe).toBe('')
  const b=deploy({'css/new.css':'NEW','chunks/same.js':'S'},DAY)
  expect(b.read('css/old.css')).toBe('OLD');expect(b.read('css/new.css')).toBe('NEW')
  expect(b.report).toMatchObject({build:2,added:1,probe:'css/old.css'})
 })
 it('the days are counted from when a build stopped being live, and outlast the edge copy',async()=>{
  const {deploy,KEEP_MS}=await setup()
  const {EDGE_KEEP_S}=await import('../deploy/space/worker.js')
  expect(KEEP_MS).toBeGreaterThan(EDGE_KEEP_S*1000)
  deploy({'css/a.css':'A'},0)
  // live for thirty days, replaced on day 30
  expect(deploy({'css/b.css':'B'},30*DAY).read('css/a.css')).toBe('A')
  expect(deploy({'css/c.css':'C'},37*DAY).read('css/a.css')).toBe('A')
  const late=deploy({'css/d.css':'D'},39*DAY)
  expect(late.read('css/a.css')).toBeNull();expect(late.read('css/c.css')).toBe('C')
 })
 it('this build\'s own file always wins over a kept one of the same name',async()=>{
  const {deploy}=await setup()
  deploy({'chunks/x.js':'1'},0)
  expect(deploy({'chunks/x.js':'2'},DAY).read('chunks/x.js')).toBe('2')
 })
 it('past the size limit the stylesheets stay first, then the newest build; the desk\'s own files are not carried',async()=>{
  const {deploy}=await setup()
  deploy({'css/a.css':'AAAA','chunks/a.js':'aaaa','chunks/app/master/admin/page-1.js':'M'},0)
  deploy({'css/b.css':'BBBB','chunks/b.js':'bbbb'},DAY)
  const c=deploy({'css/c.css':'C'},2*DAY,12)
  expect(['css/a.css','css/b.css','chunks/b.js'].map(c.read)).toEqual(['AAAA','BBBB','bbbb'])
  expect(c.read('chunks/a.js')).toBeNull();expect(c.read('chunks/app/master/admin/page-1.js')).toBeNull()
  expect(c.report).toMatchObject({added:3,bytes:12,probe:'css/b.css'})
 })
 it('the deploy lays them in the bundle, keeps them once live and checks one on production',()=>{
  const wf=readFileSync('.github/workflows/deploy-cloudrun.yml','utf8')
  const at=(s:string)=>{const i=wf.indexOf(s);expect(i,s).toBeGreaterThan(-1);return i}
  expect(at('actions/cache/restore@v4')).toBeLessThan(at('node scripts/cloudrun/keep-static.mjs $B/.next/static .kept-static'))
  expect(at('gcloud run deploy')).toBeLessThan(at("if: always() && steps.deploy.outcome == 'success'"))
  at('steps.bundle.outputs.probe')
 })
})

describe('the universe crests are served from FAN LIFE',()=>{
 it('every slug in the library has its file in public/universe-crests',()=>{
  const missing=[...new Set(Object.values(LOGO_MAP))].filter(s=>!existsSync(`public/universe-crests/${s}.png`))
  expect(missing).toEqual([])
 })
 it('resolves a name to the local path, and an unknown name to null',()=>{
  expect(universeCrest('Celtic FC')).toBe('/universe-crests/celtic-fc.png')
  expect(universeCrest('Nobody United of Nowhere')).toBeNull()
 })
})

describe('the Cloud Run front door (deploy/space/proxy.mjs)',()=>{
 const run=async(path:string,status:number,headers:Record<string,string>={})=>{
  const {fix}=await import('../deploy/space/proxy.mjs')
  return fix({method:'GET',url:path,headers},status,{'cache-control':'public, max-age=2592000'}) as Record<string,string|string[]|undefined>
 }
 it('never lets a missing file be cached',async()=>{
  expect((await run('/fonts/a.woff2',404))['cache-control']).toBe('no-store')
  expect((await run('/fonts/a.woff2',200))['cache-control']).toContain('max-age')
 })
 it('clears a returning browser\'s cache once, on a page, and never again',async()=>{
  const first=await run('/',200,{accept:'text/html'})
  expect(first['clear-site-data']).toBe('"cache"')
  expect(String(first['set-cookie'])).toContain('fl_cache_20261112=1')
  expect((await run('/',200,{accept:'text/html',cookie:'fl_cache_20261112=1'}))['clear-site-data']).toBeUndefined()
  expect((await run('/brand/x.png',200,{accept:'image/*'}))['clear-site-data']).toBeUndefined()
 })
})

describe('the Cloudflare Worker routes each app to its own Cloud Run service',()=>{
 it('fanlife and its club subdomains stay on fanlife; <name>.dubelteam.com goes to the service <name>',async()=>{
  const {originFor}=await import('../deploy/space/worker.js')
  expect(originFor('fanlife.dubelteam.com')).toBeNull()
  expect(originFor('celtic.fanlife.dubelteam.com')).toBeNull()
  expect(originFor('theworker.dubelteam.com')).toBe('https://theworker-1041793148354.europe-west1.run.app')
  expect(originFor('fuckyou.dubelteam.com')).toBe('https://fuckyou-1041793148354.europe-west1.run.app')
  expect(originFor('dubelteam.com')).toBe('https://dubelteam-1041793148354.europe-west1.run.app')
  expect(originFor('www.dubelteam.com')).toBe('https://dubelteam-1041793148354.europe-west1.run.app')
  expect(originFor('evil.example.com')).toBeNull()
 })
})

describe('the static server for the Dubel Team sites (deploy/static/server.mjs)',()=>{
 const setup=async(cfg:object,files:Record<string,string>)=>{
  const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path')
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'site-'))
  fs.writeFileSync(path.join(dir,'site.json'),JSON.stringify(cfg))
  for(const [f,b] of Object.entries(files)){fs.mkdirSync(path.dirname(path.join(dir,'site',f)),{recursive:true});fs.writeFileSync(path.join(dir,'site',f),b)}
  const {load,makeServer}=await import('../deploy/static/server.mjs')
  const srv=makeServer(load(dir));await new Promise<void>(r=>srv.listen(0,'127.0.0.1',()=>r()))
  const port=(srv.address() as {port:number}).port
  return {get:(p:string,init?:RequestInit)=>fetch(`http://127.0.0.1:${port}${p}`,init),close:()=>srv.close(),dir}
 }
 it('serves files, clean URLs and the single-page fallback, and never leaves the folder',async()=>{
  const s=await setup({root:'site',spa:true,rewrites:[{source:'^/admin/?$',destination:'/admin.html'}]},{'index.html':'INDEX','admin.html':'ADMIN','assets/a-1234abcd.js':'JS','about.html':'ABOUT'})
  try{
   expect(await (await s.get('/')).text()).toBe('INDEX')
   expect(await (await s.get('/admin')).text()).toBe('ADMIN')
   expect(await (await s.get('/about')).text()).toBe('ABOUT')
   expect(await (await s.get('/deep/route')).text()).toBe('INDEX')
   const js=await s.get('/assets/a-1234abcd.js');expect(js.headers.get('cache-control')).toContain('immutable')
   expect((await s.get('/missing.png')).status).toBe(404)
   expect(await (await s.get('/%2e%2e/%2e%2e/etc/passwd')).text()).toBe('INDEX')
  }finally{s.close()}
 })
 it('runs a Vercel-style /api handler behind a rewrite with named groups',async()=>{
  const s=await setup({root:'site',spa:true,rewrites:[{source:'^/s/(?<kind>[^/]+)/(?<id>[^/]+)(?:/.*)?$',destination:'/api/share?kind=:kind&id=:id'}],api:{share:'share.mjs'}},{'index.html':'I'})
  const fs=await import('node:fs'),path=await import('node:path')
  fs.writeFileSync(path.join(s.dir,'share.mjs'),"export default (req,res)=>res.status(200).json({k:req.query.kind,i:req.query.id})")
  try{expect(await (await s.get('/s/c/42/my-slug')).json()).toEqual({k:'c',i:'42'})}finally{s.close()}
 })
 it('answers a missing page with the site 404 page when it has one',async()=>{
  const s=await setup({root:'site',spa:false,notFound:'404.html'},{'index.html':'I','404.html':'GONE'})
  try{const r=await s.get('/nope');expect(r.status).toBe(404);expect(await r.text()).toBe('GONE')}finally{s.close()}
 })
 it('holds a podcast episode back until its hour, and seeks inside a file (29.12.2026)',async()=>{
  const item=(t:string,at:Date)=>`<item><title>${t}</title><pubDate>${at.toUTCString()}</pubDate></item>\n`
  const xml=`<rss><channel><pubDate>x</pubDate>\n${item('OUT',new Date(Date.now()-6e4))}${item('NEXT',new Date(Date.now()+6e5))}<item><title>UNDATED</title></item></channel></rss>`
  const s=await setup({root:'site',spa:false,scheduled:['^/podcast/[a-z]+/feed\\.xml$'],redirects:[{source:'^/podcast/(en|he)/audio/(\\d\\d)\\.mp3$',destination:'https://audio.example/$1/$2.mp3',status:302}]},{'index.html':'I','podcast/en/feed.xml':xml,'clip.mp3':'0123456789'})
  try{
   const feed=await s.get('/podcast/en/feed.xml');const body=await feed.text()
   expect(body).toContain('OUT');expect(body).not.toContain('NEXT');expect(body).not.toContain('UNDATED');expect(body).toContain('</channel>')
   expect(Number(feed.headers.get('content-length'))).toBe(Buffer.byteLength(body))
   const r=await s.get('/podcast/en/audio/07.mp3',{redirect:'manual'});expect([r.status,r.headers.get('location')]).toEqual([302,'https://audio.example/en/07.mp3'])
   const part=await s.get('/clip.mp3',{headers:{range:'bytes=2-4'}});expect([part.status,await part.text(),part.headers.get('content-range')]).toEqual([206,'234','bytes 2-4/10'])
   expect(await (await s.get('/clip.mp3',{headers:{range:'bytes=-3'}})).text()).toBe('789')
   expect((await s.get('/clip.mp3',{headers:{range:'bytes=50-'}})).status).toBe(416)
   const whole=await s.get('/clip.mp3');expect([whole.status,await whole.text()]).toEqual([200,'0123456789'])
  }finally{s.close()}
 })
})
