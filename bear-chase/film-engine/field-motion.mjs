import * as T from 'three'
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createHash} from 'node:crypto'
import {readGlb} from './field-glb.mjs'

// Mixamo can attach a second, zero-length bone of the same name for the other skin.
const child=o=>o.children.find(c=>c.isBone&&c.position.lengthSq()>1e-10)
const point=o=>o.getWorldPosition(new T.Vector3())
const rot=o=>o.getWorldQuaternion(new T.Quaternion())
const round=x=>+x.toFixed(6)
const joints={Hips:'Hips',Spine02:'Spine',Spine01:'Spine1',Spine:'Spine2',neck:'Neck',Head:'Head'}
for(const s of ['Left','Right'])for(const name of ['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'])joints[s+name]=s+name

export async function bareModel(bytes){
  const {doc,bin}=readGlb(bytes)
  globalThis.ProgressEvent??=class{}
  delete doc.images;delete doc.textures;delete doc.materials
  for(const m of doc.meshes)for(const p of m.primitives)delete p.material
  doc.buffers[0].uri='data:application/octet-stream;base64,'+bin.toString('base64')
  return new GLTFLoader().parseAsync(JSON.stringify(doc),'')
}

export function takeFromFbx(bytes){
  // FBXLoader reads embedded preview textures, which have no role in
  // retargeting. Never resolve a texture URL or include the source mesh.
  const orig=T.TextureLoader.prototype.load
  const prev=globalThis.window
  let scene
  try{
    globalThis.window??=globalThis
    T.TextureLoader.prototype.load=()=>new T.Texture()
    scene=new FBXLoader().parse(Uint8Array.from(bytes).buffer,'')
  }finally{
    T.TextureLoader.prototype.load=orig
    if(prev===undefined)delete globalThis.window
    else globalThis.window=prev
  }
  const clips=scene.animations.filter(c=>c.duration>0&&c.tracks.length)
  if(clips.length!==1||!clips[0].validate())throw Error('Expected a single baked FBX action')
  const clip=clips[0],digest=createHash('sha256')
  for(const t of clip.tracks)digest.update(t.name).update(t.times).update(t.values)
  return {scene,clip,signature:digest.digest('hex')}
}

export function retarget(take,model,name,mode){
  const {scene,clip}=take
  const target=model.scene
  const nodes=Object.entries(joints).map(([id,source])=>{
    const a=scene.getObjectByName('mixamorig'+source),b=target.getObjectByName(id)
    if(!a?.isBone||!b?.isBone)throw Error('Joint not bound '+id)
    // Align the axes of the long bones before transferring global rotations.
    // The source rests in a T pose, the miniature in an A pose.
    const basis=rot(b)
    if(/(Arm|UpLeg|Leg|Foot)$/.test(id)){
      const axis=o=>point(child(o)).sub(point(o)).normalize()
      basis.premultiply(new T.Quaternion().setFromUnitVectors(axis(b),axis(a)))
    }
    return {a,b,id,toLocal:rot(a).invert().multiply(basis),values:[]}
  })
  const sourceRoot=point(nodes[0].a),root=nodes[0].b
  const rest=root.position.clone(),rotation=rot(root.parent).invert()
  const length=key=>nodes.filter(n=>/(UpLeg|Leg)$/.test(n.id)).reduce((total,n)=>{
    const o=n[key]
    return total+point(o).distanceTo(point(child(o)))
  },0)
  const scale=length('b')/length('a'),units=scale/root.parent.getWorldScale(new T.Vector3()).x
  const times=[],positions=[],trajectory=[],mixer=new T.AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1).play()
  action.clampWhenFinished=true
  const frames=Math.round(clip.duration*60)
  let start
  for(let i=0;i<=frames;i++){
    const time=i/frames*clip.duration
    action.time=time;mixer.update(0)
    const p=point(nodes[0].a)
    start??=p.clone()
    const dx=p.x-start.x,dz=p.z-start.z
    times.push(round(time))
    positions.push(rest.x,rest.y+units*(p.y-sourceRoot.y),rest.z)
    trajectory.push([dx*scale,dz*scale])
    for(const n of nodes){
      const q=rot(n.a).multiply(n.toLocal)
      n.world=q
      const parent=nodes.find(o=>o.b===n.b.parent)
      const local=(parent?parent.world.clone().invert():rotation.clone()).multiply(q).normalize()
      if(n.last&&n.last.dot(local)<0)local.fromArray(local.toArray().map(x=>-x))
      n.last=local
      n.values.push(...local.toArray())
    }
  }
  const [x,z]=trajectory.at(-1),distance=Math.hypot(x,z)
  const cycle=mode!=='transition'
  for(let i=0;i<=frames;i++){
    if(cycle){
      // Only the cyclic residual belongs on the hip. Travel comes from
      // the collision solver, so the FBX root can never move it twice.
      positions[3*i]+=(trajectory[i][0]-x*i/frames)*units/scale
      positions[3*i+2]+=(trajectory[i][1]-z*i/frames)*units/scale
    }else{
      // Factor out the net heading change. The pose keeps all measured
      // counter-rotation and the controller inherits the actual exit yaw.
      const yawAt=j=>new T.Euler().setFromQuaternion(new T.Quaternion().fromArray(nodes[0].values,j*4),'YXZ').y
      const unwrapped=yawAt(i)
      const previous=i?trajectory[i-1][2]:0
      trajectory[i].push(previous+Math.atan2(Math.sin(unwrapped-previous),Math.cos(unwrapped-previous)))
    }
  }
  if(!cycle){
    const axis=new T.Vector3(0,1,0)
    const mean=(i,r)=>{
      const a=trajectory.slice(Math.max(i-r,0),i+r+1)
      return a.reduce((total,p)=>total+p[2],0)/a.length
    }
    const span=Math.round(frames/clip.duration*.19)
    const from=mean(0,span),to=mean(frames,span)
    const headings=trajectory.map((_,i)=>T.MathUtils.smoothstep((mean(i,span)-from)/(to-from),0,1)*to)
    let yaw=0
    for(let i=0;i<=frames;i++){
      yaw+=T.MathUtils.clamp(headings[i]-yaw,-5.5*clip.duration/frames,5.5*clip.duration/frames)
      trajectory[i][2]=yaw
      const q=new T.Quaternion().fromArray(nodes[0].values,i*4)
      q.premultiply(new T.Quaternion().setFromAxisAngle(axis,-yaw)).normalize().toArray(nodes[0].values,i*4)
    }
  }
  const tracks=[{name:'Hips.position',type:'vector',times,values:positions.map(round)},
    ...nodes.map(n=>({name:n.id+'.quaternion',type:'quaternion',times,values:n.values.map(round)}))]
  const result={name,duration:times.at(-1),tracks}
  if(!cycle)result.trajectory=trajectory.map(v=>v.map(round))
  const converted=T.AnimationClip.parse(result)
  if(!converted.validate()||!(distance>0))throw Error('Invalid motion '+name)
  return {data:result,metres:round(distance),seconds:result.duration}
}

