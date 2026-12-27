import {notFound} from 'next/navigation'
import {LifeCareer,LifeJob} from '@/components/legends/LifeSeat'
import {LegendDoorsProvider} from '@/components/legends/CardLinks'
import {Shell} from '@/components/master/Shell'
import {crestFor} from '@/lib/clubs/crest'
import {livery,wearLivery} from '@/lib/club-livery'
import {door} from '@/lib/features-server'
import {LEGENDS_RULES as R} from '@/lib/legends/config'
import {clubKit,withHighlights} from '@/lib/legends/kits'
import {viewer} from '@/lib/legends/owner'
import {seatCareer} from '@/lib/legends/seat'
import {decadesOf,legendsReadyFor} from '@/lib/legends/server'
import {careerShirts} from '@/lib/legends/shirts'
import {canSave,markEntered,ownerIndex,readCareer} from '@/lib/legends/store'
import {careerView} from '@/lib/legends/view'
import words from '@/messages/legends/seat.json'
import '../../all-football.css'
import '../styles'
export const dynamic='force-dynamic'
export const metadata={title:'Legends Manager · LIFE',robots:{index:false}}

/** LEGENDS MANAGER as LIFE's café opens it: his own club's career, or the chair waiting for him (rule life-manager-at-the-cafe) */
export default async function Page({searchParams}:{searchParams:{club?:string;lang?:string}}){
 const club=typeof searchParams.club==='string'&&/^[a-z0-9-]{2,60}$/.test(searchParams.club)?searchParams.club:'',lang=searchParams.lang==='he'||searchParams.lang==='el'?searchParams.lang:'en'
 if(!club||!(await door('fanLeague')).open)notFound()
 const owner=await viewer(false),rows=owner?(await ownerIndex(owner)).careers:[],mine=seatCareer(rows,club),cur=mine?await readCareer(mine.id):null
 const wear={className:'af lgm lgm-in',style:wearLivery(livery(club))}
 if(owner&&cur&&cur.career.owner===owner){
  void markEntered(owner,cur.career.id).catch(()=>{})
  const [initial,kit,shirts]=await Promise.all([withHighlights(careerView(cur.career),cur.career),clubKit(club),careerShirts(club)])
  return <Shell seat locale="en"><main id="main" {...wear}>
   <LegendDoorsProvider doors={{profiles:false,archives:[],stickers:{}}}><LifeCareer initial={initial} wardrobe={kit?.wardrobe??{home:[],away:[]}} decades={decadesOf(cur.career)} shirts={shirts}/></LegendDoorsProvider>
  </main></Shell>
 }
 const it=await legendsReadyFor(club),active=rows.filter(r=>r.status==='active'),crest=crestFor(club)
 return <Shell seat locale="en"><main id="main" {...wear}>
  <LifeJob club={club} lang={lang} dir={lang==='he'?'rtl':'ltr'} words={words[lang]} open={!!it&&it.verdict==='READY'&&!it.held&&canSave()} others={active.length>=R.maxActiveCareers?active.map(r=>({id:r.id,name:r.name??r.clubName})):[]}
   // eslint-disable-next-line @next/next/no-img-element -- a crest ships exactly as recorded in the crest register
   crest={crest?<img src={crest} alt="" width={92} height={92}/>:null}/>
 </main></Shell>
}
