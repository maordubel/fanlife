import {headers} from 'next/headers'
import {evaluationMode} from '@/lib/master/mode'
import {readState} from '@/lib/master/store'
import {loadClub,resolveClubId} from '@/lib/clubs/resolver'
import {clubKitIndex} from '@/lib/clubs/kit-index'

export const dynamic='force-dynamic'

export async function GET(_request:Request,{params}:{params:{slug:string}}){
 const id=resolveClubId(headers().get('host'),params.slug,evaluationMode())
 if(!id)return new Response(null,{status:404})
 const [state,core]=await Promise.all([readState(),loadClub(id)])
 if(!core||!state.clubs.some(c=>c.id===id))return new Response(null,{status:404})
 const {records,supplements}=clubKitIndex(core.data)
 const sourceIds=new Set(records.flatMap(r=>r.kit.sources))
 return Response.json({schemaVersion:1,club:id,archiveVersion:core.data.version,
  shirts:records.map(({kit,...record})=>({...record,season:kit.season,type:kit.type,sourceIds:kit.sources})),
  sourceRecords:supplements,sources:core.data.sources.filter(s=>sourceIds.has(s.id)).map(({id,title,url,publisher})=>({id,title,url,publisher}))
 },{headers:{'Content-Disposition':`attachment; filename="${id}-kit-index.json"`}})
}
