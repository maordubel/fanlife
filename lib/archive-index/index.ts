import 'server-only'
import {existsSync,readFileSync} from 'node:fs'
import path from 'node:path'
import {profileHref} from '@/lib/people/profile'
import {fromWire,nameFinder,whyText,type IndexFile,type ReadClub,type Coverage} from './model'

/**
 * The reader every feature uses (guide: docs/fanlife/archive-index.md). One file, read once per server instance, never on
 * the client: a page gets the small answer it needs (a season's men, a man's seasons), not the index.
 */
const FILE=path.join(process.cwd(),'content','generated','archive-index.json')
let file:IndexFile|null|undefined
const clubs=new Map<string,ReadClub>()
function raw():IndexFile|null{
 if(file!==undefined)return file
 try{file=existsSync(FILE)?JSON.parse(readFileSync(FILE,'utf8')) as IndexFile:null}catch{file=null}
 return file
}
export function archiveIndex(club:string):ReadClub|null{
 const hit=clubs.get(club);if(hit)return hit
 const w=raw()?.clubs[club];if(!w)return null
 const r=fromWire(club,w);clubs.set(club,r);return r
}
export type SquadMan={eid:string;name:string;person:string|null;starts:number;bench:number;goals:number;yearsOnly:boolean;why:string;href:string|null}
/** The men of one season, the best-documented first. `limit` keeps a page light; `played` drops the years-only men. */
export function seasonSquad(club:string,year:number,o:{limit?:number;played?:boolean}={}):SquadMan[]{
 const c=archiveIndex(club),s=c?.seasons.find(x=>x.year===year);if(!c||!s)return []
 const rows=s.men.filter(m=>!o.played||!m.y).slice(0,o.limit??Infinity)
 return rows.map(m=>{const man=c.byEid.get(m.eid)!;return {eid:m.eid,name:man.name,person:man.person,starts:m.l,bench:m.b,goals:m.g,yearsOnly:m.y,why:whyText(m),href:man.person?profileHref(man.person):null}})
}
/** The seasons the archive documents for one record (first and last are his documented span). */
export const seasonsOf=(club:string,eid:string):number[]=>archiveIndex(club)?.byEid.get(eid)?.seasons??[]
const finders=new Map<string,ReturnType<typeof nameFinder>>()
/** A printed name (line-up, alias, transliteration) → the record ids it can mean. Two ids = ambiguous: show both, never pick. */
export function findRecord(club:string,name:string,year:number|null=null):string[]{
 const c=archiveIndex(club);if(!c)return []
 let f=finders.get(club)
 if(!f){f=nameFinder(c.men.map(m=>({eid:m.eid,name:m.name,aliases:m.names.slice(1),from:m.from,to:m.to,person:m.person})));finders.set(club,f)}
 return f.find(name,year)
}
/** Every club's coverage, for the admin and the research plan. */
export function indexCoverage():{club:string;builtOn:string;coverage:Coverage}[]{
 const f=raw();if(!f)return []
 return Object.entries(f.clubs).map(([club,w])=>({club,builtOn:f.builtOn,coverage:w.coverage}))
}
