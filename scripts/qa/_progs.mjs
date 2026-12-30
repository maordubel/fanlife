import {chromium,devices} from 'playwright'; import fs from 'fs'
const [,,name,club='hapoel-tel-aviv',film='0']=process.argv, base='http://127.0.0.1:3229', S='/tmp/claude-0/s/777964398974/scratchpad'
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const c=await b.newContext({...devices['iPhone 14'],deviceScaleFactor:1}), p=await c.newPage()
await p.goto(base+'/master/login'); await p.fill('#owner-key','gate-owner-key-0123456789'); await Promise.all([p.waitForURL(u=>!String(u).includes('/login')),p.click('button[type=submit]')])
await p.addInitScript(()=>{ try{localStorage.setItem('fanlife.life.hood.settings.v1',JSON.stringify({sound:false,quality:'high',voices:false,captions:true,lang:'en'}))}catch{}
 const P=WebGL2RenderingContext.prototype,src=new WeakMap(),att=new WeakMap(); window.__pr=[]
 const a=P.shaderSource; P.shaderSource=function(s,t){src.set(s,t);return a.call(this,s,t)}
 const q=P.attachShader; P.attachShader=function(pr,s){const l=att.get(pr)||[];l.push(src.get(s));att.set(pr,l);return q.call(this,pr,s)}
 const l=P.linkProgram; P.linkProgram=function(pr){window.__pr.push({t:Math.round(performance.now()),scr:window.__hoodShell?.screen??'boot',bar:document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')??null,s:att.get(pr)});return l.call(this,pr)}
 const cs=P.compileShader; })
await p.goto(`${base}/qa/life-world?club=${club}&quality=high&start=${film==='1'?'title&filmwait=1&filmrate=1.01':'play'}&clock=17:00`,{waitUntil:'domcontentloaded',timeout:240000})
if(film==='1'){ await p.waitForFunction(()=>window.__hoodShell?.screen==='title',null,{timeout:300000,polling:500}); await p.evaluate(()=>window.__hoodShell.go({t:'new'})); await p.waitForSelector('form'); await p.evaluate(()=>document.querySelector('form').requestSubmit()); await p.waitForFunction(()=>+(document.querySelector('[data-life="hood-opening"]')?.dataset.t??0)>1,null,{timeout:300000,polling:500}) }
else { await p.waitForFunction(()=>['playing','dialogue','story'].includes(window.__hoodShell?.screen),null,{timeout:300000,polling:500}); await p.waitForTimeout(3000) }
fs.writeFileSync(`${S}/p/${name}.progs.json`,JSON.stringify(await p.evaluate(()=>window.__pr))); console.log(name,'done'); await b.close()
