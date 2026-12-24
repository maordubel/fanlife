// the paper map of the cafe's board, for room.py: node scripts/life/blender/cafe/europe.mjs <folder with sharp installed> <europe.png>
// prints where the pins of the picture stand, in pixels of the map
import {createRequire} from 'node:module';import path from 'node:path';import fs from 'node:fs'
const r=createRequire(path.resolve('package.json')),sharp=createRequire(path.resolve(process.argv[2],'x.js'))('sharp')
const {geoPath,geoConicConformal}=await import(r.resolve('d3-geo')),{feature,mesh}=await import(r.resolve('topojson-client')),w=JSON.parse(fs.readFileSync(r.resolve('world-atlas/countries-110m.json')))
const W=1250,H=950,p=geoConicConformal().rotate([-15,0]).center([0,50]).parallels([36,62]).scale(1150).translate([W/2-10,H/2]).clipExtent([[0,0],[W,H]]),g=geoPath(p),land=feature(w,w.objects.land),b=mesh(w,w.objects.countries,(a,c)=>a!==c)
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#b9c9c8"/><path d="${g(land)}" fill="#ece3cd" stroke="#6b7a78" stroke-width="3"/><path d="${g(b)}" fill="none" stroke="#a39a86" stroke-width="2"/><rect x="10" y="10" width="${W-20}" height="${H-20}" fill="none" stroke="#6b7a78" stroke-width="4"/></svg>`
await sharp(Buffer.from(svg)).png().toFile(process.argv[3]);for(const [n,c] of Object.entries({ath:[23.7,38],tlv:[34.8,32],lon:[0,51.5],mil:[9.2,45.5],mad:[-3.7,40.4],ber:[13.4,52.5],lis:[-9.1,38.7],bel:[20.4,44.8],par:[2.3,48.9]}))console.log(n,p(c).map(Math.round).join())
