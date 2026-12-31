import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {direct} from './director.mjs'
import {simulate} from './simulator.mjs'
import {decodeProp,propHash} from './project-props.mjs'
const sample=JSON.parse(await fs.readFile(new URL('ensemble.json',import.meta.url)))
test('cloned performers share a rig, react on proximity, then wait on actual arrival',async()=>{
  const shot=direct(sample)
  assert.equal(shot.actors[0].asset,shot.actors[1].asset)
  assert.notEqual(shot.actors[0].coat,shot.actors[1].coat)
  assert.equal(sample.cues,undefined)
  const times=async speed=>{
    shot.cues[0].speed=speed
    const {events,frames}=await simulate(shot)
    const noticed=events.find(e=>e.type==='noticed')
    const start=i=>events.find(e=>e.type==='cue'&&e.index===i).time
    const end=id=>events.find(e=>e.beat===id).time
    assert.ok(start(1)>=noticed.time+.23-1e-6)
    assert.equal(start(2),end('approach'))
    assert.equal(start(3),end('notice'))
    assert.equal(frames[Math.round((start(1)+.5)*30)].guide.gesture,'wave')
    return [noticed.time,end('approach')]
  }
  const fast=await times(1.5),slow=await times(.92)
  assert.ok(slow[0]>fast[0]&&slow[1]>fast[1])
})
test('invalid cast, missing target, circular dependency and overlapping roles fail',async()=>{
  for(const mutate of [s=>s.cast[1].clone='missing',s=>delete s.marks.exit,s=>s.beats[2].after='show',s=>s.beats[1].near='guide']){
    const s=structuredClone(sample);mutate(s);assert.throws(()=>direct(s))
  }
  const s=direct(sample)
  s.cues.push({actor:'guest',at:.5,do:'play',beat:'interrupt',duration:2})
  await assert.rejects(simulate(s),/Overlapping/)
})
test('portable prop roundtrip and pinned bytes',async()=>{
  const data=await fs.readFile(new URL('assets/trail-phone.glb',import.meta.url))
  const sha256=await propHash(data),id='local_'+sha256.slice(0,16)
  const bytes=data.toString('base64')
  assert.deepEqual(Buffer.from(await decodeProp(id,{sha256,bytes})),data)
  await assert.rejects(decodeProp(id,{sha256:'changed',bytes}),/changed/)
})
