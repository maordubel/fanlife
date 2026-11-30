import {fold,skeleton} from '@/lib/players/match'

/**
 * THE CONNECTED ARCHIVE INDEX (29.11.2026). Pure: every input is passed in, so the build script, the reader and the tests
 * share one set of rules. Guide for every feature: docs/fanlife/archive-index.md.
 *
 * One club's archive, joined once at build time, so a feature never re-derives who played when:
 *
 *   · SEASONS — every season the archive can name, with the men of that season and WHY each is there: started a recorded
 *     match (`l`), came off the bench (`b`), scored (`g`), or only held the club's years for that season (`y`, the weakest).
 *     A season is keyed by the year it began (July–June; a calendar-year league keys by its year).
 *   · MEN — each club record with its seasons, the person id of the People Registry and every name he is printed under.
 *   · NAMES — folded name → record ids, both ways, so a line-up spelling, an alias or a transliteration finds the record.
 *     A name two records share stays AMBIGUOUS (both ids listed); nothing is merged on a name (rule 7).
 *   · MATCHES — per recorded match the level of its documentation (result → scorers → minutes → order of events →
 *     enough to rebuild the goal), so a feature asks "can I play this?" before it offers the door.
 *   · NAMED MEN — a line-up name no record answers is still a man of that season, kept by the printed name (30.11.2026).
 *   · COVERAGE — counts the owner reads in the admin: what each level holds and which lineup names found no record.
 *
 * Nothing is inferred beyond the records: a lineup name joins a record only by an exact folded name or alias, or by the same
 * family name with the same given name (spelling variants) — and an initial only when that man is the only one at the club
 * with that family name and his years fit the season. Anything else is counted as unlinked and listed for research.
 */
export type Why='l'|'b'|'g'|'q'|'y'
export const WHY_TEXT:Record<Why,string>={l:'Started a recorded match',b:'Came on from the bench',g:'Scored in a recorded match',q:'In the season\'s squad',y:'At the club that season'}
/** one man of one season: record id, starts, bench, goals, and whether only his years put him there */
/** `q`: in the season's printed squad (a season article's squad list, 30.11.2026) — between a played match and the years only */
export type SeasonMan={eid:string;l:number;b:number;g:number;y:boolean;q?:boolean}
/** a man a recorded line-up or scorer list prints that NO club record answers (30.11.2026): still a man of that season, shown by
 * the printed name, never joined to a record. A name two records could carry is not here (it stays only in `unlinked`). */
export type NamedMan={name:string;l:number;b:number;g:number;q?:boolean}
export type SeasonRow={year:number;label:string;matches:string[];men:SeasonMan[];named:NamedMan[];unlinked:string[]}
export type ManRow={eid:string;name:string;person:string|null;names:string[];seasons:number[];from:number|null;to:number|null}
export type Level='none'|'result'|'scorers'|'minutes'|'events'|'rebuild'
export type MatchRow={id:string;on:string|null;year:number|null;level:Level;lineup:number;scorers:number}
export type ClubIndex={club:string;builtFrom:string;seasons:SeasonRow[];men:ManRow[];names:Record<string,string[]>;matches:MatchRow[];coverage:Coverage}
export type Coverage={matches:number;byLevel:Record<Level,number>;withLineup:number;seasons:number;men:number;menWithSeasons:number;linkedNames:number;unlinkedNames:number;medianMenPerSeason:number;/** line-up men with no record, counted once per folded name */namedMen?:number}
export type IndexFile={schemaVersion:1;builtOn:string;clubs:Record<string,WireClub>}
/**
 * The file on disk is the compact WIRE (10MB → under 2MB): a man is [record id without the club prefix, name, person id, other
 * names]; a season is [year, recorded matches, men as [man index, starts, bench, goals] (all zero = his years only), unlinked
 * names]. Match lists and the name table are rebuilt by the reader from the same rules, never stored twice.
 */
