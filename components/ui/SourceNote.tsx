import type { CreditGroupKey } from '@/lib/credits/groups'

/**
 * Retired (owner, 30.11.2026 — `docs/rules/145.md`).
 *
 * Until that day a screen that stated a fact carried `מקור מתועד`, a link to `/credits`.
 * The owner's decision: a supporter is never shown where our information comes from unless
 * he goes looking for it himself, so no inner page, card, sheet or graphic mentions a
 * source or a credit any more — only the one central page, `/credits`, linked once from
 * the footer. The data keeps every `sourceTitle`, `source` and `confidence` it had (rules 2,
 * 16): only the screen stops printing it.
 *
 * The component stays so an old import cannot break a build, and renders nothing. Do not
 * add new uses.
 */
export function SourceNote(_props: {
  group?: CreditGroupKey | null
  newTab?: boolean
  tone?: 'paper' | 'dark'
  className?: string
}): null {
  return null
}
