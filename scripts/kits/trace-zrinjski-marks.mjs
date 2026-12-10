import {writeFileSync} from 'node:fs'
import sharp from 'sharp'

// Measure shapes already printed on the archived front. The photograph is never modified.
const source = 'public/kits/zrinjski-mostar/fka-2023-24-home.webp'
async function trace(left, top, width, height) {
  const size = {width:160,height:Math.round(160*height/width)}
  const data = await sharp(source).extract({left,top,width,height}).resize(size.width,size.height).ensureAlpha().raw().toBuffer()
  const path = []
  for (let y=0;y<size.height;y++) {
    let start = -1
    for (let x=0;x<=size.width;x++) {
      const o=4*(y*size.width+x),[red,green,blue,alpha]=data.subarray(o,o+4)
      const active=x<size.width&&alpha>200&&red>88&&red>green*1.28&&red>blue*1.22
      if(active&&start===-1)start=x
      else if(!active&&start!==-1){
        path.push('M'+start+' '+y+'h'+(x-start)+'v1h-'+(x-start)+'z')
        start=-1
      }
    }
  }
  return {...size,path:path.join('')}
}
const sponsor = await trace(300,270,180,145)
const maker = await trace(255,157,49,65)
const evidence = 'https://www.footballkitarchive.com/hsk-zrinjski-2023-24-home-kit-168611/'
writeFileSync('content/manual/kit-marks-zrinjski-mostar.json',JSON.stringify({evidence,sponsor,maker},null,2)+'\n')
