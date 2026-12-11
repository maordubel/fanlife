import {headers} from 'next/headers'
import {loadClub,resolveClubId} from '@/lib/clubs/resolver'
import {readState} from '@/lib/master/store'
import {gateAccess} from '@/lib/clubs/access'
import {sharedGate} from '@/lib/clubs/gates'
import {recentMatches} from '@/lib/archive/live-matches'

export const dynamic='force-dynamic'

export async function GET(_request:Request,{params}:{params:{slug:string}}){
 const id=resolveClubId(headers().get('host'),params.slug)
 if(!id)return new Response(null,{status:404})
 const state=await readState()
 const club=state.clubs.find(c=>c.id===id)
 if(!club||club.status!=='live'||!gateAccess(club,sharedGate('archive')!.number,false).allowed)return new Response(null,{status:404})
 const [core,recent]=await Promise.all([loadClub(id),recentMatches(id)])
 if(!core)return new Response(null,{status:404})
 const matches=(core.data.matches??[]).filter(row=>row.status==='approved')
 const sourceIds=new Set(matches.flatMap(row=>row.sources))
 return Response.json({club:id,schemaVersion:1,matches,recent,sources:core.data.sources.filter(s=>sourceIds.has(s.id))},
  {headers:{'Cache-Control':'public, max-age=60'}})
}
