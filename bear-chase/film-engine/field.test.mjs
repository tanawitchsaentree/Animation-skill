import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {Vector3,Box3,AnimationMixer,Quaternion} from 'three'
import {resolveClip} from './animation.mjs'
import {bareModel} from './field-motion.mjs'
import {readGlb} from './field-glb.mjs'
import {fieldLibrary} from './field-loader.mjs'
import {measureBody} from './locomotor.mjs'
import {measureSoles} from './snow-gait.mjs'
import {simulate} from './simulator.mjs'
import {direct} from './director.mjs'
import {habitat} from './habitat.mjs'
import {buildScene,parseBrief,directInput} from './brief.mjs'
import {inspectCamper} from './camper-motion.mjs'
import {requireMotion} from './motion-audit.mjs'
import {cutView} from './take.mjs'

const read=p=>readFileSync(new URL(p,import.meta.url))
const json=p=>JSON.parse(read(p))
const library=json('library.json'),template=json('peej48/v4/A.json')
const create=text=>buildScene(parseBrief(text),template)
test('field build stores three distinct motions and no FBX mesh in scenes',()=>{
  const {originalBytes,cookedBytes,files,outputs}=json('assets/field/manifest.json')
  assert.equal(files['Running To Turn (1).fbx'].motion,files['Running To Turn.fbx'].motion)
  assert.equal(Object.keys(outputs).length,6)
  assert.ok(cookedBytes<originalBytes*.2)
  for(const [file,spec] of Object.entries(outputs)){
    const bytes=read(file)
    assert.equal(bytes.length,spec.bytes)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),spec.sha256)
  }
  const before=create('เดินไปเรื่อย')
  const next=directInput(parseBrief('ไดโนเสาร์ไล่'),before,template)
  assert.deepEqual(next.cast[0],before.cast[0])
  assert.equal(next.cast[1].template,'trex')
  assert.ok(JSON.stringify(next).length<10000)
  assert.equal(next.localProps,undefined)
})
test('each external capture gets its own action in one shared mixer',async()=>{
  const actor=await bareModel(read(library.camper.model)),mixer=new AnimationMixer(actor.scene)
  const actions=['lookRun','backRun','runTurn'].map(key=>{
    const spec=library.camper.clips[key]
    return mixer.clipAction(resolveClip(actor,spec,json(spec.path)))
  })
  assert.equal(new Set(actions).size,actions.length)
})
test('filtered GLB buffers retain joints, materials, attribution and bound clips',async()=>{
  for(const id of ['trex','moose','pcx']){
    const spec=library[id],bytes=read(spec.model),{doc,bin}=readGlb(bytes)
    assert.ok(doc.images.length>0)
    assert.equal(doc.asset.extras.author,spec.credit.author)
    assert.equal(doc.skins?.[0]?.joints.length??0,({trex:141,moose:61,pcx:0})[id])
    for(const v of doc.bufferViews)assert.ok((v.byteOffset??0)+v.byteLength<=bin.length)
    for(const m of doc.meshes)for(const p of m.primitives){
      const index=doc.accessors[p.indices]
      if(index.max)assert.ok(index.max[0]<doc.accessors[p.attributes.POSITION].count)
      assert.ok(doc.materials[p.material])
    }
    const model=await bareModel(bytes),mixer=new AnimationMixer(model.scene)
    for(const c of Object.values(spec.clips)){
      const clip=resolveClip(model,c)
      assert.ok(Math.abs(clip.duration-c.duration)<.001)
      mixer.clipAction(clip).play()
      mixer.update(clip.duration*.45)
      const size=new Box3().setFromObject(model.scene,true).getSize(new Vector3())
      assert.ok(size.toArray().every(n=>Number.isFinite(n)&&n>0))
      mixer.stopAllAction()
    }
  }
})
test('lazy library does not instantiate unused models',async()=>{
  const bind=fieldLibrary({camper:{},wolf:{},pcx:{},trex:{}})
  assert.deepEqual(Object.keys(await bind({actors:[{asset:'camper'}]})),['camper'])
  assert.deepEqual(Object.keys(await bind({actors:[],props:[{asset:'pcx'}]})),['pcx'])
})
test('parked vehicle follows the prop transform in the navigation surface',()=>{
  const src=create('PCX')
  const bike=src.props.find(o=>o.asset==='pcx')
  const land=habitat(direct(src).forest)
  assert.ok(land.clearance(bike.position[0],bike.position[2])<0)
  bike.position=[.2,0,2];bike.yaw=Math.PI/2
  const other=habitat(direct(src).forest)
  assert.ok(other.clearance(.2,2.6)<0)
  assert.ok(other.clearance(.8,2)>0)
})
test('captured running, finite reversal and sensed pursuit survive terrain and the real rig audit',async()=>{
  const models=new Map(),soles={transitions:{}}
  for(const key of ['camper','trail-pack','trail-whistle','trail-phone'])models.set(key,await bareModel(read(library[key].model)))
  const h=models.get('camper')
  for(const [id,c] of Object.entries(library.camper.clips)){
    if(c.path)c.external=json(c.path)
    const clip=resolveClip(h,c,c.external)
    c.duration=clip.duration
    if(c.metres||id==='run')soles[id]=measureSoles(h.scene,clip,c.mode==='transition')
    if(c.mode==='transition')soles.transitions[id]={trajectory:c.external.trajectory,seconds:c.duration}
  }
  soles.body=measureBody(h.scene,soles.run)
  library.camper.clips.run.metres=soles.body.stride
  for(const text of ['วิ่งมองหลัง','วิ่งถอยหลัง','วิ่งกลับตัว','หิมะ วิ่งมองหลัง','หิมะ วิ่งถอยหลัง','หิมะ วิ่งกลับตัว','เดินไปเรื่อย ทีเร็กซ์ไล่','เดิน มูสไล่']){
    const take=direct(create(text)),actor=take.actors[0]
    for(const a of take.actors)a.strides=Object.fromEntries(Object.entries(library[a.asset].clips)
      .filter(([,c])=>c.metres).map(([k,c])=>[k,{seconds:c.duration,metres:c.metres}]))
    const result=await simulate(take,soles)
    const poses=inspectCamper(take,actor,result,habitat(take.forest),models,library)
    requireMotion(actor.id,poses.audit)
    const frames=cutView(result).frames.map(f=>f[actor.id])
    const variant=actor.autonomy.variant
    const a=frames[0],b=frames.at(-1)
    if(variant==='runTurn'){
      assert.equal(result.events.filter(e=>e.state==='settled').length,1)
      assert.ok(Math.abs(b.yaw-a.yaw)>2.7&&Math.abs(b.yaw-a.yaw)<Math.PI)
      assert.equal(b.action,'stand')
      const planted=result.frames.findIndex(f=>f[actor.id].motor?.transition?.settled)
      assert.ok(planted>0)
      for(const foot of ['LeftFoot','RightFoot']){
        const ankle=i=>new Vector3().fromArray(poses.samples.at(i).joints[foot])
        assert.ok(ankle(planted).distanceTo(ankle(-1))<.01,'Keep the final footprint '+foot)
      }
    }else if(variant){
      assert.ok(frames.every(f=>f.action===variant))
      const projected=(b.position[0]-a.position[0])*Math.sin(a.yaw)+(b.position[2]-a.position[2])*Math.cos(a.yaw)
      assert.ok((variant==='backRun'?-1:1)*projected>3)
      // Verify actual rig direction, beyond the controller's requested yaw.
      const facing=poses.samples.filter(f=>f.speed>1.5).map(f=>{
        const q=new Quaternion().fromArray(f.joints.Head,3)
        const head=new Vector3(0,0,1).applyQuaternion(q).setY(0).normalize()
        return head.x*Math.sin(a.yaw)+head.z*Math.cos(a.yaw)
      })
      const mean=facing.reduce((x,y)=>x+y,0)/facing.length
      assert.ok(variant==='backRun'?mean>.8:mean<-.55,'Head direction '+variant+' '+mean)
    }else{
      assert.ok(result.audit.animal1.metres>4)
      assert.ok(result.events.some(e=>e.type==='perceived'&&e.actor===actor.id))
      assert.ok(frames.some(f=>f.action==='run'))
    }
  }
})
