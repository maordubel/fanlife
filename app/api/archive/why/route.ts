import {NextResponse,type NextRequest} from 'next/server'
import {whyFor} from '@/lib/archive-index/why'
import {adminFromRequest} from '@/lib/master/admin'
import {gateAccess} from '@/lib/clubs/access'
import {readState} from '@/lib/master/store'
import {evaluationMode} from '@/lib/master/mode'

export const dynamic='force-dynamic'
const ID=/^[a-z0-9][a-z0-9-]{1,40}$/
/**
 * `/api/archive/why?club=<id>&entry=<archive entry id>` — beside every man and object of an archive entry, why it is there
 * and the doors worth taking now (lib/archive-index/why.ts). Only for a club whose archive (gate 12) is open, or the owner.
 */
export async function GET(r:NextRequest){
 const club=r.nextUrl.searchParams.get('club')||'',entry=(r.nextUrl.searchParams.get('entry')||'').slice(0,200)
 if(!ID.test(club)||!entry)return NextResponse.json({error:'club and entry are required'},{status:400})
 const owner=!!adminFromRequest(r)
 const control=(await readState().catch(()=>null))?.clubs.find(c=>c.id===club)
 if(!owner&&!gateAccess(control?{status:control.status,gates:control.gates}:null,12,evaluationMode()).allowed)return NextResponse.json({kind:'none'},{status:404})
 const why=await whyFor(club,entry,owner)
 return NextResponse.json(why,{headers:{'cache-control':owner?'private, no-store':'public, s-maxage=3600, stale-while-revalidate=86400'}})
}
