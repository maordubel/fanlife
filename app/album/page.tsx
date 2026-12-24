import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {door} from '@/lib/features-server'
import {ACES,CATALOG,ERAS,KITS,PRESSED,openToday,openWings,readHall,readMe,readSigned,readStanding,signedIn,syncOpenWings} from '@/lib/album/server'
import {readLives} from '@/lib/album/life'
import {lifeOpen} from '@/lib/clubs/life/entry'
import {PILOTS,gamePath} from '@/lib/life/lock/pilots'
import {AlbumClient} from '@/components/album/AlbumClient'
import {slim} from '@/lib/album/view'
import {Shell} from '@/components/master/Shell'
import './album.css'
import './ritual.css'
import './hand.css'

export const dynamic='force-dynamic'
export const metadata:Metadata={title:'The Album · FAN LIFE',description:'A sticker album for every club: an envelope every day, two stickers inside, a wing for your club from its first season to today.',robots:{index:false}}

export default async function AlbumPage(){
 const d=await door('album');if(!d.open)notFound()
 const [wings,inside]=await Promise.all([openWings(d.preview),signedIn(),syncOpenWings()])
 const ids=new Set(wings.map(w=>w.id))
 const [lives,lifeDoor]=await Promise.all([inside?readLives().catch(()=>[]):[],lifeOpen()])
 // his life first: a season page made whole there may have just put an envelope on this table
 const [me,standing,hall,signed]=await Promise.all([inside?readMe():null,inside?readStanding():null,readHall(),inside?readSigned():null])
 // only what these clubs' open pages draw travels to the phone (the whole ledger was 280KB of the page)
 const catalog=openToday(CATALOG).filter(r=>ids.has(r[1])),seen=<T,>(from:Record<string,T>)=>Object.fromEntries(catalog.flatMap(r=>from[r[0]]===undefined?[]:[[r[0],from[r[0]]!]])) as Record<string,T>
 return <Shell locale="en"><AlbumClient wings={wings} catalog={catalog} eras={seen(ERAS)} kits={seen(KITS)} aces={ACES.filter(a=>ids.has(a.club))} standing={standing?.ok?standing.data:null} hall={hall.ok?hall.data:null} pressed={Object.fromEntries(Object.entries(seen(PRESSED)).map(([id,p])=>[id,slim(p)]))} me={me?.ok?me.data:null} signedIn={inside} signed={signed?.ok&&Array.isArray(signed.data)?signed.data:[]} profiles={d.features.profiles} lives={lives} lifeHrefs={lifeDoor?Object.fromEntries(PILOTS.map(c=>[c,gamePath(c)])):{}} error={me&&!me.ok?me.error:null}/></Shell>
}
