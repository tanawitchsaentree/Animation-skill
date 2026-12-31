import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {simulate} from './simulator.mjs'
import {PerspectiveCamera,Vector3} from 'three'

test('lost hiker reaches the fork and stays there for the whole 40-second edit',async()=>{
  const shot=JSON.parse(await readFile(new URL('lost.json',import.meta.url)))
  const {frames,fps}=await simulate(shot)
  assert.equal(frames.length,40*fps)
  const rest=frames[4*fps].hiker
  assert.ok(Math.abs(rest.position[2])<.4)
  let end=0
  for(const [a,b,line] of shot.lines){
    assert.equal(a,end)
    assert.ok(b>a && line.trim())
    end=b
  }
  assert.equal(end,40)
  const camera=new PerspectiveCamera(shot.camera.fov,9/16,.05,500)
  for(const [i,{hiker}] of frames.entries()){
    const {position,target}=shot.camera
    camera.position.fromArray(position)
    camera.lookAt(...target)
    camera.updateMatrixWorld()
    for(const dy of [0,1.8]){
      const pt=new Vector3().fromArray(hiker.position)
      pt.y+=dy
      pt.project(camera)
      assert.ok(Math.abs(pt.x)<.8 && pt.y>-.28 && pt.y<.9,'subject outside caption-safe area at '+i)
    }
    if(i>=4*fps){
      assert.ok(Math.abs(hiker.yaw-rest.yaw)<.01,'rotation at rest at '+i)
      assert.ok(new Vector3().fromArray(hiker.position).distanceTo(new Vector3().fromArray(rest.position))<.01)
    }
  }
})

test('standing projection rejects both the old tight camera and excessive distance',async()=>{
  const {planReview}=await import('./review.mjs')
  const shot=JSON.parse(await readFile(new URL('lost.json',import.meta.url)))
  const sim={frames:Array(1200).fill({hiker:{position:[0,0,0]}}),fps:30,events:[]}
  planReview(shot,sim)
  for(const position of [[0,8.2,13.8],[0,60,90]]){
    shot.camera.position=position
    assert.throws(()=>planReview(shot,sim),/standing height/)
  }
})
