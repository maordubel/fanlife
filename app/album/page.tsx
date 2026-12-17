import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {door} from '@/lib/features-server'
import {ACES,CATALOG,ERAS,KITS,PRESSED,openToday,openWings,readHall,readMe,readSigned,readStanding,signedIn,syncOpenWings} from '@/lib/album/server'
import {AlbumClient} from '@/components/album/AlbumClient'
import {Shell} from '@/components/master/Shell'
import './album.css'
import './ritual.css'

export const dynamic='force-dynamic'
export const metadata:Metadata={title:'The Album · FAN LIFE',description:'A sticker album for every club: an envelope every day, two stickers inside, a wing for your club from its first season to today.',robots:{index:false}}

export default async function AlbumPage(){
 const d=await door('album');if(!d.open)notFound()
 const [wings,inside]=await Promise.all([openWings(d.preview),signedIn(),syncOpenWings()])
 const ids=new Set(wings.map(w=>w.id))
 const [me,standing,hall,signed]=await Promise.all([inside?readMe():null,inside?readStanding():null,readHall(),inside?readSigned():null])
 return <Shell locale="en"><AlbumClient wings={wings} catalog={openToday(CATALOG).filter(r=>ids.has(r[1]))} eras={ERAS} kits={KITS} aces={ACES.filter(a=>ids.has(a.club))} standing={standing?.ok?standing.data:null} hall={hall.ok?hall.data:null} pressed={PRESSED} me={me?.ok?me.data:null} signedIn={inside} signed={signed?.ok&&Array.isArray(signed.data)?signed.data:[]} profiles={d.features.profiles} error={me&&!me.ok?me.error:null}/></Shell>
}
