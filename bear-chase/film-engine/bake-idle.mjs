// ACCAD Open Motion Project, The Ohio State University, CC BY 3.0.
// Standing / looking takes from the project's kit/film/assets.
import * as T from 'three'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js'
globalThis.ProgressEvent??=class{}
const model=fs.readFileSync('assets/camper.glb'),size=model.readUInt32LE(12)
const g=JSON.parse(model.subarray(20,20+size))
delete g.images;delete g.textures;delete g.materials
for(const mesh of g.meshes)for(const p of mesh.primitives)delete p.material
g.buffers[0].uri='data:application/octet-stream;base64,'+model.subarray(28+size).toString('base64')
const {scene}=await new GLTFLoader().parseAsync(JSON.stringify(g),'')
const names={Spine02:'ToSpine',Spine01:'Spine',Spine:'Spine1',neck:'Neck'}
const bones=[]
scene.traverse(b=>{if(b.isBone)bones.push(b)})
const at=b=>b.getWorldPosition(new T.Vector3())
const q=b=>b.getWorldQuaternion(new T.Quaternion())
const home=new Map(bones.map(b=>[b,q(b)]))
const hips=scene.getObjectByName('Hips'),origin=hips.position.clone()
const lib=JSON.parse(fs.readFileSync('library.json'))
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const ref=new Map()
for(const [key,name,start,end] of [['stand','Male1_A1_Stand',.28,5.75],['scan','Male1_A4_LookAround',1.4,11.4]]){
 const source='assets/'+name+'.bvh',path='assets/'+key+'.animation.json'
 const {skeleton,clip}=new BVHLoader().parse(fs.readFileSync(source,'utf8'))
 const root=skeleton.bones[0],m=new T.AnimationMixer(root)
 m.clipAction(clip).play();m.setTime(start)
 const src=b=>skeleton.getBoneByName(names[b.name]??b.name)
 const forward=at(skeleton.getBoneByName('LeftUpLeg')).sub(at(skeleton.getBoneByName('RightUpLeg'))).cross(new T.Vector3(0,1,0))
 const align=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(forward.x,forward.z))
 const world=b=>align.clone().multiply(q(src(b)))
 const mapped=bones.filter(src),base=at(root)
 if(key==='stand')for(const b of mapped)ref.set(b,world(b).invert().multiply(home.get(b)))
 const times=[],values=new Map(mapped.map(b=>[b,[]])),translations=[]
 for(let i=0;i<=(end-start)*30;i++){
  times.push(i/30);m.setTime(start+i/30)
  const delta=at(root).sub(base).applyQuaternion(align).multiplyScalar(.86)
  hips.position.copy(origin).add(delta)
  for(const b of mapped){
   b.quaternion.copy(q(b.parent).invert().multiply(world(b)).multiply(ref.get(b)))
   const child=b.children.find(c=>c.isBone&&src(c))
   if(child&&b!==hips&&!b.name.endsWith('Shoulder')){
    const dir=at(src(child)).sub(at(src(b))).applyQuaternion(align).normalize()
    const rotation=new T.Quaternion().setFromUnitVectors(at(child).sub(at(b)).normalize(),dir)
    b.quaternion.copy(q(b.parent).invert().multiply(rotation).multiply(q(b)))
   }
   values.get(b).push(...b.quaternion.toArray())
  }
  const sole=Math.min(...['LeftToeBase','RightToeBase'].map(n=>at(scene.getObjectByName(n)).y))
  hips.position.y+=(.046-sole)*100
  translations.push(...hips.position.toArray())
 }
 const tracks=mapped.map(b=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,values.get(b)))
 tracks.push(new T.VectorKeyframeTrack('Hips.position',times,translations))
 const out=new T.AnimationClip(key,-1,tracks)
 fs.writeFileSync(path,JSON.stringify(out.toJSON()))
 console.log(key,out.duration,tracks.length,Math.min(...translations),Math.max(...translations))
 lib.camper.clips[key]={path,source,sourceSha256:sha(source),clipSha256:sha(path)}
}
fs.writeFileSync('library.json',JSON.stringify(lib,null,2)+'\n')
