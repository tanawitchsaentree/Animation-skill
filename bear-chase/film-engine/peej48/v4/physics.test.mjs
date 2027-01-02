import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {resolveClip} from '../../animation.mjs'
import {direct} from '../../director.mjs'
import {simulate} from '../../simulator.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'

globalThis.ProgressEvent??=class{}
const read=file=>readFileSync(new URL("../../"+file,import.meta.url))
const json=file=>JSON.parse(read(file))
const asset=json('library.json').camper,bytes=read(asset.model)
const jsonSize=bytes.readUInt32LE(12),gltf=JSON.parse(bytes.subarray(20,20+jsonSize))
delete gltf.images;delete gltf.textures;delete gltf.materials
for(const mesh of gltf.meshes)for(const primitive of mesh.primitives)delete primitive.material
gltf.buffers[0].uri='data:application/octet-stream;base64,'+bytes.subarray(28+jsonSize).toString('base64')
const model=await new GLTFLoader().parseAsync(JSON.stringify(gltf),'')
const pivot=new T.Group().add(model.scene),mixer=new T.AnimationMixer(model.scene)
const actions=new Map(Object.entries(asset.clips).map(([key,s])=>[key,mixer.clipAction(resolveClip(model,s,s.path&&json(s.path)))]))
const pos=name=>pivot.getObjectByName(name).getWorldPosition(new T.Vector3())
import {clipPose,footwork,sit} from '../../footwork.mjs'
import {performer} from '../../performance.mjs'
const shot=direct(json('peej48/v4/C.json'))
for(const a of shot.actors)a.strides={walk:{metres:asset.clips.walk.metres,seconds:actions.get('walk').getClip().duration}}
const sim=await simulate(shot)
import {wildlifePath} from '../../wildlife-path.mjs'
test('both feet keep contact as hips descend to the bank seat',()=>{
 const spec=shot.actors[0],rig={pivot,mixer,actions},plant=footwork(rig,sim,spec)
 const perform=performer(pivot,spec,new Map([['trail-pack',new T.Group()]]))
 const sample=i=>{
   clipPose(rig,sim,spec.id,i,15);plant(i);sit(pivot,spec.seat,i/sim.fps);perform(sim.frames[i][spec.id],i/sim.fps)
   return ['LeftFoot','RightFoot','Hips','Head'].map(pos)
 }
 const start=sample(24)
 let maxDrift=0,maxStep=0,prev=start
 for(let i=25;i<sim.frames.length;i++){
   const pose=sample(i)
   for(let k=0;k<2;k++)maxDrift=Math.max(maxDrift,start[k].distanceTo(pose[k]))
   maxStep=Math.max(maxStep,pose[2].distanceTo(prev[2]));prev=pose
 }
 const descent=start[2].y-prev[2].y
 console.log({descent,maxDrift,maxStep})
 assert.ok(descent>.26&&descent<.5)
 assert.ok(maxDrift<.01)
 assert.ok(maxStep<.04)
})
test('robin flight and rabbit bounds remain finite through scene boundaries',()=>{
 for(const source of ['B','C']){
 const cast=direct(json('peej48/v4/'+source+'.json')).actors
 for(const actor of cast.slice(1)){
  const path=wildlifePath(actor)
  let prev
  for(let i=0;i<=315;i++){
   const p=new T.Vector3(...path({},i/30).position)
   if(prev)assert.ok(p.distanceTo(prev)<.42)
   prev=p
  }
 }
 }
})
import {packMotion,springTrack} from '../../wind.mjs'
test('D hand pose and pack response through all gesture transitions',async()=>{
 const src=direct(json('peej48/v4/D.json')),spec=src.actors[0]
 spec.strides=shot.actors[0].strides
 const seq=await simulate(src),rig={pivot,mixer,actions},plant=footwork(rig,seq,spec)
 const props=new Map(['trail-phone','trail-whistle','trail-pack'].map(k=>[k,new T.Group()]))
 const pose=performer(pivot,spec,props),motion=packMotion(seq,spec,src.forest.wind)
 const wrist=pivot.getObjectByName('RightHand')
 let prev,max=0,where=0,peak=0,grip=0
 for(let i=0;i<seq.frames.length;i++){
   clipPose(rig,seq,spec.id,i,15);plant(i)
   pose(seq.frames[i][spec.id],i/seq.fps,motion(i))
   const q=wrist.quaternion.clone()
   if(prev&&prev.angleTo(q)>max){max=prev.angleTo(q);where=i}
   prev=q;peak=Math.max(peak,Math.abs(motion(i)[0]))
   pivot.traverse(n=>{if(n.morphTargetInfluences?.length)grip=Math.max(grip,...n.morphTargetInfluences)})
 }
 console.log({maxDegrees:max*180/Math.PI,where,peak,grip})
 assert.ok(max<.75)
 assert.ok(peak>0&&peak<.025)
 assert.ok(grip>.9)
})
test('spring dissipates a gust after the force stops',()=>{
 const values=springTrack(180,30,t=>t>0&&t<1?12:0,64,7)
 assert.ok(Math.max(...values)>.1&&Math.abs(values.at(-1))<.0001)
})
test('all delivery cameras keep 45° pitch and a diagonal bearing',()=>{
 for(const name of 'ABCD'){
  const {camera,forest}=json('peej48/v4/'+name+'.json')
  const p=new T.Vector3(...camera.position).sub(new T.Vector3(...camera.target))
  assert.ok(Math.abs(Math.atan2(p.y,Math.hypot(p.x,p.z))-Math.PI/4)<1e-8)
  assert.ok(Math.abs(p.x)>1&&forest.foreground)
  assert.ok(Math.abs(forest.foreground.azimuth-Math.atan2(p.x,p.z))<1e-6)
 }
})
test('ink eases once, overshoots gently and leaves the frame',async()=>{
 const {gestureInk}=await import('../../marks.mjs')
 for(const name of 'ABD'){
  const {marksFX}=json('peej48/v4/'+name+'.json')
  const cue=marksFX[0],scales=[]
  const c=new Proxy({scale:x=>scales.push(x)},{get:(o,k)=>o[k]??(()=>{})})
  for(let n=-1;n<=101;n++){
   gestureInk(c,new Map([[cue.actor,{pivot}]]),()=>[0,0],marksFX,cue.at+n/100*cue.duration,720)
  }
  const peak=Math.max(...scales)
  assert.ok(peak>1&&peak<1.09)
  assert.ok(scales.length>=99&&scales.length<=101)
  assert.ok(scales.slice(40,70).every(s=>Math.abs(s-1)<.001))
 }
})
