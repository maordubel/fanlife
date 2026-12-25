import {describe,expect,it} from 'vitest'
import {FRESH_MS,nameHash,OLDER_SCRIPT,refusal,staticFile,stranger,olderBuild,SITE_HOST,STALE_MS,makeShelf,shelfKey,shelvable,warmList} from '../deploy/space/proxy.mjs'

const get=(url:string,headers:Record<string,string>={})=>({method:'GET',url,headers:{accept:'text/html',host:'x.run.app','x-fanlife-host':'fanlife.dubelteam.com',...headers}})
describe('the front door\'s page shelf (13.11.2026)',()=>{
 it('keeps public pages, per host, page, language and kind of answer',()=>{
  const home=shelfKey(get('/'))
  expect(home).toBeTruthy()
  expect(shelfKey(get('/?utm_source=tg&fbclid=1'))).toBe(home)                    // a campaign link is the same page
  expect(shelfKey(get('/clubs/celtic?lang=he'))).not.toBe(shelfKey(get('/clubs/celtic')))
  expect(shelfKey(get('/',{'x-fanlife-host':'celtic.fanlife.dubelteam.com'}))).not.toBe(home)
  expect(shelfKey(get('/',{rsc:'1',accept:'*/*'}))).not.toBe(home)                // the page and its flight data never mix
  expect(shelfKey(get('/',{rsc:'1',accept:'*/*','next-router-prefetch':'1'}))).not.toBe(shelfKey(get('/',{rsc:'1',accept:'*/*'})))
 })
 it('never keeps the desk, an API, a signed page, a file, a non-GET or the owner\'s own session',()=>{
  for(const p of ['/master/admin','/api/master/stories','/api/shop','/studio-cancel?job=x&sig=y','/final-whistle-render?job=1','/qa/stats','/brand/logo.png','/_next/data/x.json'])expect(shelfKey(get(p))).toBeNull()
  expect(shelfKey({...get('/'),method:'POST'})).toBeNull()
  expect(shelfKey(get('/',{cookie:'a=1; fan-life-admin=abc'}))).toBeNull()
  expect(shelfKey(get('/',{cookie:'fan-life-tester=abc'}))).toBeNull()
  expect(shelfKey(get('/',{authorization:'Bearer x'}))).toBeNull()
  expect(shelfKey(get('/',{accept:'application/json'}))).toBeNull()
  expect(shelfKey(get('/',{cookie:'_ga=1; fl_cache_20261112=1'}))).toBeTruthy()   // an ordinary visitor's cookies change nothing
 })
 it('a link-preview robot reads the same shelved page, whatever range or type it asks for (24.12.2026)',()=>{
  const bot=(url:string,more={})=>shelfKey(get(url,{accept:'*/*',range:'bytes=0-524287','user-agent':'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',...more}))
  expect(bot('/')).toBe(shelfKey(get('/')))
  expect(bot('/master/admin')).toBeNull();expect(bot('/',{cookie:'fan-life-admin=abc'})).toBeNull()
  expect(shelfKey(get('/',{range:'bytes=0-10'}))).toBeNull()                      // anyone else who asks for a piece still reaches the server
 })
 it('curl, a monitor and a robot that accept anything read the same shelved page; a script\'s own fetch does not (25.12.2026)',()=>{
  const home=shelfKey(get('/'))
  for(const accept of ['*/*','','image/*, */*;q=0.8'])expect(shelfKey(get('/',{accept})),accept).toBe(home)
  expect(shelfKey(get('/',{accept:'*/*','sec-fetch-dest':'document'}))).toBe(home)
  expect(shelfKey(get('/',{accept:'*/*','sec-fetch-dest':'empty'}))).toBeNull()
  // the lines that keep a personal page off the shelf hold for them too
  for(const h of [{cookie:'fan-life-admin=abc'},{cookie:'fan-life-tester=abc'},{authorization:'Bearer x'},{range:'bytes=0-10'}] as Record<string,string>[])expect(shelfKey(get('/',{accept:'*/*',...h}))).toBeNull()
  for(const p of ['/api/version','/master/admin','/auth/callback'])expect(shelfKey(get(p,{accept:'*/*'}))).toBeNull()
 })
 it('a page of a build whose files are gone reloads into the new one (24.12.2026)',()=>{
  expect(olderBuild('GET','/_next/static/chunks/webpack-73c77b8ce45411c7.js?dpl=746eca9e73e8',404)).toBe(true)
  expect(olderBuild('GET','/_next/static/chunks/webpack-73c77b8ce45411c7.js',200)).toBe(false)
  for(const f of ['/_next/static/chunks/4821-73c77b8ce45411c7.js','/_next/static/css/87b43e0b065ae15c.css','/api/version'])expect(olderBuild('GET',f,404)).toBe(false)   // a lazy file must never reload a game that is being played
  expect(()=>new Function(OLDER_SCRIPT)).not.toThrow()
 })
 it('answers scanners and visitorless robots itself, and nobody else (25.12.2026)',()=>{
  for(const p of ['/.env','/api/.env','/.git/config','/config.json','/config.js?x=1','/api/env.js','/wp-login.php','/rest/v1/','/auth/v1/settings'])expect(refusal(get(p)),p).toBe(404)
  for(const p of ['/','/clubs/paok','/.well-known/security.txt','/auth/callback?code=1','/api/shop','/manifest.webmanifest','/sw.js','/sitemap.xml','/life/config/a.json','/storage-tips'])expect(refusal(get(p)),p).toBe(0)
  const bot=(p:string,ua:string)=>refusal(get(p,{'user-agent':ua}))
  expect(bot('/clubs','Mozilla/5.0 (compatible; SERankingBacklinksBot/1.0)')).toBe(403);expect(bot('/robots.txt','SERankingBacklinksBot/1.0')).toBe(0)
  for(const ua of ['Googlebot/2.1','bingbot/2.0','Applebot/0.1','facebookexternalhit/1.1','meta-webindexer/1.1'])expect(bot('/clubs',ua),ua).toBe(0)
 })
 it('an eBay notice reaches the site only when it may be about our own buyer (25.12.2026)',()=>{
  const body=(username:string)=>JSON.stringify({notification:{data:{username,userId:'u1'}}}),list=[nameHash('dad')]
  expect(stranger(body('someone'),list,1000)).toBe(true);expect(stranger(body('dad'),list,1000)).toBe(false)
  expect(stranger(body('someone'),list,600_001)).toBe(false);expect(stranger(body('someone'),null,1000)).toBe(false);expect(stranger('not json',list,1000)).toBe(false);expect(stranger('{}',list,1000)).toBe(false)
 })
 it('reads only the build\'s own browser files from the disk',()=>{
  expect(staticFile(get('/_next/static/chunks/app/clubs/%5Bclub%5D/page-1a.js?dpl=1'),'/b')).toEqual({file:'/b/chunks/app/clubs/[club]/page-1a.js',type:'application/javascript; charset=UTF-8'})
  for(const p of ['/_next/static/../../server.js','/_next/static/%2e%2e/%2e%2e/server.js','/_next/image?url=x','/life/a.js'])expect(staticFile(get(p),'/b'),p).toBeNull()
  expect(staticFile(get('/_next/static/a.js',{range:'bytes=0-1'}),'/b')).toBeNull()
 })
 it('a change in the desk ages every page: still answered, rendered again behind',()=>{
  let t=1e9;const s=makeShelf(()=>t);s.put('a',200,{},Buffer.from('x'));expect(s.get('a')?.state).toBe('hit');s.age();expect(s.get('a')?.state).toBe('stale');s.put('a',200,{},Buffer.from('y'));t+=1000;expect(s.get('a')?.state).toBe('hit')
 })
 it('shelves only a whole 200 page that set no cookie',()=>{
  expect(shelvable(200,{'content-type':'text/html; charset=utf-8'},1000)).toBe(true)
  expect(shelvable(200,{'content-type':'text/x-component'},1000)).toBe(true)
  expect(shelvable(404,{'content-type':'text/html'},1000)).toBe(false)
  expect(shelvable(200,{'content-type':'text/html','set-cookie':['a=1']},1000)).toBe(false)
  expect(shelvable(200,{'content-type':'application/json'},1000)).toBe(false)
  expect(shelvable(200,{'content-type':'text/html'},50*1024*1024)).toBe(false)
 })
 it('answers fresh for fifteen minutes, stale while it is renewed, and forgets after half a day',()=>{
  let t=0;const s=makeShelf(()=>t)
  s.put('k',200,{},Buffer.from('<html>page</html>'))
  expect(s.get('k')!.state).toBe('hit')
  t=FRESH_MS+1;expect(s.get('k')!.state).toBe('stale')
  t=STALE_MS+1;expect(s.get('k')).toBeNull();expect(s.size()).toBe(0)
  for(let i=0;i<450;i++)s.put('k'+i,200,{},Buffer.from('x'))
  expect(s.size()).toBe(400);expect(s.get('k0')).toBeNull();expect(s.get('k449')).toBeTruthy()
 })
 it('a new instance lays the table: the club links of the front page, once each, on the host visitors use',()=>{
  expect(warmList('<a href="/clubs/celtic?lang=en">x</a><a href="/clubs/celtic?lang=en">y</a><a href="/shop">s</a><a href="/market">m</a><a href="/master/admin">no</a><a href="https://x.test/clubs/zz">no</a><a href="/clubs/aek-athens/xi?lang=en">deep</a>')).toEqual(['/clubs/celtic?lang=en','/shop','/market'])
  expect(SITE_HOST).toMatch(/^[a-z0-9.-]+(:\d+)?$/)
  // the warm request and a visitor's request through the Worker share one shelf key
  const visitor={method:'GET',url:'/',headers:{accept:'text/html',host:'x.run.app','x-fanlife-host':SITE_HOST}}
  const own={method:'GET',url:'/',headers:{accept:'text/html',host:SITE_HOST}}
  expect(shelfKey(own)).toBe(shelfKey(visitor))
 })
})