export type WireMan=[string,string,string|null,string[]]
export type WireSeason=[number,number,([number,number,number,number]|[number,number,number,number,1])[],string[],([string,number,number,number]|[string,number,number,number,1])[]?]
export type WireClub={v:string;cal:boolean;men:WireMan[];seasons:WireSeason[];coverage:Coverage}
export function toWire(i:ClubIndex,cal=false):WireClub{
 const pre=`${i.club}:`,at=new Map(i.men.map((m,n)=>[m.eid,n]))
 return {v:i.builtFrom,cal,coverage:i.coverage,
  men:i.men.map(m=>[m.eid.startsWith(pre)?m.eid.slice(pre.length):m.eid,m.name,m.person,m.names.filter(n=>n!==m.name)]),
  seasons:i.seasons.map(s=>[s.year,s.matches.length,s.men.flatMap(m=>at.has(m.eid)?[m.q?[at.get(m.eid)!,m.l,m.b,m.g,1] as [number,number,number,number,1]:[at.get(m.eid)!,m.l,m.b,m.g] as [number,number,number,number]]:[]),s.unlinked,s.named.map(n=>n.q?[n.name,n.l,n.b,n.g,1] as [string,number,number,number,1]:[n.name,n.l,n.b,n.g] as [string,number,number,number])])}
}
export type ReadClub={club:string;version:string;calendar:boolean;coverage:Coverage;men:ManRow[];seasons:(Omit<SeasonRow,'matches'>&{matchCount:number})[];byEid:Map<string,ManRow>}
export function fromWire(club:string,w:WireClub):ReadClub{
 const pre=`${club}:`
 const men:ManRow[]=w.men.map(([e,name,person,other])=>({eid:e.includes(':')?e:pre+e,name,person,names:[name,...other],seasons:[],from:null,to:null}))
 const seasons=w.seasons.map(([year,n,ms,unlinked,named])=>{const rows=ms.map(([i,l,b,g,q])=>({eid:men[i]!.eid,l,b,g,y:!(l||b||g||q),...(q?{q:true}:{})}));for(const [i] of ms)men[i]!.seasons.push(year);return {year,label:seasonLabel(year,w.cal),matchCount:n,men:rows,named:(named??[]).map(([name,l,b,g,q])=>({name,l,b,g,...(q?{q:true}:{})})),unlinked}})
 for(const m of men)if(m.seasons.length){m.from=m.seasons[0]!;m.to=m.seasons.at(-1)!}
 return {club,version:w.v,calendar:w.cal,coverage:w.coverage,men,seasons,byEid:new Map(men.map(m=>[m.eid,m]))}
}

/** what the builder is handed — a narrow view of a compiled club, so the rules are testable with invented clubs */
export type PlayerIn={eid:string;name:string;aliases:string[];from:number|null;to:number|null;person:string|null}
export type MatchIn={id:string;on:string|null;year:number|null;season:string|null;homeGoals:number|null;score:string|null;lineup:string[];bench:string[];scorers:{name:string;minute:number|null}[];hasEvents:boolean;rebuildable:boolean}
export type ClubIn={club:string;version:string;players:PlayerIn[];matches:MatchIn[];calendarYear?:boolean;/** season start year → the names its printed squad lists (lib/archive-index squads file) */squads?:Record<number,string[]>}

/** "2013-08-25" → 2013; a July–June football year, or the calendar year for a league that plays one */
export function seasonYear(on:string|null,season:string|null,calendar=false):number|null{
 const s=/^((?:18|19|20)\d{2})(?:\s*[/–-]\s*\d{2,4})?$/.exec((season??'').trim());if(s)return Number(s[1])
 if(!on)return null
 const y=Number(on.slice(0,4)),m=Number(on.slice(5,7));if(!y)return null
 if(!m)return null
 return calendar?y:m>=7?y:y-1
}
export const seasonLabel=(y:number,calendar=false)=>calendar?String(y):`${y}/${String((y+1)%100).padStart(2,'0')}`
const words=(s:string)=>fold(s.replace(/\(.*?\)/g,'')).split(' ').filter(Boolean)

