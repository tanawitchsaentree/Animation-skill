import * as T from 'three'
import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
globalThis.ProgressEvent??=class{}
for(const key of ['rabbit','eurasian-robin','camper']){
const bytes=fs.readFileSync(JSON.parse(fs.readFileSync('library.json'))[key].model)
const len=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+len))
delete j.images;delete j.textures;delete j.materials
for(const mesh of j.meshes)for(const p of mesh.primitives)delete p.material
j.buffers[0].uri='data:application/octet-stream;base64,'+bytes.subarray(28+len).toString('base64')
const {scene,animations}=await new GLTFLoader().parseAsync(JSON.stringify(j),'')
let mix=new T.AnimationMixer(scene),a=animations.find(a=>a.name.endsWith('air_fly_A0'))||animations[0]
console.log(key,a?.name,a?.duration, j.nodes.map(n=>n.name).filter(t=>/head|ear|beak|nose|tail|hips/i.test(t)).slice(0,18))
if(a)mix.clipAction(a).play()
for(const t of [0,.15,.38,.65,.94]){
 if(a)mix.setTime(a.duration*t)
 scene.updateMatrixWorld(true)
 const b=new T.Box3().setFromObject(scene,true)
 const f=v=>v.toArray().map(x=>+x.toFixed(4))
 console.log(t,f(b.getSize(new T.Vector3())),f(b.min),f(b.max))
 if(!t)scene.traverse(n=>{if(/^(Head_M|Nose_M|Head_0|Tail_0|Beak_0|Chest_0)/i.test(n.name))console.log(n.name,f(n.getWorldPosition(new T.Vector3())))})
}
}
