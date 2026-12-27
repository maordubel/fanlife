import * as T from 'three'
import {pictureOf} from './pictures'

export type Plate = {
 id:string; width:number; jaw:number; length:number; nose:number; neck:number
 hairline:number; hair:string; collar:string; curls?:boolean
 /** short dense curls of his own, down to this line of the picture at the forehead (px); thin wire glasses */ close?:number; glasses?:boolean
}
const maps=new Map<string,T.Texture>()
type Keep=<D extends {dispose():void}>(d:D)=>D

/** Yosef's own ink on both upper arms: drawn into the skin he wears, nothing of his head. (His head is built as everybody's
 *  is: a cut-out photograph beside built heads read as another game: owner, 27.12.2026.) */
export function inkYosef(root:T.Object3D,keep:Keep) {
 root.traverse(node=>{
 const m=node as T.SkinnedMesh
 if(m.name!=='Body'||!m.isSkinnedMesh)return
 if(Array.isArray(m.material))return
 const g=keep(m.geometry.clone());m.geometry=g; const pos=g.attributes.position!
 const buff=new Float32Array(pos.count*3)
 for(let side of ['l','r']){
 const i=m.skeleton.bones.findIndex(b=>b.name==='upperarm_'+side)
 if(i<0)continue
 const tr=m.skeleton.boneInverses[i]!.clone().multiply(m.bindMatrix)
 for(let k=0;k<pos.count;k++){
 let v=new T.Vector3().fromBufferAttribute(pos,k).applyMatrix4(tr)
 if(Math.hypot(v.x,v.z)<.105&&v.y>.045&&v.y<.31)buff.set([v.x,v.y,side==='l'?1:-1],3*k)
 }}
 g.setAttribute('ink',new T.BufferAttribute(buff,3))
 const original=m.material as T.MeshStandardMaterial
 const mat=keep(original.clone()), prev=original.onBeforeCompile
 m.material=mat
 mat.customProgramCacheKey=()=>original.customProgramCacheKey()+'-yosef-ink'
 mat.onBeforeCompile=(sh,r)=>{prev.call(mat,sh,r);sh.vertexShader='attribute vec3 ink;varying vec3 vInk;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vInk=ink;')
 sh.fragmentShader='varying vec3 vInk;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if(abs(vInk.z)>.99){vec2 a=vec2(vInk.x,vInk.y-.215)*40.;float ring=abs(length(a)-.86);float diamond=abs(abs(a.x)+abs(a.y)-.94);float line=abs(a.y-.24*sin(6.*a.x))+.9*max(0.,abs(a.x)-.68);float d=min(vInk.z>0.?ring:diamond,line);diffuseColor.rgb*=mix(vec3(.18,.22,.24),vec3(1.),smoothstep(.055,.105,d));}')};mat.needsUpdate=true
 })
}

/** The archive's stills only (scripts/life/pose/history.ts): one cropped plate, in source pixels relative to the midpoint of the eyes. */
export function mountPortrait(root:T.Object3D,fine:readonly T.Object3D[],keep:Keep,lite:boolean,plate:Plate) {
 const V=T.Vector3,bone=root.getObjectByName('head'),group=new T.Group()
 const left=root.getObjectByName('eye_l'),right=root.getObjectByName('eye_r')
 const torso=root.getObjectByName('spine_03')||root.getObjectByName('neck_01')
 if(!bone||!left||!right||!torso)return
 root.updateWorldMatrix(true,true)
 const L=root.worldToLocal(left.getWorldPosition(new V)),R=root.worldToLocal(right.getWorldPosition(new V))
 const unit=L.distanceTo(R)/176
 if(!Number.isFinite(unit)||unit<=0)return
 group.name=plate.id
 group.position.copy(L).lerp(R,.5);group.scale.setScalar(unit*.954);group.position.y+=unit*7
 const fallback=new Set<T.Object3D>(fine)
 root.traverse(m=>{if((m as T.Mesh).isMesh&&/^(Head|Eyes|Brows|Lashes|Teeth|Tongue|Hair|Groom|Wisps|Whiskers|Acc_beard|Acc_moustache)/i.test(m.name))fallback.add(m)})
 const map=maps.get(plate.id) ?? pictureOf('/life/assets/faces/'+plate.id+'.webp',t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8})
 maps.set(plate.id,map)

 root.add(group)
 const rows=[[16,1,-178,-180],[26,68,-111,-261],[52,122,-52,-340],[95,165,-7,-400],[146,190,20,-442],[210,199,34,-466],[260,199,40,-472],[308,195,43,-468],[348,190,34,-456],[390,188,37,-435],[435,183,40,-408],[485,175,42,-368],[525,170,47,-323],[558,164,45,-286],[593,151,36,-237],[630,130,38,-180],[663,98,36,-116],[687,65,21,-72],[698,30,1,-35],[700,1,-16,-18]]

