import type { MetadataRoute } from 'next'

import { BRAND } from '@/lib/brand'
import { t } from '@/lib/i18n'
import { headers } from 'next/headers'
import { WORKER_BADGE } from '@/lib/brand/logos'
import { clubFromHost, DEFAULT_CLUB } from '@/lib/master/registry'

/**
 * The PWA manifest.
 *
 * `background_color`/`theme_color` are read from `BRAND` (rule 8 — design tokens only,
 * never an invented hex): `sheet` is the ageing cream the whole shell prints on, `ink`
 * is what `app/layout.tsx`'s own `viewport.themeColor` already uses, so the splash
 * screen and the browser chrome agree with each other.
 *
 * Icons are the badge (rule 8 — "the identity everywhere") at the two sizes a manifest
 * actually needs, both of which exist on disk (`WORKER_BADGE` in lib/brand/logos.ts). No `purpose: 'maskable'` — that PNG was never built with the ~40%
 * safe-zone padding a maskable icon needs, and claiming it is safe to crop into a
 * circle when nobody checked that is exactly the kind of invented fact rule 11 forbids.
 */
export default function manifest(): MetadataRoute.Manifest {
  // FAN LIFE everywhere but Hapoel's own host, where The Worker keeps its badge (owner, 7.10.2026)
  if (clubFromHost(headers().get('host')) !== DEFAULT_CLUB) {
    return {
      name: 'FAN LIFE', short_name: 'FAN LIFE', description: 'Football. Forever. Every club, a world.', lang: 'en', dir: 'ltr',
      id: '/', start_url: '/', scope: '/', display: 'standalone', background_color: BRAND.sheet, theme_color: BRAND.ink,
      categories: ['sports', 'games', 'entertainment'],
      icons: [
        { src: '/brand/fanlife/logo-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/brand/fanlife/logo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        // the roundel inside the 80% safe circle on the sheet (scripts/brand/pwa-icons.py), so a launcher may crop it
        { src: '/brand/fanlife/app-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      // long-press on the icon: straight to the three doors supporters use most (17.12.2026)
      shortcuts: [
        { name: 'Clubs', url: '/clubs', icons: [{ src: '/brand/fanlife/logo-96.png', sizes: '96x96', type: 'image/png' }] },
        { name: 'Our games', url: '/our-games', icons: [{ src: '/brand/fanlife/logo-96.png', sizes: '96x96', type: 'image/png' }] },
        { name: 'Market', url: '/market', icons: [{ src: '/brand/fanlife/logo-96.png', sizes: '96x96', type: 'image/png' }] },
      ],
    }
  }
  return {
    name: 'The Worker',
    short_name: 'The Worker',
    description: t('app.description'),
    lang: 'he',
    dir: 'rtl',
    start_url: '/',
    display: 'standalone',
    background_color: BRAND.sheet,
    theme_color: BRAND.ink,
    icons: [
      { src: WORKER_BADGE[192], sizes: '192x192', type: 'image/png' },
      { src: WORKER_BADGE[512], sizes: '512x512', type: 'image/png' },
    ],
  }
}
