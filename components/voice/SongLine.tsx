import { t } from '@/lib/i18n'
import { songLine, type SongLineSurface } from '@/lib/voice/songLine'

/**
 * One small line: a song's title and "מהיציע" (ONE RED WORLD §3). The page it came from
 * is on `/credits` only (owner, 30.11.2026). Metadata only — there is no prop, field or slot here that could print a verse
 * (rule 12). Deterministic by `seed` (a date or a chapter id), and a screen renders it at
 * most once. Renders nothing when the registry has no song for the surface.
 */
export function SongLine({
  surface,
  seed,
  tone = 'paper',
  className = '',
}: {
  surface: SongLineSurface
  seed: string | number
  /** `ink` for a dark card (the LIFE recap) */
  tone?: 'paper' | 'ink'
  className?: string
}) {
  const song = songLine(surface, seed)
  if (!song) return null
  return (
    <p data-song-line={surface} className={`font-body text-[11px] leading-snug ${tone === 'ink' ? 'text-concrete' : 'text-muted'} ${className}`}>
      <span aria-hidden="true" className="me-1 text-red">♫</span>
      <bdi className={`font-extrabold ${tone === 'ink' ? 'text-sheet' : 'text-ink'}`}>{song.title}</bdi>
      <span> · {t('redworld.song.attribution')}</span>
    </p>
  )
}
