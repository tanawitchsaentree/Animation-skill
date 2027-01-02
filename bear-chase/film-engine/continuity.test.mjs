import test from 'node:test'
import assert from 'node:assert/strict'
import {checkContinuity,findContinuity} from './continuity.mjs'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
const lock={reference:'test',camera:{position:[10,34,32],target:[0,0,0],fov:23},actor:{asset:'a',id:'hero',coat:'red'},pack:{id:'bag',asset:'b'},hashes:{a:'1',b:'2'}}
const shot={camera:lock.camera,actors:[lock.actor],props:[{...lock.pack,owner:'hero'}]}
const reg={a:{sha256:'1'},b:{sha256:'2'}}
test('nested scenes inherit continuity without a scene flag',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'film-check-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await writeFile(path.join(dir,'.film-continuity.json'),JSON.stringify(lock))
  const found=await findContinuity(path.join(dir,'next','src','new.json'))
  assert.deepEqual(found,lock)
  checkContinuity(found,shot,reg)
})
for(const [name,change] of Object.entries({
  camera:s=>s.camera.position[0]++,lens:s=>s.camera.fov++,actor:s=>s.actors[0].asset='other',
  costume:s=>s.actors[0].coat='orange',size:s=>s.actors[0].scale=2,bag:s=>s.props=[],
  bytes:(s,r)=>r.a.bytes='AQID'
}))test('stop drift in '+name,()=>{
 const s=structuredClone(shot),r=structuredClone(reg)
 change(s,r)
 assert.throws(()=>checkContinuity(lock,s,r),/Continuity mismatch/)
})
