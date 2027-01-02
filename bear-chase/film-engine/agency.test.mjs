import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector2} from 'three'
import {readFileSync} from 'node:fs'
import {direct} from './director.mjs'
import {buildScene,directInput,parseBrief} from './brief.mjs'
import {observe,protection} from './agency.mjs'
import {groundMotion,locomotor} from './locomotor.mjs'
import {motionAudit} from './motion-audit.mjs'

const template=JSON.parse(readFileSync(new URL('./peej48/v4/A.json',import.meta.url)))
const world={visible:()=>true,height:()=>0}
const actor={id:'hiker',height:1.75,radius:.31,yaw:0,body:{translation:()=>({x:0,y:0,z:0})},
  initial:'stand',action:'stand',phase:0,strides:{walk:{metres:1.5,seconds:1.03},run:{metres:3.16,seconds:2/3}}}
const rig={leg:.735,hip:.984,span:.19,foot:.15}
const dt=1/60
test('brief describes goals, no scheduled motion or species-dependent escape',()=>{
  for(const [words,goal] of [['','rest'],['เดินไปเรื่อย','travel'],['วิ่งหนี','flee'],['หาที่หลบ','hide'],['เดินไปเรื่อย หมาป่าไล่','travel']]){
    const take=direct(buildScene(parseBrief(words),template))
    assert.equal(take.actors[0].autonomy.goal,goal)
    assert.equal(take.cues.length,0)
    if(take.actors.length>1)assert.equal(take.actors[1].react.mode,'pursue')
  }
  const free=direct(buildScene({action:'walk',from:[.5,1.5]},template))
  assert.equal(free.edit.frames,240)
  assert.equal(free.cues.length,0)
  assert.equal(free.actors[0].position[0],.5)
  const marked=direct(buildScene({to:[0,-1]},template))
  assert.equal(marked.actors[0].autonomy,undefined)
  assert.equal(marked.cues[0].do,'move')
  assert.throws(()=>buildScene({action:'flee',to:[0,0]},template),/free goal/)
})
test('approach geometry, visibility, hearing and short memory drive risk',()=>{
  const risk=(id,v,land=world,noise=0)=>{
    const memory=new Map()
    const o={id,x:0,z:5,radius:.8,height:2,velocity:v,noise}
    let list
    for(let i=0;i<30;i++)list=observe(actor,[o],land,memory,i*dt,dt)
    assert.equal(observe(actor,[],land,memory,5,dt).length,0)
    return list[0]?.risk??0
  }
  assert.ok(risk('unseen-model',[0,-4])>.8)
  assert.equal(risk('wolf',[0,-4]),risk('box',[0,-4]))
  assert.equal(risk('wolf',[0,4]),0)
  assert.equal(risk('box',[4,0]),0)
  const blind={...world,visible:()=>false}
  assert.equal(risk('box',[0,-4],blind),0)
  assert.ok(risk('box',[0,-4],blind,7)>.6)
})
test('cover requires screening both shoulders and torso',()=>{
  const score=visible=>protection({...world,visible},new Vector2(0,4),{x:0,z:0,y:1},actor.radius,actor.height)
  assert.equal(score(()=>true),0)
  assert.equal(score((a,b)=>Math.abs(b.x)>.01),1/3)
  assert.equal(score(()=>false),1)
})
function exercise(input,goal=new Vector2(),options={},allowed=()=>true){
  const role={...actor,...options},motor=locomotor(role,rig,allowed)
  const results=[]
  for(let i=0;i<240;i++){
    const v=motor.command(goal,input(i*dt),dt)
    const f=motor.feedback({x:v.x*dt,z:v.y*dt},dt)
    results.push({...f,speed:v.length()})
  }
  return results
}
test('same intent on weak and strong moving ground, with reachable feet only',()=>{
  const base=exercise(()=>({}))
  const shake=a=>groundMotion({acceleration:[a,0],frequency:1.45,ramp:4})
  const small=shake(.24),large=shake(5.8)
  const weak=exercise(t=>({acceleration:small(t)})),strong=exercise(t=>({acceleration:large(t)}))
  assert.equal(base.at(-1).steps,0)
  assert.ok(weak.some(f=>Math.abs(f.shift[0])>.0001))
  assert.equal(weak.at(-1).steps,0)
  assert.ok(strong.at(-1).steps>0)
  assert.ok(strong.some(f=>f.support.some(v=>v[1]>.01)))
  for(const [i,f] of strong.entries())if(i)for(const [k,p] of f.support.entries())
    assert.ok(Math.hypot(...p.map((x,j)=>x-strong[i-1].support[k][j]))<.07)
  assert.equal(exercise(t=>({acceleration:large(t)}),new Vector2(),{},()=>false).at(-1).steps,0)
  assert.throws(()=>exercise(()=>({acceleration:[20,0]})),/fall simulation/)
  assert.throws(()=>groundMotion({acceleration:[0,0],frequency:60}),/frequency/)
})
test('friction, load and collision feedback change the realised gait',()=>{
  const target=new Vector2(0,4)
  const normal=exercise(()=>({}),target)
  const load=exercise(()=>({}),target,{load:30})
  const ice=exercise(()=>({friction:.15}),target)
  assert.ok(normal[30].speed>load[30].speed&&load[30].speed>ice[30].speed)
  const motor=locomotor({...actor},rig)
  for(let i=0;i<120;i++){
    motor.command(target,{},dt)
    assert.equal(motor.feedback({x:0,z:0},dt).cycle,0)
  }
})
test('continuous root transport cannot hide a teleport or a wrist pop',()=>{
  const frame=(x,d)=>({root:[x,0,0],joints:{LeftHand:[x+d,0,0,0,0,0,1]},speed:4.5})
  assert.equal(motionAudit([frame(0,0),frame(.15,0)]).errors.length,0)
  const report=motionAudit([frame(0,0),frame(.5,.25)])
  assert.deepEqual(report.errors.map(e=>e.name),['rootMismatch','wristTravel'])
})

test('a later environmental direction retains the take instead of replacing the goal',()=>{
  const scene=buildScene(parseBrief('ใบไม้ร่วง เดินไปเรื่อย เสียงซ้าย'),template)
  const changed=directInput(parseBrief('หมาป่าไล่'),scene,template)
  assert.deepEqual(changed.cast[0],scene.cast[0])
  assert.deepEqual(changed.edit,scene.edit)
  assert.deepEqual(changed.forest,scene.forest)
  assert.equal(scene.cast.length,1)
  assert.equal(changed.cast[1].react.mode,'pursue')
  assert.deepEqual(direct(changed).cues,[])
})
