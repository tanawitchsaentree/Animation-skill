import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const lib=JSON.parse(fs.readFileSync('library.json'))
for(const key of ['trail-phone','trail-whistle']){
 const group=new T.Group()
 function block(w,h,d,x,y,z,color){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
   m.position.set(x,y,z);group.add(m)
 }
 if(key==='trail-phone'){
 block(.093,.176,.019,0,0,0,0x182422);block(.082,.152,.002,0,0,-.01,0xb6ffef)
 block(.024,.03,.004,-.026,.066,.011,0x3e4543)
 }else{block(.035,.028,.093,0,0,0,0xff6104);block(.032,.006,.016,0,.013,0,0x4e260c)}
 const b=Buffer.from(await new GLTFExporter().parseAsync(group,{binary:true}))
 const model='assets/'+key+'.glb'
 fs.writeFileSync(model,b);lib[key]={kind:'prop',model,sha256:createHash('sha256').update(b).digest('hex')}
}
fs.writeFileSync('library.json',JSON.stringify(lib,null,2)+'\n')
