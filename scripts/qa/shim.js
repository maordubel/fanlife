(() => {
 const M=window.__mem={tex:0,buf:0,rb:0,peak:0,ctx:0,lost:0,n:0},up=()=>{const t=M.tex+M.buf+M.rb;if(t>M.peak)M.peak=t}
 const bpp=(i)=>({0x8058:4,0x8C43:4,0x881A:8,0x8814:16,0x8229:1,0x822B:2,0x81A6:4,0x81A5:2,0x88F0:4,0x8CAC:4,0x822D:2,0x822F:4,0x8C3A:4,0x8051:3,0x8C41:3})[i]||4
 const P=WebGL2RenderingContext.prototype,bound=new WeakMap(),tx=new Map(),bf=new Map(),rbm=new Map(),un=new WeakMap()
 const wrap=(n,f)=>{const o=P[n];P[n]=function(...a){const r=o.apply(this,a);try{f.call(this,a,r)}catch{}return r}}
 wrap('activeTexture',function(a){un.set(this,a[0])}); const slot=(g,t)=>{const m=bound.get(g)||{};bound.set(g,m);return (un.get(g)||33984)+':'+((t>=0x8515&&t<=0x851A)?0x8513:t)}
 wrap('bindTexture',function(a){(bound.get(this)||(bound.set(this,{}),bound.get(this)))[slot(this,a[0])]=a[1]})
 const cur=(g,t)=>(bound.get(g)||{})[slot(g,t)]
 const setT=(t,k,v)=>{const m=tx.get(t)||new Map();tx.set(t,m);M.tex+=v-(m.get(k)||0);m.set(k,v);up()}
 const SZ=new Map();M.sizes=()=>{const o={};for(const m of tx.values()){let v=0;for(const x of m.values())v+=x;const k=[...m.values()].length?Math.round(v/1e5)/10+'MB':'0';o[k]=(o[k]||0)+1}return Object.entries(o).sort((a,b)=>parseFloat(b[0])*b[1]-parseFloat(a[0])*a[1]).slice(0,14)};wrap('texStorage2D',function(a){let v=0,w=a[3],h=a[4];for(let i=0;i<a[1];i++){v+=w*h*bpp(a[2]);w=Math.max(1,w>>1);h=Math.max(1,h>>1)}setT(cur(this,a[0]),'s',v*(a[0]===0x8513?6:1))})
 wrap('texStorage3D',function(a){setT(cur(this,a[0]),'s',a[3]*a[4]*a[5]*bpp(a[2])*(a[1]>1?1.33:1))})
 wrap('texImage2D',function(a){let w,h;if(a.length>=9){w=a[3];h=a[4]}else{const s=a[5];w=s.videoWidth||s.width;h=s.videoHeight||s.height}setT(cur(this,a[0]),a[0]+':'+a[1],w*h*bpp(a[2]))})
 wrap('generateMipmap',function(a){const t=cur(this,a[0]),m=tx.get(t);if(m&&!m.has('s')){let v=0;for(const[k,x]of m)if(k!=='mip')v+=x;setT(t,'mip',v/3)}})
 wrap('deleteTexture',function(a){const m=tx.get(a[0]);if(m){for(const v of m.values())M.tex-=v;tx.delete(a[0])}})
 const cb={};wrap('bindBuffer',function(a){cb[a[0]]=a[1]});wrap('bufferData',function(a){const b=cb[a[0]],v=typeof a[1]==='number'?a[1]:(a[1]?.byteLength||0);M.buf+=v-(bf.get(b)||0);bf.set(b,v);up()});wrap('deleteBuffer',function(a){M.buf-=bf.get(a[0])||0;bf.delete(a[0])})
 let rb;wrap('bindRenderbuffer',function(a){rb=a[1]});const srb=v=>{M.rb+=v-(rbm.get(rb)||0);rbm.set(rb,v);up()};wrap('renderbufferStorage',function(a){srb(a[2]*a[3]*bpp(a[1]))});wrap('renderbufferStorageMultisample',function(a){srb(a[3]*a[4]*bpp(a[2])*a[1])});wrap('deleteRenderbuffer',function(a){M.rb-=rbm.get(a[0])||0;rbm.delete(a[0])})
 const gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...r){const c=gc.call(this,t,...r);if(/webgl/.test(t)&&c&&!this.__c){this.__c=1;M.ctx++;this.addEventListener('webglcontextlost',()=>M.lost++)}return c}
})()
