import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {planReview,reviewGate} from './review.mjs'

const home=fileURLToPath(new URL('.',import.meta.url))
const fixture=JSON.parse(await fs.readFile(path.join(home,'walking-contact.json')))
async function scratch(t){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'film-test-'))
  t.after(()=>fs.rm(dir,{force:true,recursive:true}))
  return dir
}

test('look and motion evidence cannot be skipped, reused across builds or replaced',async t=>{
  const dir=await scratch(t)
  const plan={look:['scale','light'],motion:['timing'],mustSee:['walker']}
  const gate=reviewGate(dir,'fixture',plan)
  for(const stage of ['look','motion']){
    await assert.rejects(gate.verify(stage),/Missing/)
    await fs.writeFile(gate.file(stage),'fixture')
    await gate.record(stage)
    const file=path.join(dir,stage+'.json')
    const form=JSON.parse(await fs.readFile(file))
    form.decision='pass'
    await fs.writeFile(file,JSON.stringify(form))
    await assert.rejects(gate.verify(stage),/pending/)
    for(const key in form.observations)form.observations[key]='test fixture '+key
    await fs.writeFile(file,JSON.stringify(form))
    await gate.verify(stage)
    await assert.rejects(reviewGate(dir,'changed',plan).verify(stage),/Stale/)
    await fs.writeFile(gate.file(stage),'changed')
    await assert.rejects(gate.verify(stage),/Stale/)
    await fs.writeFile(gate.file(stage),'fixture')
  }
  await fs.appendFile(path.join(dir,'look.json'),' ')
  await assert.rejects(gate.verify('motion'),/Stale/)
})

test('camera and proof interval catch invisible action',()=>{
  const shot=structuredClone(fixture)
  const poses={walker:{position:[0,0,0]},bear:{position:[3,0,0]}}
  const sim={frames:Array(300).fill(poses),fps:30,events:[{type:'contact',time:5.13}]}
  assert.equal(planReview(shot,sim).count,60)
  shot.camera.position=[6,8,10]
  assert.throws(()=>planReview(shot,sim),/outside/)
  shot.camera=fixture.camera
  shot.review.proofAt=0
  assert.throws(()=>planReview(shot,sim),/contact/)
  shot.review.proofAt=9
  assert.throws(()=>planReview(shot,sim),/earlier/)
})

test('CLI rejects invalid scenes before browser launch',async t=>{
  const dir=await scratch(t)
  const file=path.join(dir,'bad.json')
  for(const [change,pattern] of [
    [s=>s.systems.pop(),/Missing required system/],
    [s=>s.camera.width=1920,/native 9:16/],
    [s=>s.actors[1].asset='rabbit',/does not match/],
    [s=>s.actors.pop(),/Missing planned actor/],
    [s=>s.review.bindings.walker=s.actors[0].asset='rapids-pine-a',/Wrong asset kind/]
  ]){
    const shot=structuredClone(fixture)
    change(shot)
    await fs.writeFile(file,JSON.stringify(shot))
    const result=spawnSync(process.execPath,[path.join(home,'film.mjs'),'render',file,path.join(dir,'bad.mp4')],{encoding:'utf8'})
    assert.notEqual(result.status,0)
    assert.match(result.stderr,pattern)
  }
})

test('every registered model and motion ships with the expected bytes',async()=>{
  const registry=JSON.parse(await fs.readFile(path.join(home,'library.json')))
  const {createHash}=await import('node:crypto')
  async function verify(file,expected){
    const resolved=await fs.realpath(path.resolve(home,file))
    assert.ok(resolved.startsWith(await fs.realpath(home)+path.sep),file)
    assert.equal(createHash('sha256').update(await fs.readFile(resolved)).digest('hex'),expected,file)
  }
  for(const asset of Object.values(registry)){
    await verify(asset.model,asset.sha256)
    for(const clip of Object.values(asset.clips??{})){
      if(clip.path)await verify(clip.path,clip.clipSha256)
      if(clip.source)await verify(clip.source,clip.sourceSha256)
    }
  }
})
