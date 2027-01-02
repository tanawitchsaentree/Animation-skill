import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {simulate} from './simulator.mjs'
import {direct} from './director.mjs'
import {bank} from './creek.mjs'
import {planReview} from './framing.mjs'
const read=f=>readFile(new URL('fork58/'+f,import.meta.url),'utf8')
test('three alternate choices share one fork and stay clear of the water',async()=>{
  const scenes=await Promise.all(['01','02','03'].map(async n=>JSON.parse(await read(n+'.json'))))
  let seconds=0
  for(const scene of scenes){
    assert.deepEqual(scene.camera,scenes[0].camera)
    assert.deepEqual(scene.forest,scenes[0].forest)
    assert.deepEqual(scene.cast,scenes[0].cast)
    const shot=direct(scene),sim=await simulate(shot)
    planReview(shot,sim)
    seconds+=scene.duration
    for(const {hiker:{position:[x,y,z]}} of sim.frames){
      assert.ok(bank(x,z)>.75)
      assert.ok(Math.abs(y-.012)<.002,'root must stay at floor level')
    }
    const end=sim.frames.at(-1).hiker.position
    const target=scene.marks[scene.beats.find(b=>b.action==='walk')?.target??'fork']
    assert.ok(Math.hypot(end[0]-target[0],end[2]-target[2])<.03)
  }
  const cues=[...(await read('narration.srt')).matchAll(/00:00:(\d\d),(\d{3}) --> 00:00:(\d\d),(\d{3})/g)]
  let previous=0
  for(const [,a,b,c,d] of cues){
    assert.equal(+a+b/1000,previous)
    previous=+c+d/1000
    assert.ok(previous>+a+b/1000)
  }
  assert.equal(previous,seconds)
  assert.ok(seconds<=60)
})
