import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync} from 'node:fs'
import {bannerDue, installWay, isIos, DISMISS_DAYS} from '@/lib/pwa/install'
import {GET as lifeManifest} from '@/app/life/manifest.webmanifest/route'

describe('two installable apps (17.12.2026)', () => {
  it('offers the browser prompt, the iOS steps, or nothing', () => {
    expect(installWay({standalone: false, installed: false, hasPrompt: true, ios: false})).toBe('prompt')
    expect(installWay({standalone: false, installed: false, hasPrompt: false, ios: true})).toBe('ios')
    expect(installWay({standalone: true, installed: false, hasPrompt: true, ios: false})).toBe('none')
    expect(installWay({standalone: false, installed: true, hasPrompt: false, ios: true})).toBe('none')
    expect(installWay({standalone: false, installed: false, hasPrompt: false, ios: false})).toBe('none')
  })
  it('knows an iPad that calls itself a Mac', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', 5)).toBe(true)
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true)
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false)
  })
  it('banner from the second visit, quiet for two weeks after "not now"', () => {
    const now = Date.now()
    expect(bannerDue({way: 'prompt', visits: 1, dismissedAt: null, now})).toBe(false)
    expect(bannerDue({way: 'prompt', visits: 2, dismissedAt: null, now})).toBe(true)
    expect(bannerDue({way: 'ios', visits: 5, dismissedAt: now - 86_400_000, now})).toBe(false)
    expect(bannerDue({way: 'ios', visits: 5, dismissedAt: now - (DISMISS_DAYS + 1) * 86_400_000, now})).toBe(true)
    expect(bannerDue({way: 'none', visits: 9, dismissedAt: null, now})).toBe(false)
  })
  it('LIFE has its own id, scope and icons that exist', async () => {
    const m = await lifeManifest().json()
    expect(m.id).toBe('/life'); expect(m.scope).toBe('/life'); expect(m.start_url.startsWith(m.scope)).toBe(true)
    for (const i of m.icons) expect(existsSync(`public${i.src}`)).toBe(true)
    expect(m.icons.some((i: {purpose: string}) => i.purpose === 'maskable')).toBe(true)
  })
  it('the LIFE game sits inside its scope and links its own manifest', () => {
    expect(readFileSync('next.config.mjs', 'utf8')).toContain("source: '/life/:club([a-z0-9-]+)', destination: '/clubs/:club/life'")
    expect(readFileSync('app/clubs/[slug]/life/page.tsx', 'utf8')).toContain("manifest: '/life/manifest.webmanifest'")
    // /life is the entry screen (19.12.2026): it sits in the same scope and sends the player on to /clubs/<club>/life
    expect(readFileSync('app/life/page.tsx', 'utf8')).toContain('<LifeEntry')
    expect(readFileSync('components/life/entry/LifeEntry.tsx', 'utf8')).toContain('/life`')
  })
})
