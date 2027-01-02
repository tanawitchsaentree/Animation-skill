import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
globalThis.FileReader=class{async readAsArrayBuffer(b){this.result=await b.arrayBuffer();this.onloadend()}}
const bag=new T.Group()
function box(x,y,z,w,h,d,c){
 const a=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,.04),new T.MeshStandardMaterial({color:c}))
 a.position.set(x,y,z);bag.add(a)
}
box(0,0,0,.35,.47,.2,0x183138)
box(0,-.07,-.11,.29,.21,.065,0x3c5550)
box(0,.159,-.035,.361,.122,.214,0x41544b)
for(const k of [-1,1]){
 box(k*.108,.069,-.147,.03,.198,.016,0x201c15)
 box(k*.108,.03,-.16,.045,.053,.018,0xe99038)
 box(k*.126,.213,.124,.05,.041,.217,0x293834)
}
const data=Buffer.from(await new GLTFExporter().parseAsync(bag,{binary:true}))
const model='assets/trail-pack.glb'
fs.writeFileSync(model,data)
const reg=JSON.parse(fs.readFileSync('library.json'))
reg['trail-pack']={model,kind:'prop',sha256:createHash('sha256').update(data).digest('hex')}
fs.writeFileSync('library.json',JSON.stringify(reg,null,2)+'\n')
