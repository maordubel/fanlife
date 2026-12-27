/** node scripts/life/pose/archive.mjs [output-directory] */
import {openBench} from './bench.mjs'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'

const dest=process.argv[2] || 'out/hta-archive'
mkdirSync(dest,{recursive:true})
const bench=await openBench()
try {
 const {page}=bench
 const missing=await page.evaluate(()=>window.__pose.missingPortraits())
 if(missing.length)throw Error('Missing designs: '+missing.join(', '))
 const ids=await page.evaluate(()=>window.__pose.archive)
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',m=>{if(m.type()==='error'&&/shader|GL_INVALID|WebGLProgram/i.test(m.text())) errors.push(m.text())})
 const cell=420
 for(let start=0;start<ids.length;start+=3){
  const row=ids.slice(start,start+3)
  const w=row.length*cell, layers=[]
  for(const view of ['head','full']){
   const h=view==='head'?cell:Math.round(2.05*cell)
   await page.setViewportSize({width:w,height:h})
   const data=await page.evaluate(async opts=>{
    await window.__pose.shoot(opts)
    return document.querySelector('canvas').toDataURL()
   },{who:row.map(archive=>({archive,cast:'father',height:1.75,club:'hapoel-tel-aviv'})),
      seconds:.58,pose:{idle:'loose',speed:0},yaw:.1,view,w,h})
   if(errors.length)throw Error(errors.join('\n'))
   const buf=Buffer.from(data.split(',')[1],'base64')
   layers.push({input:buf,left:0,top:view==='head'?0:cell+44})
   for(const [i,id] of row.entries())await sharp(buf).extract({left:i*cell,top:0,width:cell,height:h}).webp({quality:93}).toFile(join(dest,id+'-'+view+'.webp'))
  }
  const labels=row.map((id,i)=>'<text x="'+cell*(i+.5)+'" y="29" fill="white" font-size="17" font-family="Arial" text-anchor="middle" font-weight="bold">'+id.replaceAll('-',' ').toUpperCase()+'</text>').join('')
  layers.push({input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="44">'+labels+'</svg>'),left:0,top:cell})
  await sharp({create:{width:w,height:cell+44+Math.round(2.05*cell),channels:3,background:'#18202a'}}).composite(layers).png().toFile(join(dest,'LIFE-History-'+(1+start/3)+'.png'))
 }
}finally{await bench.close()}
