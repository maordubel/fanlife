import {redirect} from 'next/navigation'
import {DEFAULT_CLUB} from '@/lib/master/registry'

/**
 * `/life` is a door, not a game (1.12.2026). THE WORKER LIFE's room engine that lived here was removed: from today LIFE
 * is only the open neighbourhood (owner). On a club's own host the middleware already sends `/life` to that club's LIFE;
 * on the main host it opens the house club's. The address stays closed to the public: `/clubs/<id>/life` is a LIFE path.
 */
export default function Page(): never {
  redirect(`/clubs/${DEFAULT_CLUB}/life`)
}
