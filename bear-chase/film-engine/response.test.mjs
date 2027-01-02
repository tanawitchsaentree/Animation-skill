import test from 'node:test'
import assert from 'node:assert/strict'
import {compose,parseBrief} from './direct-forest.mjs'
import {direct} from './director.mjs'
import {habitat} from './habitat.mjs'
import {inspectMotion,perceive,route} from './response.mjs'
import {simulate} from './simulator.mjs'

async function simulateBrief(brief){
 const shot=direct(await compose(brief))
 for(const a of shot.actors)a.strides=a.react?
   {walk:{seconds:1.625,metres:.95732},run:{seconds:2/3,metres:2.96842}}:
   {walk:{seconds:1.1,metres:1.4974}}
 return simulate(shot)
}
test('fixed terrain and sight occlusion are independent of direction',()=>{
 const config={seed:459,landscape:'track',season:'summer',creek:true,objects:[{kind:'pine',x:0,z:0,h:5,r:.24}]}
 const land=habitat(config)
 assert.deepEqual(land.objects,habitat(config).objects)
 assert.ok(land.clearance(0,0)<0)
 assert.ok(land.clearance(4.5,0)<0)
 assert.ok(land.height(4.5,0)<-.2)
 const observer={height:1,yaw:0,react:{hearing:4},body:{translation:()=>({x:0,y:0,z:-1})}}
 const hiker={height:1.75,body:{translation:()=>({x:0,y:0,z:1})}}
 assert.equal(perceive(land,observer,hiker).visible,false)
 assert.equal(perceive(land,observer,hiker).heard,false)
 hiker.actualSpeed=1.2
 assert.equal(perceive(land,observer,hiker).heard,true)
 assert.equal(land.visible({x:0,y:1,z:-1},{x:0,y:1,z:-2}),true)
})
test('blocked soft goal uses reachable endpoint, not inside rock',()=>{
 const query={findClosestPoint:()=>({success:true,point:{x:1,y:0,z:0}}),computePath:(_,p)=>({success:true,path:[p]})}
 const land={height:()=>0,clearance:x=>1.5-x}
 const actor={id:'w',radius:.42,body:{translation:()=>({x:0,y:0,z:0})}}
 const goal={x:1.4,z:0}
 assert.equal(route(query,land,actor,goal,true).at(-1).x,1)
 assert.throws(()=>route(query,land,actor,goal),/Unreachable/)
})
test('regression: catch spin after proof, even with wrapped headings',()=>{
 const frames=Array.from({length:240},(_,i)=>({w:{position:[0,0,0],yaw:Math.atan2(Math.sin(Math.max(0,i-90)*.1),Math.cos(Math.max(0,i-90)*.1)),phase:i/30}}))
 assert.throws(()=>inspectMotion(frames,[{id:'w'}]),/Spin/)
})
test('reject sustained slow playback, sliding support and jumps',()=>{
 const frames=Array.from({length:60},(_,i)=>({w:{action:'walk',phase:i/90,position:[0,0,i/30],yaw:0}}))
 const actors=[{id:'w',strides:{walk:{}}}]
 assert.throws(()=>inspectMotion(frames,actors),/Slow gait/)
 for(const [i,{w}] of frames.entries()){w.phase=i/30;w.feet=[[i*.05,0,0]];w.loaded=[true]}
 assert.throws(()=>inspectMotion(frames,actors),/Foot slide/)
 frames[1].w.position[0]=2
 assert.throws(()=>inspectMotion(frames,actors),/Motion jump/)
})
test('short direction responds to actual arrival and changing position',async()=>{
 const b=parseBrief('เดิน หมาป่าเข้าใกล้ โบกมือ ถอย')
 const first=await simulateBrief(b),second=await simulateBrief({...b,from:[.35,3.6],to:[.2,-1.6]})
 const at=s=>s.events.find(e=>e.state==='retreat').time
 assert.ok(at(second)>at(first)+.4)
 for(const s of [first,second]){
  const signal=s.events.find(e=>e.beat==='travel'&&e.type==='finished')
  assert.ok(at(s)>signal.time)
  assert.deepEqual(s.events.filter(e=>e.state).map(e=>e.state),['approach','watch','retreat','safe'])
  assert.ok(s.audit.animal1.peakSpeed>2)
  assert.ok(s.audit.hiker.peakSpeed>1.2)
 }
 assert.notDeepEqual(first.frames.at(-1).animal1.position,second.frames.at(-1).animal1.position)
 assert.deepEqual(first.frames,(await simulateBrief(b)).frames)
})
test('a new rock changes the path, a rock over an explicit spawn aborts',async()=>{
 const rock={kind:'rock',x:0,z:.4,r:.43,h:.52}
 const b={from:[0,3],to:[0,-2],gesture:null,duration:10}
 const sim=await simulateBrief({...b,objects:[rock]})
 for(const f of sim.frames){
   const [x,,z]=f.hiker.position
   assert.ok(Math.hypot(x-rock.x,z-rock.z)>rock.r+.31)
 }
 await assert.rejects(simulateBrief({...b,objects:[{...rock,z:3}]}),/Obstructed spawn/)
})
test('Thai commands fail loudly on unsupported direction',()=>{
 assert.throws(()=>parseBrief('เดิน บิน'),/Unknown/)
 assert.throws(()=>parseBrief('ถอย'),/ระบุ/)
})
