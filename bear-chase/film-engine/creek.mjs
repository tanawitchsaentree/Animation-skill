import * as T from 'three'
import {rng,noise} from './rapids.mjs'
const center=z=>4.12+.55*Math.sin(.67*z+.6)-.085*z
const width=z=>1.02+.15*Math.sin(z*1.82)+.08*Math.cos(z*3)
export const bank=(x,z)=>Math.abs(x-center(z))-width(z)
export function stream(scene,rock,seed){
  const r=rng(seed+987),time={value:0},g=new T.PlaneGeometry(1,1,38,770)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const z=-32+50*(.5-p.getY(i)),u=2*p.getX(i)
    p.setXYZ(i,center(z)+u*(width(z)+.15),-.18+.011*Math.sin(z*13+u*5)+.009*Math.cos(u*17-z*9),z)
  }
  g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({color:0x448687,roughness:.27})
  mat.onBeforeCompile=s=>{
    s.uniforms.clock=time
    s.fragmentShader=noise+'uniform float clock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=vMapUv;
      float x=q.x,z=q.y*50.+clock*.87;
      float eddy=fbm(vec2(x*6.,z*2.1));
      float ripple=fbm(vec2(x*19.+eddy*4.,z*14.+eddy*6.));
      float rough=fbm(vec2(x*4.,q.y*90.));
      float flicker=n2(vec2(x*72.,z*47.)+eddy*8.);
      float foam=smoothstep(.74,.92,ripple*.47+flicker*.23+rough*.48+abs(x-.5)*.19);
      diffuseColor.rgb=mix(vec3(.004,.034,.043),vec3(.12,.27,.29),smoothstep(.28,.82,.68*ripple+.32*eddy));
      diffuseColor.rgb+=.19*pow(flicker,6.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.99,1.),foam);
    `.replace('vMapUv','vUv'))
    s.defines={...s.defines,USE_UV:''}
  }
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh)
  for(let i=0;i<470;i++){
    const z=r()*42-26,k=i%2?1:-1,radius=.07+.32*r()**2
    const x=center(z)+k*(width(z)+r()*.34-.16)
    rock(x,-.12,z,radius,radius*.86,radius*1.28,r()*6,.24,.13,0xabbbb0)
  }
  for(let i=0;i<52;i++){
    const z=r()*27-15,x=center(z)+(r()-.5)*1.6,a=.12+.28*r()
    rock(x,-.29,z,a,a*.85,a*1.42,r()*6,.18,.24,0x799191)
  }
  return t=>{time.value=t}
}
