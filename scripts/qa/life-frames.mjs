// throwaway probe: how much graphics memory the opening takes on a phone, per quality. Never merged.
import {spawn} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {chromium} from 'playwright'
const KEY='qa-owner-key-1234567890',port='3217',base=`http://localhost:${port}`,out=process.env.QA_OUT||'/tmp/life-frames';mkdirSync(out,{recursive:true})
const shim=readFileSync(new URL('./shim.js',import.meta.url),'utf8'),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',port],{env:{...process.env,FAN_LIFE_ADMIN_KEY:KEY,FAN_LIFE_DATA_DIR:mkdtempSync(path.join(tmpdir(),'p-'))},stdio:'ignore'})
const rep=[];let browser
try{
 for(let n=0;n<240;n++){try{if((await fetch(base)).status<500)break}catch{}await sleep(500)}
 browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info']})
 const login=await browser.newContext(),lp=await login.newPage();await lp.goto(base+'/master/login',{waitUntil:'load'});await lp.fill('#owner-key',KEY)
 await Promise.all([lp.waitForURL(u=>!String(u).includes('/login'),{timeout:120000}),lp.click('button[type=submit]')]);const cookies=await login.cookies();await login.close()
 const one=async({q,mode})=>{
  const ctx=await browser.newContext({viewport:{width:390,height:664},deviceScaleFactor:3,hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'})
  await ctx.addCookies(cookies);await ctx.addInitScript({content:shim});await ctx.addInitScript(q=>{try{localStorage.setItem('fanlife.life.hood.settings.v1',JSON.stringify({sound:false,phoneHigh:true,quality:q,voices:false,captions:true,lang:'en'}))}catch{}},q)
  const p=await ctx.newPage(),errs=[],line=[];p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,600)));p.on('crash',()=>errs.push('TAB CRASH'))
  const st=()=>p.evaluate(()=>{const M=window.__mem,f=x=>Math.round(x/1e6),g=window.__hoodGl?.();return{path:location.pathname,tex:f(M.tex),buf:f(M.buf),rb:f(M.rb),peak:f(M.peak),ctx:M.ctx,lost:M.lost,js:f(performance.memory?.usedJSHeapSize||0),scale:g?.scale,textures:g?.textures,geometries:g?.geometries,tri:g?.triangles,canvas:[...document.querySelectorAll('canvas')].map(c=>c.width+'x'+c.height).slice(0,4),sizes:M.sizes?.()}}).catch(e=>({err:String(e).slice(0,200)}))
  const t0=Date.now()
  try{
   if(mode==='qa')await p.goto(`${base}/qa/life-world?start=play&club=hapoel-tel-aviv&city=1&quality=${q}`,{waitUntil:'domcontentloaded',timeout:300000})
   else{await p.goto(base+'/life',{waitUntil:'load',timeout:120000});await sleep(4000);const txt=[]
    for(let k=0;k<4&&!/clubs\//.test(p.url());k++){txt.push(await p.evaluate(()=>{const n=[...document.querySelectorAll('input[type=text],input:not([type])')].find(x=>x.offsetParent);if(n&&!n.value){const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(n,'Test');n.dispatchEvent(new Event('input',{bubbles:true}))}const b=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&!x.disabled),t=b.map(x=>x.textContent.trim().slice(0,30));b.find(x=>/new life|new game|start|continue|enter|play/i.test(x.textContent))?.click();return t}).catch(e=>String(e).slice(0,80)));await sleep(5000)}
    line.push({clicked:txt,url:p.url()})}
   let calm=0
   while(Date.now()-t0<600000&&calm<4){await sleep(15000);const s=await st();line.push({s:Math.round((Date.now()-t0)/1000),...s,sizes:undefined});const up=s.textures>0&&line.length>3&&line.at(-2)?.tex===s.tex;calm=up?calm+1:0}
   const end=await st();line.push({end:true,...end});await p.screenshot({path:path.join(out,`${mode}-${q}.png`),timeout:200000}).catch(()=>{})
  }catch(e){errs.push('FATAL '+String(e).slice(0,300))}
  rep.push({q,mode,line,errs});console.log('PROBE',JSON.stringify({q,mode,last:line.at(-1),errs}).slice(0,3500));await ctx.close()}
 const queue=[{q:'high',mode:'life'},{q:'lite',mode:'life'},{q:'high',mode:'qa'}]
 await Promise.all([0,1].map(async()=>{for(let f;(f=queue.shift());)await one(f)}))
}catch(e){rep.push({fatal:String(e).slice(0,400)})}finally{writeFileSync(path.join(out,'report.json'),JSON.stringify(rep,null,1));await browser?.close();server.kill('SIGTERM')}
