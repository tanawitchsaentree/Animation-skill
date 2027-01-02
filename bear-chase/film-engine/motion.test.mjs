import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {buildScene,parseBrief} from './brief.mjs'
import {direct} from './director.mjs'
import {motionAudit,requireMotion} from './motion-audit.mjs'
import {idleCycle,solveArm} from './body-ik.mjs'
import {planCut,cutView,stepsInCut} from './take.mjs'
import {attention} from './attention.mjs'
import {inspectCamper} from './camper-motion.mjs'
import {habitat} from './habitat.mjs'
import {simulate} from './simulator.mjs'
import {resolveClip} from './animation.mjs'
import {measureBody} from './locomotor.mjs'
import {measureSoles} from './snow-gait.mjs'

const read=p=>fs.readFileSync(new URL(p,import.meta.url))
const json=p=>JSON.parse(read(p))
const template=json('peej48/v4/A.json')
const scene=text=>buildScene(parseBrief(text),template)
test('empty, environmental and walking directions have no implicit end gesture',()=>{
  for(const s of ['','พัก','หิมะ','{}']){
    const b=scene(s)
    assert.deepEqual(b.beats,[])
    assert.equal(b.edit,undefined)
  }
  for(const s of ['เดิน','เดินตามทาง','เดินตาทาง','{"action":"walk"}']){
    const b=scene(s)
    assert.deepEqual(b.beats.map(e=>e.action),['walk'])
    assert.ok(b.cast[0].trail.length>1)
    assert.equal(b.edit.frames,240)
  }
  assert.throws(()=>parseBrief('{"loop":true}'),/Unknown/)
})
test('a sound follows distance without changing root, feet or stride and a hidden sight does not fire',()=>{
  const actor={id:'walker',height:1.7,attention:true,stimuli:[{kind:'sound',side:'left'},{kind:'sight',position:[0,1]}]}
  const samples=Array.from({length:180},(_,i)=>({walker:{position:[0,0,i/30],speed:1,phase:i/30,feet:[[i,0,0]],yaw:0}}))
  const before=structuredClone(samples),events=[]
  attention({actors:[actor]},samples,{height:()=>0,visible:()=>false},events)
  assert.equal(events.length,1)
  assert.equal(events[0].sense,'sound')
  assert.ok(Math.abs(events[0].time-3)<.05)
  assert.ok(samples[105].walker.headYaw>.7)
  assert.ok(Math.abs(samples.at(-1).walker.headYaw)<.001)
  for(const [i,{walker:{headYaw,headPitch,...rest}}] of samples.entries())assert.deepEqual(rest,before[i].walker)
})
test('edits retain both support phases and emit each touchdown once',()=>{
 const frames=Array.from({length:18},(_,i)=>({actor:{speed:i>1&&i<16?1:0,loaded:[i>=4&&i<10,i>=11],feet:[[0,0,0],[0,0,0]],phase:i/30}}))
 const sim={frames,fps:30,events:[],cut:planCut(frames,{follow:'actor'})}
 assert.equal(cutView(sim).frames.length,14)
 const cuts=[{start:2,end:7},{start:7,end:16}]
 assert.deepEqual(cuts.flatMap(c=>stepsInCut(sim,'actor',c).map(x=>x.frame+c.start)),[4,11])
 assert.throws(()=>planCut(frames,{in:0,movingIn:['actor']}),/Expected movement/)
})
test('idle has matching endpoints without changing the licensed motion source',()=>{
 const clip=T.AnimationClip.parse(json('assets/stand.animation.json'))
 const cleaned=idleCycle(clip)
 let changed=false
 for(const [i,tr] of cleaned.tracks.entries()){
   const n=tr.getValueSize()
   const first=Array.from(tr.values.slice(0,n)),last=Array.from(tr.values.slice(-n))
   first.forEach((v,j)=>assert.ok(Math.abs(v-last[j])<1e-6))
   if(clip.tracks[i].values.at(-1)!==tr.values.at(-1))changed=true
 }
 assert.ok(changed)
})
test('weak cue blends the elbow and an impossible reach preserves limb lengths',()=>{
 const parent=new T.Group(),hip=new T.Bone(),knee=new T.Bone(),ankle=new T.Bone()
 parent.add(hip);hip.add(knee);knee.add(ankle)
 knee.position.y=ankle.position.y=-.25
 const arm={hip,knee,ankle,upper:.25,lower:.25},pole=new T.Vector3(1,-1,-.5)
 const at=o=>o.getWorldPosition(new T.Vector3()),prev=at(knee)
 solveArm(arm,new T.Vector3(.1,0,.1),pole,.01,1/30)
 assert.ok(at(knee).distanceTo(prev)<.01)
 for(let i=0;i<30;i++)solveArm(arm,new T.Vector3(0,1,0),pole,1,1/30)
 assert.ok(at(ankle).distanceTo(at(hip))<.5)
 assert.ok(Math.abs(at(ankle).distanceTo(at(knee))-.25)<1e-6)
})
test('post-rig gate rejects old head, wrist, snow, elbow, rotation and contact spikes',()=>{
 const v=x=>[x,0,0,0,0,0,1]
 const first={joints:{Head:v(0),RightHand:v(0),LeftFoot:v(0),RightForeArm:v(0)},speed:0,snow:false}
 const second={joints:{Head:v(.26),RightHand:v(.25),LeftFoot:v(.2),RightForeArm:[.17,0,0,1,0,0,0]},speed:0,snow:true,contacts:[{kind:'object',weight:1,error:.49}]}
 const report=motionAudit([first,second])
 for(const key of ['headTravel','wristTravel','footSwitch','elbowTravel','armTurn','miss'])
   assert.ok(report.errors.some(e=>e.name===key))
 assert.throws(()=>requireMotion('actor',report),/failed/)
})

