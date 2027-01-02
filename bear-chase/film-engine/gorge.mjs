import * as T from 'three'
import {rng,noise} from './rapids.mjs'
const mid=z=>4.32+.46*Math.sin(.58*z)+.25*Math.cos(1.2*z)
const span=z=>2.67+.26*Math.sin(1.4*z)
export const edge=(x,z)=>Math.abs(x-mid(z))-span(z)
const fall=z=>-3.2*T.MathUtils.smoothstep(z,2.5,4.7)
export function gorgeHeight(x,z,e){
 const k=edge(x,z)
 return fall(z)+T.MathUtils.lerp(-.95,e,T.MathUtils.smoothstep(k,-.32,.57))
}
export function cascade(scene,rock,seed){
 const r=rng(seed),g=new T.PlaneGeometry(1,1,95,520),p=g.attributes.position
 function water(u,z){
   return new T.Vector3(mid(z)+u*span(z),fall(z)-.29+.045*Math.cos(12*u+4*z)+.033*Math.sin(36*u+z*8),z)
 }
 for(let i=0;i<p.count;i++)p.setXYZ(i,...water(p.getX(i)*2.24,-6-40*p.getY(i)).toArray())
 g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({roughness:.22,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
   s.fragmentShader=noise+'varying vec3 wp;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 v=vec2(wp.x,wp.z-.8*wp.y);
   float wh=fbm(v*2.);
   float rip=fbm(v*vec2(7.,3.)+wh*5.);
   float spray=fbm(v*vec2(24.,11.)+rip*5.);
   float chute=smoothstep(2.1,3.,wp.z)*(1.-smoothstep(4.8,6.5,wp.z));
   float froth=smoothstep(.52,.78,rip*.48+spray*.32+wh*.2+.16*chute);
   diffuseColor.rgb=mix(mix(vec3(.004,.022,.035),vec3(.05,.195,.19),wh*wh+spray*.18),vec3(.78,.94,.96),froth);
   `)
   s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;')
 }
 const mesh=new T.Mesh(g,m);mesh.receiveShadow=true;scene.add(mesh)
 for(let i=0;i<470;i++){
   const z=r()*34-20,k=i%2?1:-1,a=.08+.78*r()**3,x=mid(z)+k*(span(z)+.45*r()-.12)
   if(x<.92&&x>-.85&&Math.abs(z)<2.5)continue
   rock(x,fall(z)-.2,z,a,a*.92,a*1.36,r()*6,.2,r()*.4,0x9a9a84)
 }
 const stones=[[-.46,-4,.72],[.49,-1.7,.64],[.07,.93,.42],[-.64,-8,.63],[.31,-9,.9],[.45,7,.67]]
 for(const [u,z,a] of stones)rock(mid(z)+span(z)*u,fall(z)-.49,z,a,a*1.17,a*1.32,r()*6,.31,.24,0x879087)
 const sheet=new T.Scene()
 const current=new T.ShaderMaterial({
   uniforms:{bedDepth:{value:null},bedMap:{value:null},lightMap:{value:null},clock:{value:0},occlusion:{value:null},size:{value:new T.Vector2()}},
   transparent:true,side:T.FrontSide,
   vertexShader:`varying vec3 wp;
   void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:noise+`
   varying vec3 wp;
   uniform float clock;
   uniform sampler2D occlusion,bedMap,bedDepth,lightMap;
   uniform vec2 size;
   void main(){
     if(gl_FragCoord.z>texture2D(occlusion,gl_FragCoord.xy/size).r+.0000006)discard;
     float z=wp.z;
     float x=wp.x-4.32-.46*sin(.58*z)-.25*cos(1.2*z);
     float bank=abs(x)/(2.67+.26*sin(1.4*z));
     float lip=smoothstep(2.,3.3,z)*(1.-smoothstep(4.6,6.,z));
     float wake=0.;
     ${stones.map(([a,b,h])=>`{
       vec2 d=vec2(x-(${a.toFixed(3)})*2.67,z-(${b.toFixed(3)}))/${h.toFixed(3)};
       x-=d.x*.54*exp(-.43*dot(d,d));
       wake+=exp(-.26*dot(d-vec2(0.,1.35),d-vec2(0.,1.35)));
     }`).join('')}
     vec2 v=vec2(x,z+.14*wp.y);
     float a=fbm(v*vec2(2.1,1.4)-vec2(.11,2.3)*clock);
     float b=fbm(v*vec2(6.,3.3)+a*2.5-vec2(.1,6.)*clock);
     float s=n2(v*vec2(22.,9.)+b*5.-vec2(.12,16.)*clock);
     float pool=exp(-sq((z-5.08)*1.6));
     float band=fbm(v*vec2(9.,1.45)+a*2.7-vec2(.07,2.65)*clock);
     float cell=n2(v*vec2(36.,18.)+b*3.-vec2(.18,32.)*clock);
     float rim=smoothstep(.65,1.,bank)*.27;
     float turbulence=clamp(.07+.7*wake+rim+.5*lip+.75*pool,0.,1.);
     float foam=smoothstep(.51,.735,a*.12+b*.32+s*.14+band*.3+cell*.12+.24*turbulence-.048);
     foam*=.16+.84*turbulence;
     foam+=.44*pool*smoothstep(.24,.75,s)+lip*(.20+.33*band);
     vec2 uv=gl_FragCoord.xy/size;
     vec2 slopes=vec2(b-.5+.15*(cell-.5),band-.5+.19*(s-.5));
     vec2 refractUV=uv+slopes*.017;
     float depthZ=texture2D(bedDepth,refractUV).r;
     float deep=clamp(1./max(.00001,20.-19.998*depthZ)-1./max(.00001,20.-19.998*gl_FragCoord.z),0.,1.6);
     if(deep<.02)refractUV=uv;
     vec3 bed=texture2D(bedMap,refractUV).rgb;
     vec3 trans=exp(-vec3(3.7,2.65,2.42)*deep);
     vec3 dark=vec3(.005,.044,.054),jade=vec3(.045,.185,.187);
     vec3 lake=mix(dark,jade,.67*a+.19*band);
     vec3 base=mix(lake,bed*.32,trans*.52*(1.-lip));
     float shimmer=smoothstep(.48,.83,band*.45+b*.34+cell*.21);
     vec3 normal=normalize(vec3(slopes.x*1.4,1.,slopes.y*1.7+.7*lip));
     vec3 eye=normalize(cameraPosition-wp);
     float fresnel=.045+.76*pow(1.-max(0.,dot(eye,normal)),4.);
     vec3 sky=mix(vec3(.06,.115,.1),vec3(.6,.78,.94),smoothstep(.15,.73,a+.2*band-.55*bank));
     vec3 sheen=mix(base,sky,fresnel+.11*shimmer);
     float glint=pow(max(0.,dot(normal,normalize(eye+normalize(vec3(-.72,1.,.27))))),95.);
     float sunlit=smoothstep(.13,.7,texture2D(lightMap,uv).g);
     vec3 bubbles=mix(vec3(.22,.34,.36),vec3(.92,.98,1.),.44*cell+.38*b+.18*sunlit);
     vec3 lit=mix(sheen,bubbles,clamp(foam,0.,1.))*(.59+.41*sunlit)+glint*vec3(1.,.91,.70)*(.22+.62*sunlit);
     float fade=(1.-smoothstep(.88,1.025,bank))*(1.-smoothstep(5.,13.,abs(z)));
     gl_FragColor=vec4(sqrt(max(vec3(0.),lit)),fade*mix(.86,.73,lip));
   }`
 })
 sheet.add(new T.Mesh(g,current))
 const foam=Array.from({length:1600},()=>[r()*20,r()*1.64-.82,.6+r()*1.05,r()])
 // Launch from upstream shoulders and the plunge pool. Solve the return to the local surface.
 const drops=[]
 function emit(u,z,count,power){
   for(let k=0;k<count;k++){
     const a=water(u+(r()-.5)*.085,z+(r()-.5)*.19)
     const vy=(1.35+r()*2.18)*power,vx=(r()-.5)*2.4,vz=.55+1.32*r()
     const life=vy*2/9.81
     drops.push({a,vy,vx,vz,life,phase:r(),period:life*(1.1+r()*2),rad:.3+r()**2*.94})
   }
 }
 for(const [u,z,h] of stones){
   for(const sign of [-1,1])emit(u+sign*1.11*h/span(z),z-h*.43,106,.82)
 }
 for(let i=-4;i<=4;i++)emit(i*.172,4.86,146,1.27)
 function splash(ctx,project,t){
   ctx.save()
   for(const {a,vy,vx,vz,life,phase,period,rad} of drops){
     const age=(phase*period+t)%period
     if(age>life+.13)continue
     const dt=Math.min(age,life)
     const p=a.clone().add(new T.Vector3(vx*dt,vy*dt-4.905*dt*dt,vz*dt))
     if(Math.abs(mid(p.z)-p.x)>span(p.z)*.93)continue
     if(stones.some(([u,z,h])=>Math.hypot((p.x-mid(z)-u*span(z))/h,(p.z-z)/(1.32*h))<.97&&p.y<fall(z)-.49+.9*h))continue
     const [x,y]=project(p)
     if(age>life){
       const w=(age-life)/.13
       ctx.strokeStyle='rgba(212,245,248,'+.32*(1-w)+')'
       ctx.lineWidth=.6;ctx.beginPath();ctx.ellipse(x,y,w*6,w*3,0,0,7);ctx.stroke()
     }else{
       ctx.fillStyle='rgba(235,251,255,'+(.25+.46*Math.sin(dt/life*Math.PI))+')'
       ctx.beginPath();ctx.ellipse(x,y,rad,rad*(1+Math.abs(vy-9.81*dt)*.28),0,0,7);ctx.fill()
     }
   }
   for(let i=0;i<65;i++){
     const q=(t*.81+i*.618)%1
     const p=water(.69*Math.sin(i*13.18)+q*.086,4.9+.18*Math.cos(i*4)+q*.33)
     p.y+=q*(.92+.45*Math.sin(i))
     const [x,y]=project(p),radius=16+q*54
     const mist=ctx.createRadialGradient(x,y,1,x,y,radius)
     mist.addColorStop(0,'rgba(207,232,235,'+.094*Math.sin(q*3.14)+')')
     mist.addColorStop(1,'rgba(200,225,241,0)')
     ctx.fillStyle=mist;ctx.fillRect(x-radius,y-radius,radius*2,radius*2)
   }
   ctx.restore()
 }

 let bed
 return (ctx,project,t,renderer,camera,source)=>{
  if(!bed){
    const size=renderer.getSize(new T.Vector2())
    bed=new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType})
    bed.depthTexture=new T.DepthTexture(size.x,size.y)
    mesh.visible=false
    renderer.setRenderTarget(bed); renderer.render(scene,camera);renderer.setRenderTarget(null)
    mesh.visible=true
    current.uniforms.bedDepth.value=bed.depthTexture
    current.uniforms.bedMap.value=bed.texture
    current.uniforms.lightMap.value=source.texture
  }
  const depth=source.depthTexture
  current.uniforms.clock.value=t
  current.uniforms.occlusion.value=depth
  renderer.getSize(current.uniforms.size.value)
  renderer.render(sheet,camera)
  ctx.drawImage(renderer.domElement,0,0)
  ctx.save();ctx.lineCap='round'
  for(const [phase,u,s,q] of foam){
    let z=(phase+t*1.88)%20-12
    if(z>2.5)z+=Math.min(2.4,(z-2.5)**2*.42)
    let x=u+.034*Math.sin(z*3+q*9),f=.03
    for(const [a,b,h] of stones){
      const d=z-b,dx=(x-a)*2.6
      if(Math.abs(d)>3||Math.abs(dx)>1.6)continue
      x+=Math.sign(dx)*.32*h*Math.exp(-d*d/(h*h*2)-dx*dx)
      if(d>h&&Math.abs(dx)<h*1.45)f+=.7*Math.exp(-.65*(d-h))
    }
    if(Math.abs(x)>.82)continue
    const a=water(x,z),b=water(x+.006*Math.sin(17*z),z+.034*s)
    const drop=z>2.36&&z<5.36
    if(drop)f+=.31
    if(z>4.35&&z<5.36){
      const jump=Math.sin((z-4.35)*3.1)*q*.43
      a.y+=jump;b.y+=jump
    }
    ctx.strokeStyle='rgba(237,255,255,'+Math.min(.87,(f+.07*q)*(.45+q))+')'
    ctx.lineWidth=s*(drop?.95:.72)
    ctx.beginPath();ctx.moveTo(...project(a));ctx.lineTo(...project(b));ctx.stroke()
  }
  ctx.restore()
  splash(ctx,project,t)
 }
}
