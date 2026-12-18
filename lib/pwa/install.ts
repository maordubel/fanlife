/**
 * The install decision, pure (owner, 17.12.2026: "a smart PWA for FAN LIFE and a separate one for LIFE, with simple,
 * convenient install buttons"). What the button can do depends on the browser: Chromium hands us its own prompt,
 * iOS only installs from the Share sheet (so we show the two steps), an installed app shows nothing.
 */
export type InstallApp = 'fanlife' | 'life'
export type InstallWay = 'prompt' | 'ios' | 'none'

export const DISMISS_DAYS = 14
export const BANNER_FROM_VISIT = 2

export function isIos(ua: string, touchPoints: number): boolean {
  return /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
}

/** Which way this browser installs, or none: already installed, or no way to offer it. */
export function installWay(s: {standalone: boolean; installed: boolean; hasPrompt: boolean; ios: boolean}): InstallWay {
  if (s.standalone || s.installed) return 'none'
  if (s.hasPrompt) return 'prompt'
  if (s.ios) return 'ios'
  return 'none'
}

/** The quiet banner: from the second visit, never within DISMISS_DAYS of a "not now". */
export function bannerDue(s: {way: InstallWay; visits: number; dismissedAt: number | null; now: number}): boolean {
  if (s.way === 'none' || s.visits < BANNER_FROM_VISIT) return false
  return s.dismissedAt === null || s.now - s.dismissedAt > DISMISS_DAYS * 86_400_000
}

export const storeKey = (app: InstallApp, what: 'visits' | 'dismissed' | 'installed') => `pwa:${app}:${what}`