test('real camper walks through a winter event with no braking, restarting or rig spikes',async()=>{
  globalThis.ProgressEvent??=class{}
  const models=new Map(),library=json('library.json')
  const shot=direct(scene('หิมะ เดินตามทาง เสียงซ้าย'))
  for(const key of ['camper','trail-pack','trail-phone','trail-whistle']){
    const bytes=read(library[key].model),n=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+n))
    delete g.images;delete g.textures;delete g.materials
    for(const mesh of g.meshes)for(const p of mesh.primitives)delete p.material
    g.buffers[0].uri='data:application/octet-stream;base64,'+bytes.subarray(28+n).toString('base64')
    models.set(key,await new GLTFLoader().parseAsync(JSON.stringify(g),''))
  }
  const actor=shot.actors[0],model=models.get('camper')
  for(const c of Object.values(library.camper.clips))if(c.path)c.external=json(c.path)
  const walk=library.camper.clips.walk,clip=resolveClip(model,walk,walk.external)
  const running=resolveClip(model,library.camper.clips.run),run=measureSoles(model.scene,running)
  const body=measureBody(model.scene,run)
  actor.strides={walk:{metres:walk.metres,seconds:clip.duration},run:{metres:body.stride,seconds:running.duration}}
  const soles={body,run,walk:measureSoles(model.scene,clip)}
  const sim=await simulate(shot,soles)
  const visible=cutView(sim)
  assert.equal(visible.frames.length,240)
  assert.ok(visible.frames.every(f=>f[actor.id].speed>.5))
  assert.ok(visible.events.some(e=>e.sense==='sound'))
  const plan=inspectCamper(shot,actor,sim,habitat(shot.forest),models,library)
  requireMotion(actor.id,plan.audit)
  assert.ok(plan.audit.peaks.footSwitch.value<.085)

  async function evaluate(brief,world){
    const take=direct(buildScene(brief,template)),role=take.actors[0]
    role.strides=actor.strides
    const result=await simulate(take,soles,world)
    const motion=inspectCamper(take,role,result,habitat(take.forest),models,library)
    requireMotion(role.id,motion.audit)
    return {samples:motion.samples,frames:result.frames.map(f=>f[role.id]),events:result.events}
  }
  const idle={duration:4}
  const quiet=await evaluate(idle)
  const accel=await evaluate({...idle,ground:{frequency:1.45,ramp:4,acceleration:[5.8,0]}})
  assert.ok(accel.events.some(e=>e.type==='balance'))
  assert.ok(accel.samples.some((s,i)=>['LeftFoot','RightFoot'].some(k=>
    Math.abs(s.joints[k][0]-quiet.samples[i].joints[k][0])>.075)))
  const incoming=t=>({entities:[{id:'unlabelled',x:0,z:11-t*3.5,height:3,radius:.9,velocity:[0,-3.5]}]})
  const startled=await evaluate(idle,incoming)
  assert.ok(quiet.frames.every(f=>f.speed===0))
  assert.ok(startled.frames.some(f=>f.action==='run'&&f.speed>3))
  assert.ok(startled.events.some(e=>e.type==='perceived'&&e.target==='unlabelled'))
  const sprint=await evaluate({action:'flee',season:'winter'})
  assert.ok(sprint.frames.some(f=>f.action==='run'&&f.loaded?.some(Boolean)))
  assert.ok(sprint.frames.every((f,i)=>!i||f.motor.cycle>=sprint.frames[i-1].motor.cycle))
  const shakingSnow=await evaluate({action:'walk',duration:4,season:'winter',
    ground:{frequency:1.45,ramp:4,acceleration:[5.8,0]}})
  let transfers=0
  for(const f of shakingSnow.frames)f.motor.support.forEach(([,lift],k)=>{
    if(lift>.005&&f.loaded){
      transfers++
      assert.equal(f.loaded[k],false)
    }
  })
  assert.ok(transfers>0)
  const shelter=await evaluate({action:'hide'})
  const changed=await evaluate({action:'hide',objects:[{kind:'rock',x:1.7,z:1,r:1.05,h:2.8}]})
  for(const r of [shelter,changed]){
    assert.ok(r.events.some(e=>e.state==='covered'&&e.protection>=5/6))
    assert.equal(r.frames.at(-1).speed,0)
  }
  assert.ok(Math.abs(shelter.frames.at(-1).position[0]-changed.frames.at(-1).position[0])>1)
})
