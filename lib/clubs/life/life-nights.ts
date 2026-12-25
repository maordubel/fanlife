/**
 * LIFE · every night one life stands on, in one place (rule life-one-night-one-scene, 22.12.2026).
 *
 * A life's scenes stand on archive nights from four sources: the club's track stations (`tracks.ts`, each about its own
 * recorded night), THE WORKER's adult scenes on Hapoel (`worker-nights.ts`), the shared chapters the Fitter dates
 * (`story/night.ts → storyNights`) and the club treatments (`local-nights.ts`). The stations and THE WORKER's scenes are
 * about one night each and never move, so they are bound first; the Fitter then skips their nights and takes the
 * next-best night of each chapter's years, and the treatments skip both. No two scenes of one life stand on one match.
 * One exception, the owner's: a night the pack chose for a chapter (`chapterNights`, owner-approved) yields to a station
 * that lives the same night, never to a WORKER scene that only talks of it.
 * Every page and script that hands nights to the hood reads them here.
 */
import type {ClubArchiveView} from '@/lib/life/rush/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {storyNights, type ChosenNights} from '@/lib/life/hood/story/night'
import {TRACKS, stationId} from '@/lib/life/hood/story/tracks'
import {missionById} from '@/lib/life/hood/story/director'
import {localNights} from './local-nights'
import {radioMatch} from './radio-match'
import {trackNights} from './tracks'
import {WORKER_NIGHTS, workerNights} from './worker-nights'

export type LifeNights = {
  /** the shared chapters' nights (the Fitter's) */
  life: Record<string, ArchiveRef>
  /** the nights bound before the Fitter: the track's stations and THE WORKER's football scenes */
  fixed: Record<string, ArchiveRef>
  /** every scene's night, by mission (or drama) id */
  all: Record<string, ArchiveRef>
  /** the nights a scene of the life stands on (chapters, treatments, stations, THE WORKER's scenes): the great nights skip
   *  every one of them (rule life-one-night-one-scene) */
  lived: Record<string, ArchiveRef>
}

/** the stations of the other clubs' tracks: a night of theirs that this club played in (the other side of a final) is
 *  their scene, never one of this life's */
const theirs = (club: string): ReadonlySet<string> => new Set(TRACKS.filter(t => t.club !== club).flatMap(t => t.stations.map(s => stationId(t, s))))
/** this club's own stations' nights */
export const ownTrackNights = (club: string): Record<string, ArchiveRef> => { const not = theirs(club); return Object.fromEntries(Object.entries(trackNights(club)).filter(([id]) => !not.has(id))) }

/** THE WORKER's nights that hold a football day (a basketball night is the hall's, and the football club may play that day) */
const workerFootball = (club: string): Record<string, ArchiveRef> =>
  Object.fromEntries(Object.entries(workerNights(club)).filter(([id]) => WORKER_NIGHTS[id]?.sport === 'football'))

/**
 * The nights of one club's life. `worker`: include THE WORKER's scenes in `all` (the club's own LIFE page does; the QA
 * stands and the master script leave them out, as before). Their football nights are reserved from the Fitter either way.
 */
export function lifeNights(view: ClubArchiveView, club: string, born: number | null, chosen: ChosenNights = {}, worker = true): LifeNights {
  const track = ownTrackNights(club), fixed = {...track, ...workerFootball(club)}
  const chapters = storyNights(view, born, undefined, chosen, fixed, id => missionById(id)?.age, track)
  // the match on the kitchen radio, before any of them (`radio-match.ts`)
  const life = {...chapters, ...radioMatch(view, club, born, {...chapters, ...fixed})}
  const locals = localNights(view, born, {...life, ...fixed})
  const all = {...life, ...locals, ...track, ...(worker ? workerNights(club) : {})}
  return {life, fixed, lived: all, all}
}
