import * as T from 'three'
import {Snowpack} from './snowpack.mjs'
import {snowMesh} from './snow-mesh.mjs'

// CPU timings, with the shot's recorded contacts. Excludes rasterization and GPU uploads.
export function measureSnow(snow){
  const duration=(fn)=>{const t=performance.now();fn();return performance.now()-t}
  const run=()=>{
    const field=new Snowpack(snow.depth)
    const deformationMs=duration(()=>{for(const event of snow.stamps)field.press(event)})
    const scene=new T.Scene(),cam=new T.PerspectiveCamera()
    const seek=snowMesh(scene,snow)
    const frames=Math.ceil(snow.arrival*30)+2
    const samples=[]
    for(let i=0;i<frames;i++)samples.push(duration(()=>seek(cam,null,i/30)))
    const buffers=new Set()
    for(const m of scene.children){
      for(const a of Object.values(m.geometry.attributes))buffers.add(a.array.buffer)
      if(m.geometry.userData.base)buffers.add(m.geometry.userData.base.buffer)
      if(m.geometry.index)buffers.add(m.geometry.index.array.buffer)
    }
    return {deformationMs,samples,bufferBytes:[...buffers].reduce((s,b)=>s+b.byteLength,0)}
  }
  run()
  const trials=Array.from({length:5},run)
  const samples=trials.flatMap(v=>v.samples).sort((a,b)=>a-b)
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
  return {arrival:snow.arrival,stamps:snow.stamps.length,fieldKiB:snow.bytes/1024,meshKiB:trials[0].bufferBytes/1024,
    meanPressMsPerShot:mean(trials.map(r=>r.deformationMs)),meanMeshMsPerWalkingFrame:mean(samples),p95MeshMs:samples[Math.floor(.95*samples.length)]}
}
