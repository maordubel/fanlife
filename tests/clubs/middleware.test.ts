import {HEBREW_ENABLED} from '@/lib/clubs/locale'
import {describe,it,expect,vi} from 'vitest'
import {NextRequest} from 'next/server'
import {middleware as runMiddleware} from '@/middleware'
import type {NextResponse} from 'next/server'
/** every path here but LIFE answers synchronously; LIFE's owner check is async (24.11.2026) */
const middleware=(r:NextRequest)=>runMiddleware(r) as NextResponse

const request=(path:string,host='olympiacos.localhost:3217',method='GET')=>new NextRequest(`http://${host}${path}`,{method,headers:{host}})

describe('club Timeline entry routing',()=>{
 it('sets document language from supported club-route locale and ignores forged headers',async()=>{
  const r=request('/clubs/olympiacos?lang=he');r.headers.set('x-fan-life-locale','el')
  expect(middleware(r).headers.get('x-middleware-request-x-fan-life-locale')).toBe(HEBREW_ENABLED?'he':'en')
  expect(middleware(request('/clubs/olympiacos?lang=el')).headers.get('x-middleware-request-x-fan-life-locale')).toBe('en')
  expect((await runMiddleware(request('/life?lang=he','localhost:3217'))).headers.get('x-middleware-request-x-fan-life-locale')).toBe('en')
 })
 it('redirects both legacy entry points before the legacy layout, preserving the round and language',()=>{
  for(const path of ['/timeline','/timeline/order']){
   const response=middleware(request(`${path}?seed=42&r=1&lang=he`))
   expect(response.status).toBe(307)
   expect(response.headers.get('location')).toBe('http://olympiacos.localhost:3217/clubs/olympiacos/timeline?seed=42&r=1&lang=he')
  }
 })
 it('keeps native Hapoel, neutral portal and other gates on their existing routes',()=>{
  for(const host of ['hapoeltelaviv.localhost:3217','localhost:3217','unknown.localhost:3217'])expect(middleware(request('/timeline/order',host)).headers.get('location')).toBeNull()
  expect(middleware(request('/goal')).headers.get('location')).toBeNull()
 })
 it('routes migrated gate entry points to host-owned club data',async()=>{
  for(const [path,gate] of [['/trivia','trivia'],['/memory','memory'],['/xi','xi'],['/archive','archive'],['/polls','polls'],['/blind-cow','blind-cow']]){expect((await runMiddleware(request(`${path}?lang=he`))).headers.get('location')).toBe(`http://olympiacos.localhost:3217/clubs/olympiacos/${gate}?lang=he`);expect((await runMiddleware(request(path!,'hapoeltelaviv.localhost:3217'))).headers.get('location')).toBeNull();expect((await runMiddleware(request(path!,'olympiacos.localhost:3217','POST'))).headers.get('location')).toBeNull()}
 })
 it('keeps LIFE out of the legacy tenant redirects and sends guests to Coming soon',async()=>{
  for(const host of ['olympiacos.localhost:3217','hapoeltelaviv.localhost:3217']){
   expect((await runMiddleware(request('/life?lang=he',host))).headers.get('location')).toBeNull()
  }
  vi.stubEnv('FAN_LIFE_ADMIN_KEY','test-only-private-life-routing-key')
  try {
   for(const path of ['/life','/master/life','/life/panathinaikos','/clubs/panathinaikos/life?launch=1','/clubs/hapoel-tel-aviv/life?take=open-radio']){
    const res=await runMiddleware(request(path,'localhost:3217'))
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toBe('http://localhost:3217/coming-soon/life')
    expect(res.headers.get('cache-control')).toContain('no-store')
   }
  } finally { vi.unstubAllEnvs() }
 })
 it('does not redirect legacy action payloads into the shared route',()=>{
  expect(middleware(request('/timeline/order','olympiacos.localhost:3217','POST')).headers.get('location')).toBeNull()
 })
})
