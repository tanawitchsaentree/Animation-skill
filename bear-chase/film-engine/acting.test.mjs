import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {resolveClip} from './animation.mjs'
import {direct} from './director.mjs'
import {simulate} from './simulator.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'

globalThis.ProgressEvent??=class{}
const read=file=>readFileSync(new URL(file,import.meta.url))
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
import {clipPose,footwork} from './footwork.mjs'
import {performer} from './performance.mjs'
const shot=direct(json('ensemble.json'))
for(const a of shot.actors)a.strides={walk:{metres:asset.clips.walk.metres,seconds:actions.get('walk').getClip().duration}}
const sim=await simulate(shot)
test('attention leads the pelvis, then eases toward the speaker or mark',()=>{
  const turn=sim.frames.map(f=>f.guide).filter(f=>f.gesture==='point')
  assert.ok(Math.abs(turn[2].headYaw)>.5)
  assert.equal(turn[2].yaw,turn[0].yaw)
  assert.ok(Math.abs(turn.at(-1).aimYaw)<.01)
  assert.ok(turn.at(-1).headPitch>.2)
})
for(const spec of shot.actors)test(spec.id+' supports weight on the bound camper rig and seeks deterministically',()=>{
  const rig={pivot,mixer,actions},plant=footwork(rig,sim,spec)
  const perform=performer(pivot,{...spec,coat:null},new Map([['trail-phone',new T.Group()]]))
  const sample=i=>{
    clipPose(rig,sim,spec.id,i,15)
    const raw=['LeftFoot','RightFoot'].map(pos)
    const feet=plant(i)
    perform(sim.frames[i][spec.id])
    return {raw,feet,ankles:['LeftFoot','RightFoot'].map(pos),hand:pos('RightHand'),head:pos('Head')}
  }
  let prev,raw=0,after=0,count=0,maxJump=0
  const snapshots=[]
  for(let i=0;i<sim.frames.length;i++){
    const cur=sample(i)
    if(spec.id==='guide'&&i===Math.round(shot.review.stillAt*sim.fps)){
      const shoulder=pos('RightArm')
      const pointing=cur.hand.clone().sub(shoulder).normalize()
      const goal=new T.Vector3(...json('ensemble.json').marks.exit).sub(shoulder).normalize()
      assert.ok(pointing.dot(goal)>.96,'arm must point toward the scripted fork')
    }
    snapshots.push(cur.hand.toArray())
    const f=sim.frames[i][spec.id]
    for(const [k,p] of cur.ankles.entries()){
      assert.ok(p.toArray().every(Number.isFinite))
      if(prev)maxJump=Math.max(maxJump,p.distanceTo(prev.ankles[k]))
      if(!(spec.id==='guide'?f.gesture==='point':f.action==='walk'))continue
      if(!cur.feet?.[k].locked||!prev?.feet?.[k].locked)continue
      const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
      raw=Math.max(raw,dist(cur.raw[k],prev.raw[k]))
      after=Math.max(after,dist(p,prev.ankles[k]))
      count++
    }
    prev=cur
  }
  console.log({actor:spec.id,count,raw,after,maxJump})
  assert.ok(maxJump<.15)
  assert.ok(count>12&&raw>.001&&after<.001)
  for(const i of [202,49,301,202,49])assert.ok(sample(i).hand.distanceTo(new T.Vector3(...snapshots[i]))<1e-6)
})
test('a reverse destination cues a stationary turn before the first stride',async()=>{
  const scene=json('ensemble.json')
  scene.cast=[{...scene.cast[0],yaw:Math.PI,position:[0,.018,0]}]
  scene.marks.forward=[0,0,2]
  scene.beats=[{id:'leave',actor:'guide',action:'walk',target:'forward',at:0}]
  const {frames}=await simulate(direct(scene))
  const first=frames.findIndex(f=>f.guide.action==='walk')
  assert.ok(first>25)
  assert.ok(Math.cos(frames[first].guide.yaw)>.97)
  assert.ok(frames.slice(0,first).every(f=>Math.abs(f.guide.position[2])<.001))
  assert.ok(Math.abs(frames.at(-1).guide.position[2]-2)<.05)
})
