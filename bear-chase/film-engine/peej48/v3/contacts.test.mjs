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
const shot=direct(json('peej48/v3/C.json'))
for(const a of shot.actors)a.strides={walk:{metres:asset.clips.walk.metres,seconds:actions.get('walk').getClip().duration}}
const sim=await simulate(shot)
import {wildlifePath} from '../../wildlife-path.mjs'
test('both feet keep contact as hips descend to the bank seat',()=>{
 const spec=shot.actors[0],rig={pivot,mixer,actions},plant=footwork(rig,sim,spec)
 const perform=performer(pivot,spec,new Map([['trail-pack',new T.Group()]]))
 const sample=i=>{
   clipPose(rig,sim,spec.id,i,15);plant(i);sit(pivot,spec.seat,i/sim.fps);perform(sim.frames[i][spec.id])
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
 const cast=direct(json('peej48/v3/'+source+'.json')).actors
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
