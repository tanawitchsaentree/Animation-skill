import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Snowpack,travel,depthAt,CELL} from './snowpack.mjs'
import {snowMesh} from './snow-mesh.mjs'
import * as T from 'three'

test('snow resists travel and compresses across tile boundaries',()=>{
  const pack=new Snowpack(.19)
  const fresh=travel(pack,0,-.19,0)
  const deep=travel(new Snowpack(.32),0,-.19,0)
  assert.ok(deep.speed<fresh.speed&&deep.lift>fresh.lift&&deep.stride<fresh.stride)
  const foot={x:0,z:0,yaw:0,pressure:1}
  assert.equal(pack.tiles.size,0)
  const moved=pack.press(foot)
  assert.ok(moved>0)
  assert.equal(pack.tiles.size,4)
  assert.equal(pack.press(foot),0)
  assert.ok(pack.delta(-1,0)<0 && pack.delta(1,0)<0 && pack.delta(6,0)>0)
  assert.ok(travel(pack,0,-.19,0).speed>fresh.speed)
  let deposited=0
  for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++){
    const d=pack.delta(i,j)
    assert.ok(depthAt(i*CELL,j*CELL,.19)+d>=0)
    deposited+=Math.max(0,d)*CELL*CELL
  }
  assert.ok(deposited>0&&deposited<=moved*.30)
})

test('seeking restores fresh snow, same marks and no extra mesh uploads at rest',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const seek=snowMesh(scene,{depth:.19,stamps:[{tick:20,x:.7,z:.65,yaw:0,pressure:1,volume:.001}]})
  seek(camera,null,0)
  assert.equal(scene.children.filter(x=>x.isMesh).length,0)
  seek(camera,null,1)
  const mesh=scene.children.find(x=>x.isMesh)
  const a=mesh.geometry.attributes.change
  const copy=a.array.slice(),v=a.version
  assert.ok(copy.some(x=>x<0))
  seek(camera,null,3)
  assert.equal(a.version,v)
  seek(camera,null,0)
  assert.ok(!mesh.visible)
  seek(camera,null,1)
  assert.deepEqual(a.array,copy)
})
