import {notFound} from 'next/navigation'
import {qaAllowed} from '@/lib/qa'
import {ACES,CATALOG,ERAS,KITS,PRESSED,openToday} from '@/lib/album/server'
import albumClubs from '@/content/generated/album-clubs.json'
import {stickerFacts} from '@/lib/album/facts'
import {shelfOf} from '@/lib/album/life'
import {crestFor} from '@/lib/clubs/crest'
import type {WingInfo} from '@/lib/album/view'
import {AlbumHarness} from './Harness'
import {Shell} from '@/components/master/Shell'
import '../../album/album.css'
import '../../album/ritual.css'
import '../../album/hand.css'

/**
 * THE ALBUM drawn from fixtures (this environment has no live database): `?view=` is `out` (signed out), `new`
 * (first visit), `book` (a collector mid-album) or `envelope` (the tear ritual open). Every intent is answered in
 * memory by the same rules the database applies. `notFound()` on the live site, like every harness under `app/qa/`.
 */
async function factsOf(id:string){'use server';return qaAllowed()?{ok:true as const,data:stickerFacts(id)}:{ok:false as const,error:'closed'}}

export default function AlbumQaPage({searchParams}:{searchParams:{view?:string;today?:string}}){
 if(!qaAllowed())notFound()
 const C=albumClubs as unknown as Record<string,{name:string;primary:string;on:string;initials:string;code:string}>
 const wings:WingInfo[]=Object.entries(C).map(([id,c])=>({id,name:c.name,primary:c.primary,on:c.on,initials:c.initials,code:c.code,crest:crestFor(id)})).sort((a,b)=>a.name.localeCompare(b.name))
 return <Shell locale="en"><AlbumHarness today={searchParams.today??'2026-11-18'} view={searchParams.view??'book'} wings={wings} catalog={openToday(CATALOG,searchParams.today??'2026-11-18')} eras={ERAS} kits={KITS} pressed={PRESSED} aces={ACES} factsOf={factsOf} lives={[['panathinaikos',12,26],['hapoel-tel-aviv',9,7]].flatMap(([c,age,n])=>{const r=shelfOf(c as string,{cards:CATALOG.filter(x=>x[1]===c).slice(0,n as number).map(x=>x[0]),story:{state:{age}}});return r?[r.shelf]:[]})}/></Shell>
}
