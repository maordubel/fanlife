// throwaway probe: the opening in Apple's engine (WebKit) and in Chromium at a phone's size: process memory, canvases held, errors. Never merged.
import {spawn,execSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import http from 'node:http'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {chromium,webkit} from 'playwright'
execSync('npx playwright install --with-deps webkit',{stdio:'inherit'})
const KEY='qa-owner-key-1234567890',port='3217',base=`http://localhost:${port}`,out=process.env.QA_OUT||'/tmp/life-frames';mkdirSync(out,{recursive:true})
const shim=readFileSync(new URL('./shim.js',import.meta.url),'utf8')+`;(()=>{const all=[];const o=document.createElement.bind(document);document.createElement=(n,...a)=>{const e=o(n,...a);if(String(n).toLowerCase()==='canvas')all.push(new WeakRef(e));return e};window.__held=()=>{let mb=0,n=0;for(const r of all){const c=r.deref();if(c&&c.width*c.height>1){n++;mb+=c.width*c.height*4/1e6}}return{n,mb:Math.round(mb)}}})()`
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const rss=re=>{let t=0;for(const p of readdirSync('/proc'))if(/^\d+$/.test(p))try{const c=readFileSync(`/proc/${p}/cmdline`,'utf8');if(re.test(c))t+=Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${p}/status`,'utf8'))?.[1]||0)}catch{}return Math.round(t/1024)}
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p',port],{env:{...process.env,FAN_LIFE_ADMIN_KEY:KEY,FAN_LIFE_DATA_DIR:mkdtempSync(path.join(tmpdir(),'p-'))},stdio:'ignore'})
// WebKit keeps no Secure cookie on http: this door adds the owner's cookie on the way
let COOKIE='';http.createServer((q,a)=>{const u=http.request({host:'localhost',port,path:q.url,method:q.method,headers:{...q.headers,cookie:[q.headers.cookie,COOKIE].filter(Boolean).join('; ')}},x=>{a.writeHead(x.statusCode,x.headers);x.pipe(a)});u.on('error',()=>{try{a.destroy()}catch{}});q.pipe(u)}).listen(3218)
const door='http://localhost:3218',rep=[]
const save=()=>writeFileSync(path.join(out,'report.json'),JSON.stringify(rep,null,1))
async function one({engine,q,mode}){
 const wk=engine==='webkit',row={engine,q,mode,line:[],errs:[]};rep.push(row);let browser
 try{
  browser=wk?await webkit.launch():await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  const ctx=await browser.newContext({viewport:{width:390,height:664},deviceScaleFactor:3,hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159.0.0.0 Mobile/15E148 Safari/604.1'})
  await ctx.addInitScript({content:shim});await ctx.addInitScript(q=>{try{localStorage.setItem('fanlife.life.hood.settings.v1',JSON.stringify({sound:false,quality:q,voices:false,captions:true,lang:'en'}))}catch{}},q)
  const p=await ctx.newPage();p.on('pageerror',e=>row.errs.push(String(e.stack||e).slice(0,700)));p.on('crash',()=>row.errs.push('TAB CRASH'));p.on('console',m=>{if(m.type()==='error'&&row.errs.length<40)row.errs.push('c: '+m.text().slice(0,300))})
  const re=wk?/WebKitWebProcess|WPEWebProcess/:/--type=(renderer|gpu-process)/
  const st=()=>Promise.race([sleep(20000).then(()=>({busy:true})),p.evaluate(()=>{const M=window.__mem||{},f=x=>Math.round((x||0)/1e6);let box=null;try{const b=JSON.parse(localStorage.getItem('fanlife.life.hood.box.v1'));box={steps:b.steps.slice(-6).map(x=>x.s+'@'+Math.round(x.t/1000)),last:b.last?.n}}catch{}return{path:location.pathname,tex:f(M.tex),rb:f(M.rb),buf:f(M.buf),peak:f(M.peak),ctx:M.ctx,lost:M.lost,held:window.__held?.(),canvas:[...document.querySelectorAll('canvas')].map(c=>c.width+'x'+c.height).slice(0,4),box,text:document.body.innerText.slice(0,120)}}).catch(e=>({err:String(e).slice(0,200)}))])
  const t0=Date.now()
  if(mode==='qa')await p.goto(`${base}/qa/life-world?start=play&club=hapoel-tel-aviv&city=1&quality=${q}`,{waitUntil:'domcontentloaded',timeout:300000})
  else{await p.goto(door+'/life',{waitUntil:'load',timeout:120000});await sleep(4000)
   for(let k=0;k<4&&!/clubs\//.test(p.url());k++){await p.evaluate(()=>{const n=[...document.querySelectorAll('input[type=text],input:not([type])')].find(x=>x.offsetParent);if(n&&!n.value){const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(n,'Test');n.dispatchEvent(new Event('input',{bubbles:true}))}const b=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&!x.disabled);b.find(x=>/new life|new game|start|continue|enter|play/i.test(x.textContent))?.click()}).catch(()=>{});await sleep(5000)}}
  let peak=0;const tick=setInterval(()=>{peak=Math.max(peak,rss(re))},1000)
  while(Date.now()-t0<540000){await sleep(8000);const s=await st();row.line.push({s:Math.round((Date.now()-t0)/1000),rss:rss(re),rssPeak:peak,...s});save();if(p.isClosed()||row.errs.includes('TAB CRASH'))break}
  clearInterval(tick);await p.screenshot({path:path.join(out,`${engine}-${mode}-${q}.png`),timeout:120000}).catch(e=>row.errs.push('shot '+String(e).slice(0,100)))
 }catch(e){row.errs.push('FATAL '+String(e).slice(0,400))}finally{save();await browser?.close().catch(()=>{})}
 console.log('PROBE',JSON.stringify({engine,q,mode,last:row.line.at(-1),errs:row.errs.slice(0,8)}).slice(0,3500))
}
async function login(){const b=await chromium.launch(),ctx=await b.newContext()
  const lp=await ctx.newPage();await lp.goto(base+'/master/login',{waitUntil:'load'});await lp.fill('#owner-key',KEY);await Promise.all([lp.waitForURL(u=>!String(u).includes('/login'),{timeout:120000}),lp.click('button[type=submit]')]);await lp.close()
  COOKIE=(await ctx.cookies()).map(c=>c.name+'='+c.value).join('; ');await b.close()}
try{for(let n=0;n<240;n++){try{if((await fetch(base)).status<500)break}catch{}await sleep(500)}
 await login();for(const j of [{engine:'webkit',q:'high',mode:'life'}])await one(j)
}finally{save();server.kill('SIGTERM')}
