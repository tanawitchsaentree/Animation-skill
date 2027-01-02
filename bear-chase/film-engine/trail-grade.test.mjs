import test from 'node:test'
import assert from 'node:assert/strict'
import {habitat} from './habitat.mjs'

test('grade follows the trail bearing and is included in physical ground samples',()=>{
  const f={seed:22,season:'winter',landscape:'track',bearing:Math.PI/2}
  const flat=habitat(f),incline=habitat({...f,grade:.15})
  for(const [x,z] of [[2,0],[-3,0],[0,1],[2,2]]){
    assert.ok(Math.abs(incline.height(x,z)-flat.height(x,z)-.15*x)<.0001)
  }
  assert.throws(()=>habitat({...f,grade:Infinity}),/grade/)
  assert.throws(()=>habitat({...f,bearing:NaN}),/bearing/)
  assert.throws(()=>habitat({...f,landscape:'junction'}),/bearing/)
})