/** A finder over one club's records. Returns the record ids a printed name can mean in a given season. */
export function nameFinder(players:readonly PlayerIn[]){
 const exact=new Map<string,Set<string>>(),byFamily=new Map<string,PlayerIn[]>()
 for(const p of players){
  for(const n of [p.name,...p.aliases]){const k=fold(n);if(k.length<3)continue;(exact.get(k)??exact.set(k,new Set()).get(k)!).add(p.eid)
   const w=words(n);if(w.length>=2){const f=skeleton(w.at(-1)!);if(f)(byFamily.get(f)??byFamily.set(f,[]).get(f)!).push(p)}}
 }
 const fits=(p:PlayerIn,year:number|null)=>year===null||p.from===null||(year>=p.from-1&&year<=(p.to??p.from)+1)
 return {
  exact,
  find(name:string,year:number|null):string[]{
   const k=fold(name),hit=exact.get(k)
   if(hit)return [...hit]
   const w=words(name);if(w.length<2)return []
   const fam=byFamily.get(skeleton(w.at(-1)!))??[],given=w[0]!
   const sameGiven=[...new Set(fam.filter(p=>{const pw=words(p.name);return pw.length>=2&&skeleton(pw[0]!)===skeleton(given)&&skeleton(given)!==''}).map(p=>p.eid))]
   if(sameGiven.length)return sameGiven
   if(given.length<=2){
    const only=[...new Map(fam.map(p=>[p.eid,p])).values()]
    if(only.length===1&&words(only[0]!.name)[0]?.[0]===given[0]&&fits(only[0]!,year))return [only[0]!.eid]
   }
   return []
  },
  /** every record a printed name COULD be (same family name, same first letter): more than none means it is not a stranger */
  could(name:string):string[]{
   const w=words(name);if(w.length<2)return []
   return [...new Set((byFamily.get(skeleton(w.at(-1)!))??[]).filter(p=>words(p.name)[0]?.[0]===w[0]![0]).map(p=>p.eid))]
  },
 }
}

export function levelOf(m:MatchIn):Level{
 if(m.rebuildable)return 'rebuild'
 if(m.hasEvents)return 'events'
 if(m.scorers.length&&m.scorers.every(s=>s.minute!==null))return 'minutes'
 if(m.scorers.length)return 'scorers'
 if(m.score||m.homeGoals!==null)return 'result'
 return 'none'
}
const median=(xs:number[])=>{if(!xs.length)return 0;const s=[...xs].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]!:Math.round((s[i-1]!+s[i]!)/2)}

export function buildClubIndex(c:ClubIn):ClubIndex{
 const cal=!!c.calendarYear,finder=nameFinder(c.players),byId=new Map(c.players.map(p=>[p.eid,p]))
 const seasons=new Map<number,{matches:string[];men:Map<string,SeasonMan>;named:Map<string,NamedMan>;unlinked:Set<string>}>()
 const season=(y:number)=>seasons.get(y)??seasons.set(y,{matches:[],men:new Map(),named:new Map(),unlinked:new Set()}).get(y)!
 const man=(s:ReturnType<typeof season>,eid:string)=>s.men.get(eid)??s.men.set(eid,{eid,l:0,b:0,g:0,y:false}).get(eid)!
 let linked=0
 const matches:MatchRow[]=[]
 for(const m of c.matches){
  const y=seasonYear(m.on,m.season,cal)
  matches.push({id:m.id,on:m.on,year:y,level:levelOf(m),lineup:m.lineup.length,scorers:m.scorers.length})
  if(y===null)continue
  const s=season(y);s.matches.push(m.id)
  const put=(names:string[],k:'l'|'b'|'g')=>{for(const n of names){const ids=finder.find(n,y);if(ids.length===1){man(s,ids[0]!)[k]++;linked++;continue}
   s.unlinked.add(n)
   const key=fold(n);if(ids.length||finder.could(n).length||key.length<3||!/\p{L}{2}/u.test(n))continue
   const r=s.named.get(key)??s.named.set(key,{name:n.trim(),l:0,b:0,g:0}).get(key)!;r[k]++}}
  put(m.lineup,'l');put(m.bench,'b');put(m.scorers.map(x=>x.name),'g')
 }
 // a season's printed squad: a record joins by the same rule as a line-up; a stranger is a named man of that season
 for(const [ys,names] of Object.entries(c.squads??{})){
  const y=Number(ys),s=season(y)
  for(const n of names){const ids=finder.find(n,y);if(ids.length===1){man(s,ids[0]!).q=true;continue}
   const key=fold(n);if(ids.length||finder.could(n).length||key.length<3)continue
   const r=s.named.get(key)??s.named.set(key,{name:n.trim(),l:0,b:0,g:0}).get(key)!;r.q=true}
 }
 // a man's recorded years put him in every season of them — the weakest reason, kept apart from a played match
 for(const p of c.players){
  if(p.from===null)continue
  const to=p.to??p.from
  if(to-p.from>25)continue // a span that long is a career note, not a squad
  for(let y=p.from;y<=to;y++){const r=man(season(y),p.eid);if(!r.l&&!r.b&&!r.g&&!r.q)r.y=true}
 }
 const rows:SeasonRow[]=[...seasons.entries()].sort((a,b)=>a[0]-b[0]).map(([year,s])=>({year,label:seasonLabel(year,cal),matches:s.matches,
  men:[...s.men.values()].sort((a,b)=>(b.l+b.b+b.g)-(a.l+a.b+a.g)||Number(!!b.q)-Number(!!a.q)||Number(a.y)-Number(b.y)||(byId.get(a.eid)?.name??'').localeCompare(byId.get(b.eid)?.name??'')),
  named:[...s.named.values()].sort((a,b)=>(b.l+b.b+b.g)-(a.l+a.b+a.g)||a.name.localeCompare(b.name)),unlinked:[...s.unlinked].sort()}))
 const seasonsOf=new Map<string,number[]>()
 for(const r of rows)for(const m of r.men)(seasonsOf.get(m.eid)??seasonsOf.set(m.eid,[]).get(m.eid)!).push(r.year)
 const men:ManRow[]=c.players.map(p=>({eid:p.eid,name:p.name,person:p.person,names:[...new Set([p.name,...p.aliases])],seasons:seasonsOf.get(p.eid)??[],from:p.from,to:p.to}))
 const names:Record<string,string[]>={};for(const [k,v] of finder.exact)names[k]=[...v]
 const byLevel:Record<Level,number>={none:0,result:0,scorers:0,minutes:0,events:0,rebuild:0};for(const m of matches)byLevel[m.level]++
 const unlinkedNames=new Set(rows.flatMap(r=>r.unlinked)).size
 return {club:c.club,builtFrom:c.version,seasons:rows,men,names,matches,coverage:{matches:matches.length,byLevel,withLineup:matches.filter(m=>m.lineup>0).length,seasons:rows.length,men:men.length,
  menWithSeasons:men.filter(m=>m.seasons.length).length,linkedNames:linked,unlinkedNames,medianMenPerSeason:median(rows.filter(r=>r.men.length+r.named.length).map(r=>r.men.length+r.named.length)),namedMen:new Set(rows.flatMap(r=>r.named.map(n=>fold(n.name)))).size}}
}

