import type { MetadataRoute } from 'next'

import { SITE_URL } from '@/lib/brand'
import REFUSED from '@/lib/seo/refused-robots.json'

/**
 * חוקי הסריקה.
 *
 * Everything under `/qa/` renders `notFound()` in production (rule 19's harnesses, and
 * every screen like them) — real code, not secret code, but a page that 404s for every
 * reader and exists only for the owner to proof a screen by hand. A crawler indexing
 * one would send a search result to a page that does not work.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    // A URL with a query (?event= for each of thousands of archive entries, ?seed=, ?q=, ?lang=) is the same page as
    // the one without it: crawling every variant rendered the whole archive again each time and spent the Vercel
    // budget (the deployment was paused on 10.11.2026). Aggressive scrapers that send no visitors are refused outright.
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/qa/', '/master/', '/api/', '/*?'] },
      // Robots that collect text to train models send nobody. Meta's asked for every filter of the shop: 35 of 44 seconds of processor in
      // 23 minutes (31.12.2026). Its link preview (facebookexternalhit) and the search robots stay welcome.
      // One list, also read by next.config.mjs, which turns them away before any code runs.
      { userAgent: REFUSED, disallow: '/' },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