function interp(y:number,k:number){
 let i=0;while(i<rows.length-2&&rows[i+1]![0]!<y)i++
 let a=rows[i]!,b=rows[i+1]!,c=rows[Math.max(0,i-1)]!,d=rows[Math.min(rows.length-1,i+2)]!,h=b[0]!-a[0]!,t=(y-a[0]!)/h
 return a[k]!+(b[k]!-a[k]!)*t*t*(3-2*t)+h*t*(1-t)*((1-t)*(b[k]!-c[k]!)/(b[0]!-c[0]!)-t*(d[k]!-a[k]!)/(d[0]!-a[0]!))
}
const bell=(a:number,b:number)=>Math.exp(-a*a-b*b),ss=T.MathUtils.smoothstep
const pts=[],uv=[],idx=[],mix=[],N=lite?84:144,M=lite?80:136
for(let j=0;j<=M;j++){
 let y=16+684*j/M,w=interp(y,1),front=interp(y,2),back=interp(y,3),cz=(front+back)*.5
 for(let i=0;i<=N;i++){
 let theta=(i/N-.5)*Math.PI*2,t=Math.cos(theta),x=w*Math.sin(theta),a=Math.abs(x)
 let z=cz+(front-cz)*Math.sign(t)*Math.pow(Math.abs(t),1-.26*ss(t,0,.7)*ss(y,120,240))
 let Y=345-y+ss(y,440,681)*(1-ss(t,-.85,.89))*25*(1-ss(y,640,700))
 if(t>0){
 z+=ss(t,0,.38)*(44*bell(x/34,(y-424)/76)+24*bell(x/33,(y-451)/32)+24*bell((a-34)/20,(y-462)/18)+12*bell(x/22,(y-349)/54)-14*bell((a-87)/47,(y-349)/23)+14*bell((a-95)/62,(y-408)/37)+10*bell((a-80)/55,(y-312)/17)+9*bell(x/61,(y-533)/13)+11*bell(x/58,(y-563)/14)-5*bell(x/53,(y-550)/6)+10*bell(x/69,(y-633)/41))
 }
 Y+=ss(y,640,700)*9;if(plate){
   const jaw=ss(y,415,630)
   z+=(plate.nose-1)*ss(t,0,.7)*66*bell(x/38,(y-429)/64)
   pts.push(x*plate.width*(1+jaw*(plate.jaw-1)),Y*plate.length,z)
 }else pts.push(x,Y,z);uv.push((256+x)/512,1-y/768);mix.push(t)
 if(i&&j){let k=j*(N+1)+i;idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1)}
 }}
const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('angleY',new T.Float32BufferAttribute(mix,1));geo.computeVertexNormals()
const mat=new T.MeshStandardMaterial({map,roughness:.76})
if(plate)mat.customProgramCacheKey=()=>plate.id
mat.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec3 localPos; varying float fc; attribute float angleY;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localPos=position;fc=angleY;')
 sh.fragmentShader='varying vec3 localPos; varying float fc;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec3 q=localPos;float y=345.-q.y;float ax=abs(q.x);
 float noise=fract(sin(dot(floor(q*1.6),vec3(31.3,17.4,49.5)))*4233.32);