/** One sentence for why a man stands on a season's page — the same words on every surface. */
export function whyText(m:SeasonMan):string{
 const parts:string[]=[]
 if(m.l)parts.push(`${m.l} recorded ${m.l===1?'start':'starts'}`)
 if(m.b)parts.push(`${m.b} from the bench`)
 if(m.g)parts.push(`${m.g} ${m.g===1?'goal':'goals'}`)
 return parts.length?parts.join(' · '):m.q?WHY_TEXT.q:WHY_TEXT.y
}
/** a level is enough for a feature when it is at least the level the feature needs */
const ORDER:Level[]=['none','result','scorers','minutes','events','rebuild']
export const atLeast=(have:Level,need:Level)=>ORDER.indexOf(have)>=ORDER.indexOf(need)

/**
 * What a feature may show of a match at a given minute of a lived evening (LIFE, the radio, a puzzle before it is solved):
 * the opponent, the day and the ground are always safe; the score and the scorers only up to `minute`. `minute: null` is the
 * open archive — everything. A scorer with no recorded minute is shown only at full time (minute ≥ 90), never guessed earlier.
 */
export type RevealIn={score:string|null;scorers:{name:string;minute:number|null}[]}
export function revealAt<T extends RevealIn>(m:T,minute:number|null):T&{revealed:boolean}{
 if(minute===null)return {...m,revealed:true}
 const shown=m.scorers.filter(s=>s.minute===null?minute>=90:s.minute<=minute)
 return {...m,score:minute>=90?m.score:null,scorers:shown,revealed:minute>=90}
}
/** the documentation level each kind of door needs before a feature may offer it */
export const NEEDS={life:'result',trivia:'result',identify:'scorers',timeline:'minutes',radio:'minutes',rebuild:'rebuild'} as const satisfies Record<string,Level>
export type Door=keyof typeof NEEDS
export const canOffer=(door:Door,have:Level)=>atLeast(have,NEEDS[door])
