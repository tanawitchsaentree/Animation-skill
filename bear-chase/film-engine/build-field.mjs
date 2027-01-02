// Run explicitly with the directory of original FBX/GLB downloads.
// Originals stay outside both the runtime and the portable source tree.
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {fieldGlb,readGlb} from './field-glb.mjs'
import {bareModel,takeFromFbx,retarget} from './field-motion.mjs'
import * as T from 'three'
const home=path.dirname(fileURLToPath(import.meta.url)),source=process.argv[2]
if(!source)throw Error('node build-field.mjs DIRECTORY_OF_ORIGINALS')
const hash=b=>createHash('sha256').update(b).digest('hex')
const json=x=>JSON.stringify(x,null,2)+'\n'
const lib=JSON.parse(await readFile(path.join(home,'library.json')))
const files={},out=new Map(),db={}
const input=async file=>{
  const data=await readFile(path.join(source,file))
  files[file]={bytes:data.length,sha256:hash(data)}
  return data
}
function register(file,bytes){
  out.set(file,bytes)
  db[file]={bytes:bytes.length,sha256:hash(bytes)}
  return db[file].sha256
}
const model=await bareModel(await readFile(path.join(home,lib.camper.model)))
for(const [id,name,mode] of [['lookRun','Look Behind Run','glance'],['backRun','Running Backward','reverse'],['runTurn','Running To Turn','transition']]){
  const file=name+'.fbx',take=takeFromFbx(await input(file))
  files[file].motion=take.signature
  const converted=retarget(take,model,id,mode)
  const dst='assets/field/'+id+'.animation.json'
  const clipSha256=register(dst,Buffer.from(JSON.stringify(converted.data)))
  lib.camper.clips[id]={path:dst,clipSha256,mode,metres:converted.metres,origin:file}
  if(mode==='transition'){
    const other=name+' (1).fbx'
    const alt=takeFromFbx(await input(other))
    const compare=retarget(alt,model,id,mode)
    if(take.signature!==alt.signature||JSON.stringify(compare.data)!==JSON.stringify(converted.data))
      throw Error('Turn files no longer describe identical motion')
    files[other].motion=alt.signature;files[other].duplicateOf=file
  }
}
const models={
  trex:{file:'jurassic_park_the_game_-_tyrannosaurus_rex.glb',clips:{idle:'sk90_idle_tyrannosaurus',walk:'sk90_move_tyrannosauruswalk',run:'sk90_move_tyrannosaurusrun',roar:'sk90_tyrannosaurus_roar'},forward:1},
  moose:{file:'lose-the-moose.glb',clips:{idle:'Idle',walk:'WalkForward',run:'Gallop',trot:'Trot',graze:'Grazing'},forward:-1},
  pcx:{file:'honda_pcx.glb',clips:{},preserve:['Animation','banco.002Action'],ratio:.14}
}
function count(doc){
  const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0)
  return {triangles,clips:doc.animations?.length??0,joints:doc.skins?.[0].joints.length??0}
}
// Estimate the length of one cycle from the velocity of planted extremities.
// Use ground samples rather than bone names, which may be opaque identifiers.
function stride(scene,clip,forward){
  const mixer=new T.AnimationMixer(scene),action=mixer.clipAction(clip).play(),bones=[]
  scene.traverse(o=>{if(o.isBone)bones.push(o)})
  const n=120,frames=[]
  for(let i=0;i<n;i++){
    action.time=clip.duration*i/n;mixer.update(0)
    scene.updateMatrixWorld(true)
    frames.push(bones.map(b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld)))
  }
  mixer.stopAllAction()
  const strokes=[]
  for(let k=0;k<bones.length;k++){
    const y=frames.map(f=>f[k].y),floor=Math.min(...y)
    if(floor>.105||Math.max(...y)-floor<.09)continue
    for(let i=1;i<n;i++){
      const a=frames[i-1][k],b=frames[i][k]
      const step=(a.z-b.z)*n*forward
      if(Math.max(a.y,b.y)<floor+.055&&step>0)strokes.push(step)
    }
  }
  if(!strokes.length)throw Error('No support samples '+clip.name)
  return +strokes.sort((a,b)=>a-b)[strokes.length>>1].toFixed(5)
}
for(const [id,s] of Object.entries(models)){
  const bytes=await input(s.file)
  const slim=await fieldGlb(bytes,s.preserve??Object.values(s.clips),s.ratio)
  const {doc}=readGlb(slim),model=await bareModel(slim)
  const dst='assets/field/'+id+'.glb',clips={}
  for(const [key,embedded] of Object.entries(s.clips)){
    const clip=model.animations.find(c=>c.name===embedded)
    if(!clip?.validate())throw Error('Invalid motion '+embedded)
    clips[key]={embedded,duration:clip.duration}
    if(['walk','run','trot'].includes(key))clips[key].metres=stride(model.scene,clip,s.forward)
  }
  lib[id]={model:dst,kind:id==='pcx'?'prop':'actor',sha256:register(dst,slim),clips,optional:true,credit:doc.asset.extras}
  Object.assign(files[s.file],count(readGlb(bytes).doc))
  Object.assign(db[dst],count(doc))
  console.log(id,db[dst].triangles,db[dst].bytes,clips)
}
const sum=obj=>Object.values(obj).reduce((n,o)=>n+o.bytes,0)
const manifest={originalBytes:sum(files),cookedBytes:sum(db),files,outputs:db}
await mkdir(path.join(home,'assets/field'),{recursive:true})
for(const [name,b] of out)await writeFile(path.join(home,name),b)
await writeFile(path.join(home,'assets/field/manifest.json'),json(manifest))
await writeFile(path.join(home,'library.json'),json(lib))
console.log(manifest.originalBytes,'->',manifest.cookedBytes)

