// Offline only. Inputs are the actual city-bench camera JPEGs, never mock-ups.
import sharp from 'sharp'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {contactSheetHtml} from './vendor/world-check-report.mjs'

const read=p=>JSON.parse(readFileSync(p,'utf8'))
const save=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2))
const clubs=['hapoel-tel-aviv','panathinaikos']
const round=n=>Number(n.toFixed(3))

export async function inspect(file){
  const {data,info}=await sharp(file).resize({width:320,withoutEnlargement:true}).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
  const n=info.width*info.height
  let sum=0,square=0,sat=0,dark=0,light=0
  for(let i=0;i<data.length;i+=3){
    const r=data[i],g=data[i+1],b=data[i+2],hi=Math.max(r,g,b)
    const y=(.2126*r+.7152*g+.0722*b)/255
    sum+=y;square+=y*y;sat+=hi?(hi-Math.min(r,g,b))/hi:0
    if(y<.02)dark++
    if(y>.985)light++
  }
  return {brightness:round(sum/n),contrast:round(Math.sqrt(Math.max(0,square/n-(sum/n)**2))),
    saturation:round(sat/n),blackPct:round(100*dark/n),whitePct:round(100*light/n)}
}

export async function review(out,baseline){
  const report=read(join(out,'report.json')),prior=baseline?read(baseline):null
  const hard=[],warn=[],shots=[],metrics=[],summary={}
  const quantile=(values,p)=>{
    const sorted=values.filter(Number.isFinite).sort((a,b)=>a-b)
    return sorted.length?sorted[Math.ceil(p*sorted.length)-1]:null
  }
  if(prior)for(const k of ['size','night','lite','year','gl'])if(prior[k]!==report[k])throw Error('Different baseline setting: '+k)
  for(const [club,c] of Object.entries(report.clubs)){
    if(!clubs.includes(club))throw Error('Unexpected district')
    if(!c.views.length)hard.push(club+' has no matching views')
    if(c.errors.length)hard.push(club+' browser errors: '+c.errors.length)
    const q=(key,p)=>quantile(c.views.map(v=>v[key]),p)
    summary[club]={views:c.views.length,submitMsP50:q('submitMs',.5),submitMsP95:q('submitMs',.95),
      callsP95:q('calls',.95),trianglesP95:q('triangles',.95)}
    const seen=new Set(), files=new Set()
    for(const v of c.views){
      if(!/^[a-z0-9_-]+\.jpg$/i.test(v.file)||seen.has(v.view)||files.has(v.file))throw Error('Invalid or duplicate view '+v.view)
      seen.add(v.view);files.add(v.file)
      const name=club+' / '+v.view,file=join(out,club,v.file),m=await inspect(file)
      if(v.doorDistance!=null && v.doorDistance<1)hard.push(name+' insufficient approach clearance')
      const previous=prior?.clubs[club]?.views.find(p=>p.view===v.view)
      const moved=previous && JSON.stringify(previous.camera)!==JSON.stringify(v.camera)
      const old=moved?undefined:previous
      if(moved)warn.push(name+' camera changed, cost comparison skipped')
      else if(prior&&!old)warn.push(name+' has no baseline')
      const delta=old?{calls:v.calls-old.calls,triangles:v.triangles-old.triangles}:null
      if(old&&(v.calls>old.calls*1.1||v.triangles>old.triangles*1.1))warn.push(name+' geometry cost rose over 10%')
      if(m.contrast<.025||!(v.calls>0&&v.triangles>0))hard.push(name+' blank or empty render')
      else if(m.contrast<.09||m.whitePct>6||m.blackPct>20)warn.push(name+' check exposure and contrast')
      shots.push({name:name+' · '+v.calls+' calls · '+v.triangles+' triangles',file,m})
      metrics.push({club,...v,...m,delta})
    }
    for(const v of prior?.clubs[club]?.views??[])if(!seen.has(v.view))warn.push(club+' missing '+v.view)
    storyboard(out,club,c.views,report)
  }
  if(!shots.length)hard.push('No images')
  for(const club of Object.keys(prior?.clubs??{}))if(!report.clubs[club])warn.push('Missing district '+club)
  const [W,H]=report.size.split('x').map(Number)
  const sheet=contactSheetHtml({target:'LIFE · '+report.year+(report.night?' night':' day')+' · '+(report.commit??'local'),W,H,softwareGL:true,hard,warn,shots,refMetrics:[],motion:[],toDataUrl:f=>'data:image/jpeg;base64,'+readFileSync(f).toString('base64')})
  writeFileSync(join(out,'review.html'),sheet.replace('aspect-ratio:16/9;object-fit:cover','aspect-ratio:'+W+'/'+H+';object-fit:contain').replace('<head>','<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">').replace('minmax(360px','minmax(min(100%,360px)'))
  const result={summary,measurement:"Per-view CPU submission in software GL, not device frame time",commit:report.commit,baseline:prior?.commit??null,hard,warn,metrics}
  save(join(out,'review.json'),result)
  console.table(summary)
  for(const line of [...hard,...warn])console.log(line)
  console.log('City review',shots.length,'images',hard.length,'errors',warn.length,'warnings')
  return result
}

// Editorial rough cut for review. Keep the actual streets and the player's future choices intact.
function storyboard(out,club,views,report){
  const route=views.filter(v=>v.view.startsWith('route'))
  const sequence=[views.find(v=>v.view==='over'),route[0],views.find(v=>v.view==='door-kiosk')??route[Math.floor(route.length/2)],views.find(v=>v.view==='door-ground')??route.at(-1)]
  const selected=[...new Set(sequence.filter(Boolean))]
  if(selected.length<2)return
  const dest=join(out,club,'board');mkdirSync(dest,{recursive:true})
  const beats=selected.map((v,i)=>{
    const src='shot-'+i+'.jpg';copyFileSync(join(out,club,v.file),join(dest,src))
    return {src,view:v.view,start:i*2,duration:2,check:['Readable skyline','Walking direction','Approach clear','Return control'][i]}
  })
  const duration=beats.length*2
  save(join(dest,'shots.json'),{club,year:report.year,commit:report.commit,duration,beats,skip:'return to current state',progress:false})
  const frames=beats.map((v,i)=>'<img class="clip" src="'+v.src+'" data-start="'+v.start+'" data-duration="2" data-track-index="'+i+'" alt="">').join('')
  writeFileSync(join(dest,'index.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>LIFE · '+club+'</title><style>body{margin:0;background:#111}main{position:relative;width:100vw;height:100vh}img{position:absolute;width:100%;height:100%;object-fit:contain}</style></head><body><main data-composition-id="main" data-start="0" data-width="1920" data-height="1080" data-duration="'+duration+'">'+frames+'</main><script>document.querySelectorAll("img").forEach((el,i)=>el.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.92},{opacity:0}],{delay:i*2000,duration:2000,fill:"both"}))</script></body></html>')
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const r=await review(process.argv[2]||process.env.BENCH_OUT||'/tmp/life-city-bench',process.env.BENCH_BASELINE)
  if(r.hard.length)process.exitCode=1
}

