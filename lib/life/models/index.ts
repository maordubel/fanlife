/**
 * LIFE · the one index of the game's 3D models (`index.json`, written by `scripts/life/models/index.mjs` from the files).
 * A scene asks for what it needs by word, year and town, and gets the same bench, bus and bin every other scene uses:
 * one look, one download, no second model of a thing we have. Build a new one only when this answers with nothing.
 *
 * The list is large and most screens need a handful of files: import this from tools, tests and build scripts, or name
 * the model by its id in the scene (`tests/life-models.test.ts` holds every named file to the list).
 */
import data from './index.json'

export type ModelKind = 'person' | 'movement' | 'vehicle' | 'street' | 'prop' | 'room' | 'ground' | 'game' | 'animal' | 'thing'
export type ModelRow = {
  id: string; kind: ModelKind; /** the words a scene asks for */ tags: string[]; use?: string
  /** the first and last year it may be seen (null: any) */ from: number | null; to: number | null
  town: string | null; /** a model that belongs to one club's story only */ club: string | null
  file: string; /** the phone's copy, its pictures packed */ phone: string | null; /** the far copy */ far: string | null; hi?: string; hiPhone?: string; farPhone?: string
  kb: number; phoneKb: number | null; tris: number; farTris: number | null; draws: number; /** metres: width, height, depth */ size: number[] | null; skinned?: boolean
  source: string; usedIn: string[]
}
export const MODELS = (data as {models: ModelRow[]}).models

export type Ask = {tag?: string; kind?: ModelKind; year?: number | null; /** the club asking: another club's own things never come */ club?: string; town?: string; /** the most triangles it may cost */ maxTris?: number}
/** what fits, the lightest first */
export function findModels(q: Ask): ModelRow[] {
  return MODELS.filter(m => (!q.tag || m.tags.includes(q.tag)) && (!q.kind || m.kind === q.kind)
    && (q.year == null || ((m.from ?? -Infinity) <= q.year && q.year <= (m.to ?? Infinity)))
    && (!m.club || m.club === q.club) && (!m.town || !q.town || m.town === q.town) && (!q.maxTris || m.tris <= q.maxTris)).sort((a, b) => a.tris - b.tris)
}
export const modelById = (id: string): ModelRow | undefined => MODELS.find(m => m.id === id)
