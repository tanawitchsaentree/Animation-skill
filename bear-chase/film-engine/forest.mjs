import {leafWind} from './encounter-motion.mjs'
import {canopy} from './autumn-canopy.mjs'
import {rockTransform} from './body-ik.mjs'
import {pawPlan} from './paws.mjs'
import {habitat} from './habitat.mjs'
import {forestDepth,gridHeight} from './forest-depth.mjs'
import {gestureInk} from './marks.mjs'
import {breeze} from './wind.mjs'
import {cascade,gorgeHeight,edge} from './gorge.mjs'
import {bank,stream} from './creek.mjs'
import {snowMesh} from './snow-mesh.mjs'
import {depthAt} from './snowpack.mjs'
import {fallingSnow,snowSurface,frost} from './snow.mjs'
import {sunlitForest} from './forest-light.mjs'
import * as T from 'three'
import {spruceSpray, texturedTerrain, stoneGeometry, rng} from './rapids.mjs'

function forest(scene,models,seed,season,depth,creek,landscape,seat,terrain,front){
  const ravine=landscape==="gorge",single=ravine||landscape==="track",fork=landscape==="junction"
  const cold=season==='winter', fall=season==='autumn', spring=season==='spring'
  const weatherRandom=rng(seed+55)
  const random=rng(seed), pick=(a,b)=>a+(b-a)*random(),o=new T.Object3D()
  const trail=(x,z)=>single?Math.abs(x+.43*Math.sin(z*.54)):fork?Math.abs(Math.abs(x)-Math.max(0,-z)*.85):Math.abs(Math.abs(x+.26*Math.sin(z*1.1))-(z>0?z*.85:Math.max(0,-z-5)*.26))
  const elevation=(x,z)=>T.MathUtils.smoothstep(trail(x,z),.74,4.6)*(.36+.19*Math.sin(x*2+z)+.12*Math.cos(z*3)+Math.abs(x)*.095)+Math.max(0,-z-6)*.12
  const hill=(x,z)=>ravine?gorgeHeight(x,z,elevation(x,z)):creek?T.MathUtils.lerp(-.55,elevation(x,z),T.MathUtils.smoothstep(bank(x,z),-.33,.36)):elevation(x,z)
  terrain.height=hill
  const shared=terrain.shared
  const g=shared?.geometry??new T.PlaneGeometry(65,70,370,390).rotateX(-Math.PI/2).translate(0,0,-17)
  const p=g.attributes.position, colors=[]
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),z=p.getZ(i)
    const drift=cold?depthAt(x,z,depth)+T.MathUtils.smoothstep(trail(x,z),.28,1.28)*(.17+.046*Math.sin(2*x+z)+.028*Math.cos(3*z-x)):0
    if(!shared)p.setY(i,hill(x,z)-.024+random()*.024+drift)
    colors.push(1,1,1)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  const soil=texturedTerrain('soil'),compile=soil.onBeforeCompile
  soil.onBeforeCompile=s=>{
    compile(s)
    const theta=shared?.bearing??0
    const cos=Math.cos(theta).toFixed(9),sin=Math.sin(theta).toFixed(9)
    const track=theta?'pathDist=abs(p.x*('+cos+')-p.z*('+sin+')+.43*sin((p.x*('+sin+')+p.z*('+cos+'))*.54));':'pathDist=abs(p.x+.43*sin(p.z*.54));'
    s.fragmentShader=s.fragmentShader.replace('relief=(pits-.49)',`
      float pathDist=abs(abs(p.x+.26*sin(p.z*1.1))-(p.z>0.?p.z*.85:max(0.,-p.z-5.)*.26));
      ${single?track:fork?'pathDist=abs(abs(p.x)-max(0.,-p.z)*.85);':''}
      float path=1.-smoothstep(.26,.95,pathDist+(pits-.5)*.82+(grit-.5)*.24);
      ${ravine?'path*=1.-smoothstep(1.3,2.5,p.z);':''}
      vec3 dirt=mix(vec3(.13,.064,.028),vec3(.45,.28,.13),pits*.62+grit*.38);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.94,1.26,.88),dirt,path);
      relief=(pits-.49)`)
  }
  if(cold)snowSurface(soil,false)
  if(spring||fall){
    const base=soil.onBeforeCompile
    soil.onBeforeCompile=shader=>{
      base(shader)
      shader.fragmentShader=shader.fragmentShader.replace('relief=(pits-.49)',`
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*${fall?'vec3(1.64,.81,.57)':'vec3(.90,1.68,.83)'},1.-path);
        relief=(pits-.49)`)
    }
  }
  const floor=new T.Mesh(g,soil);terrain.floor=floor;terrain.surfaceHeight=gridHeight(g);floor.receiveShadow=true;scene.add(floor)
  function batch(geo,mat,count){
    const m=new T.InstancedMesh(geo,mat,count);m.count=0;m.castShadow=m.receiveShadow=true;scene.add(m)
    return (x,y,z,w,h,d,yaw,tilt,roll,c)=>{
      if(m.count>=count)throw Error("Forest instance capacity exceeded: "+count)
      o.position.set(x,y,z);o.rotation.set(tilt,yaw,roll,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
      m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,new T.Color(c))
    }
  }
  const bark=models.get('rapids-pine-a').scene.getObjectByName('Trunk').material
  const trunk=batch(new T.CylinderGeometry(.24,1,1,10),new T.MeshStandardMaterial({map:bark.map,normalMap:bark.normalMap}),creek?607:447)
  const twig=new T.PlaneGeometry(1,1,6,1)
  const points=twig.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i)+.48,z=points.getY(i)
    points.setXYZ(i,x,-.23*x+.11*x*x+.28*z,z)
  }
  twig.computeVertexNormals()
  const needles=spruceSpray(random)
  const branch=batch(twig,new T.MeshStandardMaterial({map:cold?frost(needles,weatherRandom):needles,alphaTest:.28,side:T.DoubleSide}),creek?33960:29000)
  const stone=texturedTerrain('stone')
  if(ravine){
    const source=stone.onBeforeCompile
    stone.onBeforeCompile=shader=>{
      source(shader)
      shader.fragmentShader=shader.fragmentShader.replace('float damp=1.0-', `
        surface=-.29-3.2*smoothstep(2.5,4.7,p.z);
        float damp=1.0-`).replace('mix(1.0,.57,damp)','mix(1.0,.38,damp)').replace('roughnessFactor=mix(.73,.24','roughnessFactor=mix(.76,.37')
    }
  }
  const rock=batch(stoneGeometry(2),cold?snowSurface(stone,true):stone,creek?3600:3000)
  const leaf=batch(new T.ConeGeometry(.059,1,3).translate(0,.5,0),new T.MeshStandardMaterial({side:T.DoubleSide}),65000)
  if(shared){
    const crag=shared.bearing?batch(stoneGeometry(8),stone,96):null
    terrain.height=shared.height
    for(const {kind,x,y,z,r,h,yaw} of shared.objects){
      if(kind==='rock'){
        const place=crag&&r>=.32?crag:rock
        place(...rockTransform({x,y,z,r,h,yaw}),0xffffff)
        continue
      }
      if(terrain.canopy&&r>.4)continue
      trunk(x,y+h*.47,z,r,h,r,yaw,0,0,0xaa8b6c)
      const tint=new T.Color().setHSL(pick(.16,.33),.40,pick(.51,.91))
      for(let j=0;j<66;j++){
        const u=j/66,L=h*(1-u*.87)*pick(.15,.26)
        branch(x,y+h*(.28+.72*u),z,L,L,L*.74,yaw+j*2.4,pick(-.44,.54),pick(-.24,.12)+u*.2-(cold?.095:0),cold?new T.Color().setScalar(.53+.47*weatherRandom()):tint)
      }
    }
  }else{
  for(let i=0;i<420;i++){
    let x=pick(-18,18),z=pick(-39,17)
    if((ravine&&edge(x,z)<.9)||(creek&&bank(x,z)<.68)||trail(x,z)<1.35||Math.hypot(x,z)<3.6||(landscape?z>0&&Math.abs(x)<(single?3.5:5.1):z>0&&Math.abs(x+z*.27)<(z<13?6.75:4.2)))continue
    if(front&&z>2&&Math.abs((x-front.center)*Math.cos(front.azimuth)-z*Math.sin(front.azimuth))<4.4)continue
    const y=hill(x,z),h=pick(4,12),r=h*pick(.014,.028)
    trunk(x,y+h*.47,z,r,h,r,random()*6,0,0,0xaa8b6c)
    const tint=new T.Color().setHSL(pick(.16,.33),.40,pick(.51,.91))
    for(let j=0;j<66;j++){
      const u=j/66,L=h*(1-u*.87)*pick(.15,.26)
      const yaw=j*2.4+random()*.3,tilt=pick(-.44,.54),roll=pick(-.24,.12)+u*.2-(cold?.095:0)
      const by=y+h*(.28+.72*u)
      branch(x,by,z,L,L,L*.74,yaw,tilt,roll,cold?new T.Color().setScalar(.53+.47*weatherRandom()):tint)
    }
  }
  for(let i=0;i<2900;i++){
    const x=pick(-11,11),z=pick(-21,17),a=trail(x,z)
    if(ravine&&edge(x,z)<.35)continue
    const r=a<.85?pick(.012,.04):.05+random()**7*.79
    rock(x,hill(x,z)-r*.23,z,r,r*pick(.52,1.22),r*.89,random()*6,.23,random()*.3,0xffffff)
  }
  }
  for(let i=0;i<6500;i++){
    const x=pick(-10,10),z=pick(-17,17)
    if(ravine&&edge(x,z)<.29)continue
    if(trail(x,z)<pick(.42,1.2))continue
    let h=pick(.03,.29),c=new T.Color().setHSL(pick(.125,.29),.51,pick(.14,.45))
    if(cold)h*=.47
    if(fall)c.setHSL(.06+.07*weatherRandom(),.68,.36)
    if(spring)c.setHSL(.21+.1*weatherRandom(),.64,.38)
    for(let j=0;j<8;j++)leaf(x,terrain.height(x,z)-.04,z,h,h*pick(.72,1.5),h,j*.79,random()*.12,pick(.1,1.33),c)
  }
  if(spring||fall){
    // Small deciduous trees carry blossom or autumn leaves. Keep evergreen needles green.
    const stems=batch(new T.CylinderGeometry(.28,1,1,6),new T.MeshStandardMaterial({color:0x775e43}),600)
    const foliage=batch(new T.OctahedronGeometry(1),new T.MeshStandardMaterial({roughness:.88}),76000)
    const groves=[[-4.4,-2.3,4.7],[3.5,-5.3,4.2],[-3.1,-9,5.8],[5.9,1.4,5.2],[-5,2.3,3.6],[2.2,5.7,2.9],[-2.9,-15,5.7],[5,-12,4.1],[7.7,-2.3,4.3]]
    for(const [x,z,h] of shared?[]:groves){
      const y=hill(x,z)
      stems(x,y+h*.42,z,.082,h*.91,.082,0,0,0,0xffffff)
      const hue=fall?.028+.076*weatherRandom():.186+.075*weatherRandom()
      for(let k=0;k<24;k++){
        const angle=k*2.4,u=k/24,length=h*(.15+.14*weatherRandom())*(1-.6*u)
        const base=y+h*(.35+u*.49),dy=length*.64
        const dx=Math.cos(angle)*length,dz=-Math.sin(angle)*length
        stems(x+dx/2,base+dy/2,z+dz/2,.022,Math.hypot(length,dy),.022,angle,0,-1,0xffffff)
        for(let j=0;j<315;j++){
          const a=weatherRandom()*6.28,r=h*.135*Math.sqrt(weatherRandom())
          const c=new T.Color().setHSL(hue+.037*weatherRandom(),fall?.88:.64,.27+weatherRandom()*.37)
          if(spring&&weatherRandom()<.095)c.set(0xffe2df)
          foliage(x+dx+r*Math.sin(a),base+dy+(weatherRandom()-.5)*h*.15,z+dz+r*Math.cos(a),.078,.018,.055,a,weatherRandom(),weatherRandom(),c)
        }
      }
    }
    const scatter=batch(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.94}),18000)
    for(let i=0;i<(fall?13000:3400);i++){
      const x=weatherRandom()*21-10,z=weatherRandom()*30-17
      if(trail(x,z)<.78&&(!fall||weatherRandom()<.84))continue
      const y=terrain.height(x,z),angle=weatherRandom()*6.28
      if(fall){
        const c=new T.Color().setHSL(.022+.107*weatherRandom(),.83,.32+.24*weatherRandom())
        scatter(x,y+.012,z,.048,.009,.026,angle,.24,.12,c)
      }else{
        const c=[0xffe37c,0xf8f3fd,0xce9efe][i%3]
        for(let k=0;k<4;k++)scatter(x+.08*Math.sin(k*2),y+.095+.08*weatherRandom(),z+.09*Math.cos(k),.025,.019,.027,angle,0,0,c)
      }
    }
  }
  if(!shared)for(let i=0;i<27;i++){
    const x=pick(-9,9),z=pick(-10,13)
    if((!ravine||edge(x,z)>1.8)&&(!creek||bank(x,z)>1.5)&&trail(x,z)>2.3)trunk(x,hill(x,z)+.12,z,.14,pick(1,3.4),.14,random()*6,1.55,0,0xa67b51)
  }
  if(front&&!shared){
    const r=rng(seed+443),c=Math.cos(front.azimuth),s=Math.sin(front.azimuth)
    for(const [u,d,h] of [[-3.79,10.25,5.2],[3.96,10.9,5.58],[-2.52,12.6,4.5]]){
      const x=front.center+c*u+s*d,z=c*d-s*u
      trunk(x,h*.46,z,.136,h*1.1,.136,.1,0,0,0x584836)
      for(let k=0;k<108;k++){
        const fraction=k/108,L=(1-fraction*.91)*(1.45+.96*r())
        branch(x,h*(.28+.72*fraction),z,L,L,L*.88,k*2.4,r()*.37,.02+r()*.22,new T.Color().setHSL(.185+.06*r(),.49,.37+.29*r()))
      }
    }
  }
  if(seat){
    const [x,y,z]=seat,geo=stoneGeometry(6),v=geo.attributes.position
    for(let i=0;i<v.count;i++)v.setY(i,Math.min(.56,v.getY(i)))
    geo.computeVertexNormals()
    const perch=new T.Mesh(geo,stone)
    perch.position.set(x,y-.56*.65,z);perch.scale.set(.426,.65,.59)
    perch.castShadow=perch.receiveShadow=true;scene.add(perch)
  }
  if(fork&&!shared)rock(1.63,.2,.64,1.08,.92,1.15,.8,.13,.17,0x909d6c)
  if(ravine)return cascade(scene,rock,seed)
  if(creek){
    const rand=rng(seed+117)
    if(!shared)for(let i=0;i<160;i++){
      const x=rand()*16-8,z=rand()*24-14
      if(trail(x,z)<1.42||bank(x,z)<.42||Math.hypot(x,z)<2.7||(z>0&&z<5&&Math.abs(x)<4))continue
      const y=hill(x,z),h=.55+rand()*1.75
      const tint=new T.Color().setHSL(.2+rand()*.08,.53,.48+rand()*.29)
      trunk(x,y+h*.49,z,.027*h,h,.027*h,rand()*6,0,0,0x856548)
      for(let k=0;k<39;k++){
        const u=k/39,size=h*(1-u*.91)*(.21+rand()*.14)
        branch(x,y+h*(.13+.86*u),z,size,size,size*.83,k*2.4,rand()*.43,rand()*.25,tint)
      }
    }
    return stream(scene,rock,seed)
  }
}

