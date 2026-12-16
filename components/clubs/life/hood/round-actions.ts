'use server'
import {requestClub} from '@/lib/clubs/request'
import {lifeOpen} from '@/lib/clubs/life/entry'
import {archiveMove} from '@/lib/clubs/life/clubRounds'
import {validPick, type Finish, type Move} from '@/lib/life/hood/clubRounds'

/** Unranked memory round. Commit a finish before watching. No Gate 8 results, points or purchases. */
export async function revealMove(club:string,version:string,id:string,zone:string,finish:Finish):Promise<Move|null>{
  if(![club,version,id].every(k=>typeof k==='string'&&k.length>0&&k.length<=200)||!validPick(zone,finish)||!(await lifeOpen()))return null
  const session=await requestClub(club,8)
  const data=session?.data
  if(!data||data.identity.id!==club||data.version!==version||!data.gates.goal?.playable)return null
  return archiveMove(data,id)
}

