import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
describe('static art caching',()=>{
 it('caches the big art folders and never the service worker',()=>{
  const cfg=readFileSync('next.config.mjs','utf8')
  expect(cfg).toMatch(/async headers\(\)/)
  for(const d of ['kits','brand','legends'])expect(cfg).toContain(`'${d}'`)
  // LIFE has a rule of its own since 31.12.2026: a month in the browser, and for good when the address carries its version
  expect(cfg).toMatch(/source: '\/life\/\(.*headers: game/)
  expect(cfg).toMatch(/const game = .*stale-while-revalidate=2592000/)
  expect(cfg).toMatch(/source: '\/life\/:path\*', has: .*key: 'v'.*headers: versioned/)
  expect(cfg).not.toMatch(/sw\.js/)
 })
})
