import type {MeshStandardMaterial} from 'three'
// Coordinates follow the deformed face. Kept in the skin shader so there is no detached mesh when talking.
export function shadeBeard(m:MeshStandardMaterial,lipOnly:boolean,length:number,copper:boolean,/** his own picture has the beard in front: only the jaw round it is grown (faces.ts gives gSheet) */ round=false){
 const base=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=(sh,r)=>{
 base.call(m,sh,r)
 sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 {
 vec3 f=vFace; float u=abs(f.x);
 float edge=-1.96+.93*smoothstep(.57,2.1,u)+${round?'2.3':'1.4'}*smoothstep(${round?'1.9,2.4':'1.95,2.55'},u);
 float whisker=1.-smoothstep(${lipOnly?'.16,.38':'.06,.205'},abs(f.y+${lipOnly?'1.53':'1.615'}+.28*smoothstep(.31,1.08,u)));
 whisker*=(1.-smoothstep(.81,1.22,u))*(.66+.34*smoothstep(.0,.24,u))*smoothstep(-1.4,-.74,f.z);
 float beard=smoothstep(-.46,.36,edge-f.y)*smoothstep(-2.75,-1.69,f.z)*smoothstep(-4.37,-3.42,f.y);
 float opening=1.-smoothstep(.67,1.08,length(vec2(f.x/1.10,(f.y+2.01)/.46)));
 beard*=1.-opening;
 float grain=hairHash(floor(vec2(atan(f.x,f.z+2.75)*131.+f.y*4.,f.y*14.)));
 float fringe=hairHash(floor(f.xy*38.));
 float density=max(whisker,beard*${lipOnly?'0.0':'1.0'});
 density*=1.-smoothstep(.0,.35,.27-abs(f.y+2.01))*(1.-smoothstep(.63,.99,u));
 vec3 hair=${copper?'vec3(.067,.026,.016)':'vec3(.026,.017,.014)'}*(.51+.62*grain+.34*fringe);
 float coverage=smoothstep(.018,1.0,density+.21*(fringe-.5)+.08*(grain-.5))*${Math.min(.935,.76+length*.21).toFixed(3)}${round?'*(1.-.46*gSheet)':''};
 diffuseColor.rgb=mix(diffuseColor.rgb,hair,coverage);
 roughnessFactor=mix(roughnessFactor,.88,coverage);
 }`)
 }
 m.customProgramCacheKey=()=>key+'-beard-'+lipOnly+length+copper+round
 m.needsUpdate=true
}
