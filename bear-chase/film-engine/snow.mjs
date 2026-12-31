import * as T from 'three'
import {rng} from './rapids.mjs'

// Snow rests on upward faces. Preserve exposed steep facets, wind scour and crushed trail snow.
export function snowSurface(material,rock){
  const compile=material.onBeforeCompile
  material.onBeforeCompile=shader=>{
    compile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      vec3 face=normalize(cross(dFdx(terrainPoint),dFdy(terrainPoint)));
      float up=face.y;
      float crust=fbm(p.xz*1.83+p.y*.6);
      float flake=.54*pits+.46*grit;
      float deposit=${rock?'smoothstep(.27,.64,up+.65*(crust-.51)+.29*(flake-.5))':'smoothstep(.09,.38,up+crust*.4)'};
      float packed=${rock?'0.':'path*(.58+.42*crust)'};
      vec3 powder=vec3(.69,.80,.92)*(.78+.25*crust+.12*flake);
      powder=mix(powder,vec3(.205,.25,.295)*(.47+.72*flake),packed);
      diffuseColor.rgb=mix(diffuseColor.rgb,powder,deposit);
      relief=mix(relief,(crust-.45)*.030+flake*.004+grit*.00075,deposit);
      #include <roughnessmap_fragment>`)
  }
  return material
}

// Render flakes in world space against the cached depth of the set.
export function fallingSnow(seed,w,h){
  const random=rng(seed), vertices=[],params=[]
  for(let i=0;i<32000;i++){
    vertices.push(random()*42-21,random()*25,random()*60-26)
    params.push(random(),random(),random())
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('drift',new T.Float32BufferAttribute(params,3))
  const uniforms={seconds:{value:0},land:{value:null},resolution:{value:new T.Vector2(w,h)}}
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,uniforms,
    vertexShader:`
      attribute vec3 drift;
      uniform float seconds;
      varying float alpha;
      void main(){
        float k=drift.x;
        vec3 p=position;
        p.y=mod(p.y-seconds*(.54+.86*k),25.);
        p.x+=.36*seconds+.46*sin(drift.z*67.+seconds*1.11+p.y*.45);
        p.z+=.37*cos(seconds*.8+drift.y*34.);
        vec4 v=modelViewMatrix*vec4(p,1.);
        float d=-v.z;
        gl_Position=projectionMatrix*v;
        float blur=1.-smoothstep(2.,20.,d);
        gl_PointSize=clamp((.64+2.85*k)*36./max(5.,d)+blur*7.,1.,24.);
        alpha=(.39+.61*drift.y)*(1.-.86*blur)*smoothstep(2.,7.,d);
      }`,
    fragmentShader:`
      uniform sampler2D land;
      uniform vec2 resolution;
      varying float alpha;
      void main(){
        if(gl_FragCoord.z>texture2D(land,gl_FragCoord.xy/resolution).r)discard;
        vec2 p=gl_PointCoord-.5;
        p.x+=.24*p.y;
        gl_FragColor=vec4(.97,.988,1.,alpha*(1.-smoothstep(.03,.49,length(p))));
      }`
  })
  const flakes=new T.Points(geometry,material)
  flakes.frustumCulled=false
  return (renderer,camera,ctx,depth,t)=>{
    uniforms.land.value=depth;uniforms.seconds.value=t
    if(renderer.domElement.width!==w)renderer.setSize(w,h,false)
    renderer.render(flakes,camera)
    ctx.drawImage(renderer.domElement,0,0)
  }
}

// Dusted needles retain the branch silhouette. Small frost ridges bridge adjacent needles.
export function frost(map,random){
  const canvas=document.createElement('canvas')
  canvas.width=map.image.width;canvas.height=map.image.height
  const c=canvas.getContext('2d')
  c.drawImage(map.image,0,0)
  c.globalCompositeOperation='source-atop'
  for(let j=0;j<245;j++){
    c.fillStyle=random()<.52?'#edf6ffbd':'#afcce1b3'
    c.beginPath();c.ellipse(random()*380,random()*190,7+random()*24,4+random()*9,random()-.45,0,Math.PI*2);c.fill()
  }
  c.globalCompositeOperation='source-over'
  for(let j=0;j<32;j++){
    const x=24+random()*279,z=(random()-.5)*106*(1-x/391)
    for(let k=0;k<25;k++){
      c.fillStyle=k<8?'#aac0d1ac':'#e7f1fbea'
      c.beginPath()
      c.ellipse(x+k*1.42,96+z*(1+k*.039)+random()*9,random()*6+1,random()*4+1,z*.019,0,Math.PI*2)
      c.fill()
    }
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}