export function setupForest(scene,models,renderer,camera,shot,actors,sun,sim){
  const {width:w,height:h}=shot.camera
  const season=shot.forest.season,cold=season==='winter'
  const snow=cold?fallingSnow(shot.forest.seed,w,h):null
  let winterSet
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  renderer.domElement.replaceWith(canvas)
  const ctx=canvas.getContext('2d',{alpha:false})
  let obj
  const set=new T.Scene()
  set.background=scene.background;set.fog=new T.FogExp2(new T.Color(cold?0xc1d7ec:0xe5dac0),cold?.008:(shot.forest.haze??.0075))
  for(const child of scene.children)if(child.isLight)set.add(child.clone())
  const key=set.children.find(c=>c.isDirectionalLight)
  Object.assign(key.shadow.camera,{left:-22,right:22,top:22,bottom:-22})
  key.shadow.radius=5.5
  key.shadow.camera.updateProjectionMatrix()
  const terrain=shot.responsive?{shared:habitat(shot.forest),canopy:shot.forest.canopy}:{}
  const flow=forest(set,models,shot.forest.seed,season,sim.snow?.depth,shot.forest.creek&&(!cold||shot.responsive),shot.forest.landscape,shot.forest.seat,terrain,shot.forest.foreground)
  if(terrain.canopy)canopy(set,models,terrain.shared,shot)
  if(terrain.shared){
    const stamps=[]
    for(const spec of shot.actors)if(spec.asset==='forest-wolf'){
      const rig=actors.get(spec.id),plan=pawPlan(rig,spec.id,sim,terrain.shared)
      rig.plant=plan.plant
      stamps.push(...plan.stamps)
    }
    if(sim.snow)sim={...sim,snow:{...sim.snow,stamps:[...sim.snow.stamps,...stamps].sort((a,b)=>a.tick-b.tick)}}
  }
  const tracks=cold?snowMesh(scene,sim.snow,terrain.surfaceHeight):null
  const depthPass=(cold||shot.responsive)&&shot.directed?forestDepth(scene,w,h):null
  const movePlants=shot.forest.wind?breeze(scene,shot,sim,terrain.height):null
  const gorge=shot.forest.landscape==="gorge"
  scene.background=null;scene.fog=null
  // Long bodies and tails need a larger light frustum than the hiker.
  const shadowExtent=Math.max(5,...shot.actors.map(a=>(a.reach??0)*2.65))
  const resolution=shadowExtent>5?1024:512
  sun.shadow.mapSize.set(resolution,resolution)
  Object.assign(sun.shadow.camera,{left:-shadowExtent,right:shadowExtent,top:shadowExtent,bottom:-shadowExtent})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.002
  sun.position.set(...shot.lighting.direction).multiplyScalar(12)
  sun.shadow.radius=3.2
  scene.add(new T.DirectionalLight(0xffefd3,2.4))
  const ground=new T.Mesh(new T.PlaneGeometry(28,28).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.56}))
  if(cold)ground.position.y=sim.snow.depth+.024
  if(terrain.shared){
    ground.geometry=terrain.floor.geometry;ground.position.y=.002
    if(terrain.canopy){
      // Restrict the live shadow receiver to visible terrain triangles.
      const g=ground.geometry,idx=g.index.array,p=g.attributes.position,triangles=[]
      for(let k=0;k<idx.length;k+=3){
        if(Math.abs(p.getX(idx[k]))<12&&Math.abs(p.getZ(idx[k]))<14)
          triangles.push(idx[k],idx[k+1],idx[k+2])
      }
      ground.geometry=new T.BufferGeometry().setIndex(triangles)
      ground.geometry.setAttribute('position',p)
      ground.geometry.setAttribute('normal',g.attributes.normal)
    }
    const mask=new T.Mesh(ground.geometry,new T.MeshBasicMaterial({colorWrite:false}))
    mask.position.y=-.012;mask.renderOrder=-1;scene.add(mask)
  }
  ground.receiveShadow=true;scene.add(ground)
  const phone=models.get('trail-phone')?.scene, whistle=models.get('trail-whistle')?.scene
  if(!shot.directed)scene.add(phone,whistle)
  const drift=terrain.canopy&&shot.acting?.animal?leafWind(shot,sim,actors,terrain.shared):null
  const cache=new Map()
  const bone=n=>obj.getObjectByName(n)
  const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
  const pos=o=>o.getWorldPosition(new T.Vector3())
  function aim(a,b,d){
    const joint=bone(a)
    const q=new T.Quaternion().setFromUnitVectors(pos(bone(b)).sub(pos(joint)).normalize(),new T.Vector3(...d).normalize())
    const parent=joint.parent.getWorldQuaternion(new T.Quaternion())
    joint.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent))
  }
  const project=v=>{v.project(camera);return [(1+v.x)*w/2,(1-v.y)*h/2]}
  const draw=t=>{
    const view=shot.camera
    camera.clearViewOffset()
    camera.position.fromArray(view.position);camera.lookAt(...view.target);camera.updateMatrixWorld()
    if(flow&&!gorge){flow(t);cache.delete(view)}
    if(!cache.has(view)){
      renderer.shadowMap.type=T.PCFShadowMap
      renderer.setSize(w,h,false)
      winterSet=sunlitForest(renderer,set,camera,key,shot.lighting.scatter??0,cold||gorge,!!shot.forest.landscape)
      depthPass?.capture(renderer,set,camera,terrain.floor)
      const bg=document.createElement('canvas');bg.width=w;bg.height=h
      const b=bg.getContext('2d')
      b.drawImage(renderer.domElement,0,0)
      const grad=b.createLinearGradient(0,0,0,h)
      grad.addColorStop(0,cold?'#d4eaff65':(flow||shot.forest.landscape)?'#ffedc21b':'#ffedc259');grad.addColorStop(.36,'#ffedc200')
      grad.addColorStop(.58,'#04182500');grad.addColorStop(1,'#0923314a')
      b.fillStyle=grad;b.fillRect(0,0,w,h)
      // Diffuse bright highlights gently into the adjacent shade.
      const glow=document.createElement('canvas');glow.width=w;glow.height=h
      const bloom=glow.getContext('2d')
      bloom.filter='brightness(80%) contrast(220%) blur(12px)'
      bloom.drawImage(bg,0,0)
      b.save();b.globalCompositeOperation='screen';b.globalAlpha=cold?.07:shot.forest.foreground?.25:.21
      b.drawImage(glow,0,0);b.restore()
      // Tilted focus band. Keep the fork and entire approach sharp.
      const soft=document.createElement('canvas');soft.width=w;soft.height=h
      const sc=soft.getContext('2d')
      sc.filter='blur(4.4px)';sc.drawImage(bg,-3,-3,w+6,h+6);sc.filter='none'
      sc.globalCompositeOperation='destination-in'
      const mask=sc.createLinearGradient(0,0,0,h)
      for(const [v,a] of [[0,1],[.21,.79],[.385,0],[.58,0],[.79,.79],[1,1]])mask.addColorStop(v,'rgba(0,0,0,'+a+')')
      sc.fillStyle=mask;sc.fillRect(0,0,w,h);if(!shot.forest.landscape)b.drawImage(soft,0,0)
      cache.set(view,bg)
    }
    ctx.drawImage(cache.get(view),0,0)

    movePlants?.(t)
    if(gorge)flow(ctx,project,t,renderer,camera,winterSet)
    if(tracks)tracks(camera,winterSet.texture,t)
    if(snow)snow(renderer,camera,ctx,winterSet.depthTexture,t)
    for(const [id,{pivot}] of actors){
    if(actors.get(id).bodyPlan)continue
    if(actors.get(id).path){
      const p=pivot.position
      if(p.y<.3){
        const d=Math.abs(p.x+.43*Math.sin(p.z*.54))
        p.y+=T.MathUtils.smoothstep(d,.74,4.6)*(.36+.19*Math.sin(p.x*2+p.z)+.12*Math.cos(p.z*3)+Math.abs(p.x)*.095)
      }
      continue
    }
    if(terrain.shared&&shot.actors.find(a=>a.id===id).asset!=="camper")continue
    obj=pivot.children[0]
    const window=(a,b)=>smooth(t,a,a+.66)*(1-smooth(t,b-.65,b))
    const check=window(12.15,22.9),call=window(25,32.15),blow=window(34.7,37.8)
    // Turn through pelvis and spine with the feet anchored to the capture.
    const scan=.69*window(Math.max(4.05,(sim.snow?.arrival??0)+.43),6.94)-.68*window(7,10.55)
    const yaw=scan+.46*check-.23*call+.32*blow
    const hips=bone('Hips')
    function reach(from,mid,end,target,pole){
      const a=pos(bone(from)),b=pos(bone(mid)),c=pos(bone(end))
      const axis=target.clone().sub(a),l1=b.distanceTo(a),l2=c.distanceTo(b)
      const d=T.MathUtils.clamp(axis.length(),Math.abs(l1-l2)+.001,l1+l2-.0001)
      const along=(d*d+l1*l1-l2*l2)/(2*d)
      axis.normalize()
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
        .multiplyScalar(Math.sqrt(Math.max(0,l1*l1-along*along))).addScaledVector(axis,along)
      aim(from,mid,pole.toArray())
      aim(mid,end,target.clone().sub(pos(bone(mid))).toArray())
    }
    if(cold){
      const state=sim.frames[Math.round(t*sim.fps)][id]
      const depth=sim.snow.depth
      const sink=terrain.shared?0:depth*.26
      pivot.position.y+=sink
      if(state.feet){
        const effort=depth/.34
        hips.position.y-=effort*4.2
        bone('Spine01').rotateX(.24*effort)
        for(const [k,side] of ['Left','Right'].entries()){
          const ankle=bone(side+'Foot')
          const orientation=ankle.getWorldQuaternion(new T.Quaternion())
          const [x,y,z]=state.feet[k]
          const target=new T.Vector3(x,y+sink-.045,z)
          const pole=new T.Vector3(side==='Left'?.21:-.21,0,1).applyQuaternion(pivot.quaternion)
          reach(side+'UpLeg',side+'Leg',side+'Foot',target,pole)
          ankle.quaternion.copy(ankle.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation))
        }
      }
    }
    if(shot.directed)continue
    if(Math.abs(yaw)>.0001){
      const feet=['Left','Right'].map(side=>[side,pos(bone(side+'Foot')),bone(side+'Foot').getWorldQuaternion(new T.Quaternion())])
      hips.position.x+=yaw*6
      hips.position.y-=Math.abs(yaw)*2.6
      hips.rotateY(yaw*.32)
      for(const [side,target,orientation] of feet){
        reach(side+'UpLeg',side+'Leg',side+'Foot',target,new T.Vector3(.35*yaw+(side==='Left'?.16:-.16),0,1))
        const ankle=bone(side+'Foot')
        ankle.quaternion.copy(ankle.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation))
      }
      bone('Spine01').rotateY(yaw*.52)
      bone('neck').rotateY(yaw*.34)
      bone('Head').rotateY(scan*.42)
    }
    const raised=call+blow
    bone('Head').rotateX(.37*check)
    bone('Spine').rotateX(.12*check)
    if(raised>.001||check>.001){
      const head=pos(bone('Head'))
      const target=pos(bone('RightHand')).lerp(head.clone().add(new T.Vector3(-.115,.024,.012)),call)
        .lerp(head.clone().add(new T.Vector3(-.02,-.06,.18)),blow)
        .lerp(head.clone().add(new T.Vector3(.08,-.265,.36)),check)
      reach('RightArm','RightForeArm','RightHand',target,new T.Vector3(-.67,-1,.45))
      if(check>.001){
        const tap=pos(bone('LeftHand')).lerp(target.clone().add(new T.Vector3(.092,.055,-.06)),check)
        reach('LeftArm','LeftForeArm','LeftHand',tap,new T.Vector3(.9,-1,.15))
      }
    }
    phone.visible=check+call>.16;whistle.visible=blow>.16
    const hand=pos(bone('RightHand'))
    phone.position.copy(hand).add(new T.Vector3(.03,.065,.03))
    phone.rotation.set(-.58*check,1.45*call+.5*check,0)
    whistle.position.copy(hand).add(new T.Vector3(.02,.05,-.038))
    phone.position.lerp(pos(bone('Head')).add(new T.Vector3(-.103,.067,0)),call)
    }
    if(shot.directed){
      if(renderer.domElement.width!==w)renderer.setSize(w,h,false)
      renderer.render(scene,camera)
      ctx.drawImage(renderer.domElement,0,0)
    }else{
    const [sx,sy]=project(actors.get('hiker').pivot.position.clone())
    const ox=Math.floor(sx-160),oy=Math.floor(sy-290)
    camera.setViewOffset(w,h,ox,oy,390,390)
    if(cold)renderer.setViewport(0,0,390,390)
    else if(renderer.domElement.width!==390)renderer.setSize(390,390,false)
    renderer.render(scene,camera)
    if(cold){
      ctx.drawImage(renderer.domElement,0,h-390,390,390,ox,oy,390,390)
      renderer.setViewport(0,0,w,h)
    }else ctx.drawImage(renderer.domElement,ox,oy)
    }
    if(!cold)for(let j=0;j<96;j++){
      const a=(Math.sin(j*367.23)*.5+.5)*w+21*Math.sin(t*.55+j)
      const b=(j*163.37+t*(4+j%8))%h
      ctx.fillStyle='rgba(255,233,170,'+(.19+.18*Math.sin(t+j))+')'
      ctx.beginPath();ctx.arc(a,b,.6+j%3*.53,0,7);ctx.fill()
    }
    drift?.(ctx,project,t)
    gestureInk(ctx,actors,project,shot.marksFX,t,w)
    const line=shot.lines?.find(([a,b])=>t>=a&&t<b)
    if(line&&!location.hash.includes("stills")){
      const lines=line[2].split('\n')
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.font='bold 46px Thonburi, sans-serif'
      const base=h*.735
      const fade=ctx.createLinearGradient(0,base-152,0,base+152)
      fade.addColorStop(0,'#07100b00');fade.addColorStop(.5,'#07100bc4');fade.addColorStop(1,'#07100b00')
      ctx.fillStyle=fade;ctx.fillRect(0,base-152,w,304)
      ctx.shadowColor='#100c05';ctx.shadowBlur=7;ctx.shadowOffsetY=3
      lines.forEach((s,i)=>{
        ctx.fillStyle=i===lines.length-1&&lines.length>1||t>=38||line[0]===4?'#ffdb77':'#fffdf3'
        ctx.fillText(s,w/2,base+(i-(lines.length-1)/2)*65,w*.89)
      })
      ctx.restore()
    }
  }
  draw.dispose=()=>{depthPass?.dispose();winterSet?.dispose();cache.clear()}
  return draw
}