vec3 base=textureLod(map,vMapUv,2.65).rgb;
 float eye=1.-smoothstep(.42,1.1,length(vec2((ax-86.)/65.,(y-348.)/30.)));
 float lips=1.-smoothstep(.3,1.,length(vec2(q.x/90.,(y-550.)/24.)));
 float key=max(eye,lips*.68);
 vec3 photo=mix(base,diffuseColor.rgb,.115+.55*key);
 float Y0=dot(photo,vec3(.27,.58,.15));
 float skinW=smoothstep(.038,.19,Y0)*(1.-.7*key);
 vec3 pigment=vec3(.414,.207,.142);
 vec3 tint=mix(photo,vec3(Y0),.14)*vec3(.91,.97,1.);
 diffuseColor.rgb=mix(tint,pigment,.57*skinW);
 float fade=smoothstep(.04,.62,fc);
 float scalp=1.-smoothstep(281.,332.,y+q.z*.39+noise*14.);
 float beard=smoothstep(458.,525.,y+noise*21.+15.*sin(q.z*.034))*smoothstep(-230.,-146.,q.z);
 vec3 grain=texture2D(map,vec2((192.+fract((q.x+q.z*.6)/129.)*127.)/512.,1.-(41.+fract(q.y/46.)*48.)/768.)).rgb;
 vec3 side=mix(vec3(.407,.211,.144)*(.985+.03*noise),(.012+min(grain,vec3(.033))*.59)*vec3(1.,.79,.65)*(.91+.14*noise),max(scalp,beard));
 fade*=1.-smoothstep(448.,540.,y)*(1.-smoothstep(.19,.62,fc));
 float hline=smoothstep(85.,133.,y+7.*sin(q.x*.1)+noise*9.);
 fade*=mix(smoothstep(.34,.86,fc)*.42,1.,hline);
 if(y<122.)diffuseColor.rgb=mix(min(diffuseColor.rgb,vec3(.044,.026,.016)),diffuseColor.rgb,hline);
 diffuseColor.rgb=mix(side,diffuseColor.rgb,fade);
 diffuseColor.rgb=diffuseColor.rgb*.94+vec3(.008,.0065,.006);
 `).replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,diffuseColor.rgb,.48*smoothstep(-.4,.62,fc));\n#include <opaque_fragment>')
}
if(plate){
 const base=mat.onBeforeCompile
 mat.onBeforeCompile=(sh,r)=>{
  base.call(mat,sh,r)
  sh.fragmentShader=sh.fragmentShader.replace('2.65).rgb','2.05).rgb').replace('.57*skinW','.43*skinW')
  sh.uniforms.hairTint={value:new T.Color(plate.hair)}
  sh.uniforms.hairline={value:plate.hairline}
  const start=sh.fragmentShader.indexOf('float fade=smoothstep(.04')
  const end=sh.fragmentShader.indexOf('diffuseColor.rgb=mix(side',start)
  sh.fragmentShader='uniform vec3 hairTint; uniform float hairline;\n'+sh.fragmentShader.slice(0,start)+`
  float fade=smoothstep(.14,.65,fc);
  float edge=hairline+smoothstep(80.,200.,ax)*44.+noise*9.;
  float cap=1.-smoothstep(edge-17.,edge+16.,y+min(0.,q.z)*.77);
  vec3 hairBase=hairTint*(.6+.75*noise);
  vec3 side=mix(pigment*(.97+.05*noise),hairBase,cap);
  fade*=smoothstep(edge-47.,edge+12.,y);
  fade*=1.-smoothstep(590.,699.,y)*.8;
  `+sh.fragmentShader.slice(end)
 }
}
group.add(new T.Mesh(keep(geo),keep(mat)))
const skin=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72})
function grid(nx:number,ny:number,get:(u:number,v:number)=>[number,number,number,number,number,number],mat:T.MeshStandardMaterial=skin){
 const p=[],col=[],ii=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
 const [x,y,z,r,g,b]=get(i/nx,j/ny);p.push(x,y,z);col.push(r,g,b)
 let k=j*(nx+1)+i;if(i&&j)ii.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ii);g.computeVertexNormals()
 let m=new T.Mesh(keep(g),mat);group.add(m);return m
}
if(plate){
 // Sweep tapered locks over the fitted cranium. Keep the centre of the brow open.
 const curly=plate.curls, swept=plate.id==='shaul-eisenberg', wet=plate.id==='shavit-elimelech'
 const tint=new T.Color(plate.hair)
 const strands=keep(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.65}))
 const count=plate.close?0:curly?148:swept||wet?96:46
 if(plate.close){
  // cropped curls: many small crooked tufts standing off the skull, thick on top, close over the ears, nothing on the brow
  const p:number[]=[],col:number[]=[],ii:number[]=[],rnd=(n:number)=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)},n=lite?1500:3000
  for(let k=0;k<n;k++){
   const a=(rnd(k)-.5)*Math.PI*2,front=Math.cos(a),side=Math.abs(Math.sin(a))
   const low=front>0?plate.close+34*ss(side,.45,.8)+150*ss(side,.8,.97)-10*rnd(k+.3):plate.close+184+150*ss(-front,.05,.5)
   const v=Math.pow(rnd(k+.5),.62),y=17+(low-17)*v,row=Math.min(y,470),w=interp(row,1)*plate.width,f=interp(row,2),b=interp(row,3)
   const edge=1-ss(v,.86,1)*.6,tall=(8+13*(1-ss(y,120,300)))*edge,turn=rnd(k+.7)*6.283,size=9+7*rnd(k+.9),shade=.62+.75*rnd(k+.11),at=p.length/3
   const N=5,C=new V(w*Math.sin(a),(345-y)*plate.length,(f+b)/2+(f-b)/2*front),out=new V(Math.sin(a)*(f-b)/2,(130-Math.min(y,300))*1.1+40,front*w).normalize()
   const one=new V(-out.z,0,out.x).normalize().applyAxisAngle(out,turn),two=new V().crossVectors(out,one)
   for(let j=0;j<=N;j++){
    const t=j/N,an=t*4.4,c=C.clone().addScaledVector(out,tall*Math.sin(t*2.5)-3).addScaledVector(one,size*Math.cos(an)*.8).addScaledVector(two,size*Math.sin(an)*.8),thick=4.4*Math.pow(Math.sin(Math.PI*(.12+.8*t)),.6)
    for(let q=0;q<4;q++){const e=q*Math.PI/2,o=c.clone().addScaledVector(out,Math.cos(e)*thick).addScaledVector(one,Math.sin(e)*thick*.8).addScaledVector(two,Math.sin(e)*thick*.5);p.push(o.x,o.y,o.z);const l=shade*(.55+.6*t)*(1+.35*Math.cos(e));col.push(tint.r*l,tint.g*l,tint.b*l)
     if(j){const g=at+(j-1)*4,h=at+j*4,z=(q+1)%4;ii.push(g+q,g+z,h+q,h+q,g+z,h+z)}}
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ii);g.computeVertexNormals();group.add(new T.Mesh(keep(g),strands))
 }
 if(plate.glasses){
  const wire=keep(new T.MeshStandardMaterial({color:'#77716b',roughness:.35,metalness:.55})),lens=keep(new T.MeshStandardMaterial({color:'#dfe8ec',roughness:.08,transparent:true,opacity:.1,depthWrite:false}))
  const wireOf=(pts:T.Vector3[],closed=false)=>group.add(new T.Mesh(keep(new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),closed?56:24,2.1,6,closed)),wire))
  for(const s of [-1,1]){
   const rim=Array.from({length:28},(_,i)=>{const t=i/28*Math.PI*2,c=Math.cos(t),q=Math.sin(t),x=Math.sign(c)*Math.pow(Math.abs(c),.55)*56,y=Math.sign(q)*Math.pow(Math.abs(q),.6)*35;return new V(s*(88*plate.width+x),-12+y,82-Math.max(0,x)*.34)})
   wireOf(rim,true); const shape=new T.BufferGeometry().setFromPoints([rim.reduce((m,o)=>m.add(o),new V).multiplyScalar(1/28),...rim]);shape.setIndex(rim.flatMap((_,i)=>[0,i+1,(i+1)%28+1]));shape.computeVertexNormals();lens.side=T.DoubleSide;group.add(new T.Mesh(keep(shape),lens))
   wireOf([new V(s*(144*plate.width),4,64),new V(s*(184*plate.width),4,20),new V(s*(203*plate.width),-2,-90),new V(s*(204*plate.width),-18,-190)])
  }
  wireOf([new V(-32,-2,82),new V(-13,8,92),new V(13,8,92),new V(32,-2,82)])
 }
 for(let k=0;k<count;k++){
  const a=2*Math.PI*k/count,seed=37*Math.sin(k*57.17),front=Math.cos(a), wave=Math.sin(seed)
  const bottom=curly?120+(384+70*wave)*(1-ss(front,.05,.74))+26*wave:
    plate.hairline+90*(1-ss(front,.08,.91))+(wet?26:11)*wave
  grid(7,curly?32:17,(u,v)=>{
   const y=19+(bottom-19)*v, bend=seed+v*(curly?16+6*wave:4)
   const thick=(curly?11:wet?5:4)*Math.pow(Math.sin(Math.PI*v),.55)
   const r=u*Math.PI*2,theta=a+(swept?.38*(1-v):curly?.14:.062)*Math.sin(bend)+.1*(1-v)
   const row=Math.min(y,320), width=interp(row,1), f=interp(row,2),b=interp(row,3)
   const offset=(curly?24+21*Math.cos(bend)+12*wave:swept?6:wet?6+7*wave:1)*ss(v,.01,.3)*(1-ss(v,.77,1))-9*ss(v,.84,1)+thick*Math.cos(r)
   const x=(width*plate.width+offset)*Math.sin(theta)+thick*Math.sin(r)*Math.cos(theta)
   const z=(f+b)/2+((f-b)/2+offset)*Math.cos(theta)-thick*Math.sin(r)*Math.sin(theta)-(curly?ss(y,280,500)*66:0)
   const shade=(1.03+.41*wave+.19*Math.cos(r*3)+.21*Math.sin(bend))*(curly?1.48:1)
   return [x,(345-y)*plate.length+offset*(1-ss(y,30,166)),z,shade*tint.r,shade*tint.g,shade*tint.b]
  },strands)
 }
}
for(const sign of [-1,1]){
 grid(lite?32:60,lite?16:30,(u,r)=>{
 let a=u*2*Math.PI,b=Math.sin(a)*r,c=Math.cos(a)*r
 let lobe=bell((b+.7)/.36,(c-.14)/.4)
 let rim=bell((r-.827)/.127,0),bowl=bell((b-.05)/.49,(c-.12)/.51)
 let ridge=bell((r-.50+.10*Math.sin(2*a))/.1,0)*ss(b,-.75,-.18)
 let tragus=bell((c-.59)/.17,(b+.16)/.27)
 let x=189+12*b-13*c+15*rim+10*ridge-14*bowl+14*tragus+7*lobe-17*ss(r,.9,1)
 let light=.79+.23*rim+.15*ridge-.47*bowl+.14*lobe
 return [sign*x*(plate?.width??1),-54+b*69,-194+c*(43+6*b)-b*12,light*.43,light*.202,light*.135]
 })
}
const bridge=grid(56,14,(i,v)=>{
 const a=i*Math.PI*2,t=Math.cos(a),s=Math.sin(a),lower=1-ss(v,.01,.46)
 const radius=128+56*lower+11*ss(v,.46,.88)+6*bell((Math.abs(s)-.41-.56*v)/.14,0)
 let color=.78+.044*Math.sin(a*7+v*5)+.021*Math.sin(a*14-v*5)-.11*ss(t,.2,.96)*ss(v,.09,.38)-.39*ss(v,.27,.68)-.15*lower+.03*Math.cos(4*a)
 const y=-489+423*v+lower*(26-35*t),neck=ss(y,-402-51*t,-393-51*t)
 return [s*radius*(plate?.neck??1),y,-210+t*(radius*(plate?.neck??1)-6)-v*12,.013+neck*.475*color,.014+neck*.24*color,.015+neck*.158*color]
})
const fabric=plate?new T.Color(plate.collar):null
const collar=grid(56,8,(i,v)=>{
 const a=i*Math.PI*2,t=Math.cos(a),s=Math.sin(a),k=149*(plate?.neck??1)+v*(79+72*ss(-t,.05,.97)),light=.019+.009*Math.sin(v*3)+.003*Math.sin(a*92)
 return [s*k,-393-51*t-55*v+ss(-t,.04,.96)*v*46-8*Math.pow(Math.sin(v*6.28),2),-208+t*(k+6),fabric?fabric.r*light*35:light*.83,fabric?fabric.g*light*35:light*.88,fabric?fabric.b*light*35:light]
},new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95}))
bone.attach(group);root.updateWorldMatrix(true,true)
const rel=torso.matrixWorld.clone().invert().multiply(group.matrixWorld)
const bind=[bridge,collar].map(m=>m.geometry.attributes.position!.clone())
keep(skin);keep(collar.material)
 const A=new T.Matrix4(),v=new V,q=new V,previous=new T.Matrix4()
 group.visible=false
 return ()=>{
 if(!map.image)return
 for(const obj of fallback)obj.visible=false
 group.visible=true
 group.updateWorldMatrix(true,false);torso.updateWorldMatrix(true,false)
 A.copy(group.matrixWorld).invert().multiply(torso.matrixWorld).multiply(rel)
 if(A.equals(previous))return
 previous.copy(A)
 for(const [j,m] of [bridge,collar].entries()){
 const p=m.geometry.attributes.position!
 for(let k=0;k<p.count;k++){
 v.fromBufferAttribute(bind[j]!,k);q.copy(v).applyMatrix4(A);v.lerp(q,j===1?1:1-ss(v.y,-386,-146))
 p.setXYZ(k,v.x,v.y,v.z)
 }
 p.needsUpdate=true;m.geometry.computeVertexNormals()
 }
 }
}
