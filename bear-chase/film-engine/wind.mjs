import * as T from 'three'
import {rng,spruceSpray} from './rapids.mjs'

// Semi-implicit Euler, four physics steps per frame. Sampled caches make
// jumping to a still equivalent to continuous playback.
export function gust(t,wind){
 const pulse=.5+.5*Math.sin(2.14*t+.84*Math.sin(1.53*t))
 return wind.speed+wind.bursts*(pulse**3+.14*Math.sin(t*6.42))
}
export function springTrack(n,fps,load,stiffness,drag){
 const h=1/(fps*4),values=[]
 let x=0,speed=0
 for(let step=-fps*8;step<n*4;step++){
  const t=step*h
  speed+=h*(load(t)-stiffness*x-drag*speed)
  x+=speed*h
  if(step>=0&&step%4===0)values.push(x)
 }
 return values
}
export function packMotion(sim,actor,wind){
 const sample=t=>sim.frames[T.MathUtils.clamp(Math.round(t*sim.fps),0,sim.frames.length-1)][actor.id]
 const gait=t=>{
   const f=sample(t)
   return f.motor?f.motor.move*(1+.35*f.motor.mix):f.action==='walk'?1:0
 }
 const phase=t=>sample(t).motor?2*Math.PI*sample(t).motor.cycle:6.05*t
 const x=springTrack(sim.frames.length,sim.fps,t=>.18*gust(t+wind.start,wind)+gait(t)*1.4*Math.sin(phase(t)),156,13)
 const y=springTrack(sim.frames.length,sim.fps,t=>gait(t)*2.8*Math.sin(2*phase(t)),235,13)
 return i=>[x[i],y[i]]
}
export function breeze(scene,shot,sim,surface){
 const {wind,seed}=shot.forest,random=rng(seed+192),{frames,fps}=sim
 const field=t=>gust(t+wind.start,wind)
 const leaf=new T.BufferGeometry()
 leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.16,.09,.32,-.18,.14,.66,0,.26,1,.2,.11,.63,.15,.08,.3,0,.19,.49],3))
 leaf.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);leaf.computeVertexNormals()
 const fern=new T.PlaneGeometry(.72,1,2,8)
 const points=fern.attributes.position
 for(let j=0;j<points.count;j++){
   const d=.5+points.getY(j),width=points.getX(j)
   points.setXYZ(j,width,.41*d-.46*d*d+.13*Math.abs(width),d)
   fern.attributes.uv.setXY(j,d,width+.5)
 }
 fern.computeVertexNormals()
 const greens=new T.InstancedMesh(fern,new T.MeshBasicMaterial({map:spruceSpray(random),alphaTest:.32,side:T.DoubleSide}),1700)
 const loose=new T.InstancedMesh(leaf,new T.MeshBasicMaterial({side:T.DoubleSide}),68)
 for(const mesh of [greens,loose]){
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh)
 }
 const clusters=[],parts=[],temp=new T.Object3D()
 const bank=shot.forest.landscape==='gorge'
 const single=shot.forest.landscape==='track'
 for(let j=0;j<59;j++){
  const z=random()*8.6-4.45,side=random()>.5?1:-1
  const x=bank?(-1.25-random()*2.8):side*((single?1.27:1.25+Math.max(0,-z)*.8)+random()*2.7)
  const y=surface(x,z)-.062
  if((single&&Math.abs(z+1.4)<.5)||Math.hypot(x,z)<1.32)continue
  const length=.21+random()*.43,phase=random()*6.28
  const track=springTrack(frames.length,fps,t=>{
    const g=field(t-x*.14+z*.06)
    return g*g*(.47+.19*Math.sin(t*5.8+phase))
  },55+random()*36,6+random()*3)
  for(let k=0;k<18;k++){
    const i=clusters.length
    greens.setColorAt(i,new T.Color().setRGB(.62+random()*.54,.53+random()*.48,.39+random()*.48))
    clusters.push({x,y,z,track,len:length*(.55+random()*.56),yaw:k*2.4,pitch:.38+random()*.95,phase})
  }
 }
 greens.count=clusters.length
 for(let j=0;j<loose.count;j++){
   const h=1/(fps*4),a=random()*7,scale=.075+.118*random(),offset=random()*11-5
   let x=-9-random()*5,z=offset,y=3+random()*6,vx=0,vy=0,vz=0,roll=a
   const trace=[]
   for(let k=-fps*4*8;k<frames.length*4;k++){
     const t=k*h,g=field(t-.13*x)
     vx+=(g-vx)*h*1.8
     vz+=(.45+.9*Math.sin(t*3.8+a)-vz)*h*2
     vy+=(-9.81-3.4*vy*Math.abs(vy)+g*.57*Math.sin(roll))*h
     x+=vx*h;y+=vy*h;z+=vz*h
     const floor=surface(x,z)+.035
     if(y<floor){y=floor;vy=Math.abs(vy)*.22;vx*=.76;vz*=.7}
     roll+=h*(1.3+g*.81+Math.sin(a+t*4))
     if(x>12||z>11){x=-8;y=3.8+random()*5;z=offset}
     if(k>=0&&k%4===0)trace.push([x,y,z,roll,y-floor])
   }
   loose.setColorAt(j,new T.Color().setHSL(.064+random()*.142,.68,.32+.13*random()))
   parts.push({trace,scale})
 }
 return t=>{
   const i=Math.min(frames.length-1,Math.round(t*fps))
   for(const [k,p] of clusters.entries()){
     temp.position.set(p.x,p.y,p.z);temp.scale.setScalar(p.len)
     temp.rotation.set(-p.pitch,p.yaw,-p.track[i]*(.93+.17*Math.sin(t*7+p.phase+k)),'ZYX')
     temp.updateMatrix();greens.setMatrixAt(k,temp.matrix)
   }
   for(const [k,p] of parts.entries()){
     const [x,y,z,spin,gap]=p.trace[i]
     temp.position.set(x,y,z);temp.scale.setScalar(p.scale)
     const free=T.MathUtils.smoothstep(gap,0,.24)
     temp.rotation.set(spin*free,spin*.7,free*Math.sin(spin*.76))
     temp.updateMatrix();loose.setMatrixAt(k,temp.matrix)
   }
   greens.instanceMatrix.needsUpdate=loose.instanceMatrix.needsUpdate=true
 }
}
