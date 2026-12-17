import {NextResponse} from 'next/server'
import {BRAND} from '@/lib/brand'
import en from '@/messages/life-universal/en.json'

/**
 * LIFE installs as its own app, apart from FAN LIFE (owner, 17.12.2026). Its own id and scope (`/life`), its own icon
 * (the wordmark on the ink, cut by scripts/brand/pwa-icons.py) and the game's dark splash. It opens `/life`, which takes
 * the owner to the house club's game at `/life/<club>`; the lock is unchanged (rule life-closed): fans still land on
 * Coming soon, installed or not.
 */
export function GET() {
  return NextResponse.json({
    id: '/life', name: en.manifestName, short_name: en.manifestShort, description: en.manifestDescription,
    lang: 'en', dir: 'ltr', start_url: '/life', scope: '/life', display: 'fullscreen', display_override: ['fullscreen', 'standalone'],
    orientation: 'any', background_color: BRAND.ink, theme_color: BRAND.ink, categories: ['games', 'sports'],
    icons: [
      {src: '/brand/life/app-192.png', sizes: '192x192', type: 'image/png', purpose: 'any'},
      {src: '/brand/life/app-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
      {src: '/brand/life/app-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
    ],
  }, {headers: {'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=3600'}})
}
