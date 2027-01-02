import {encounter} from './encounter-motion.mjs'
import {managed,camperPlan} from './camper-motion.mjs'
import {requireMotion} from './motion-audit.mjs'
import {habitat} from './habitat.mjs'
import {packMotion} from './wind.mjs'
import {wildlifePath} from './wildlife-path.mjs'
import {clipPose,footwork,sit} from './footwork.mjs'
import {performer} from './performance.mjs'
import {setupForest} from './forest.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {resolveClip} from './animation.mjs'
import {addRapids} from './rapids.mjs'
import {createRapidsLook} from './rapids-look.mjs'

export async function start({shot,library,sim},mount=document.body,manual=false){
  const renderer=new T.WebGLRenderer({alpha:!!shot.forest,antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(shot.camera.width,shot.camera.height,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=shot.rapids?T.PCFShadowMap:T.VSMShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  mount.replaceChildren(renderer.domElement)
  const scene=new T.Scene(),bounds=new T.Box3()
  scene.background=new T.Color(shot.lighting?.sky??0xcfdae3)
  scene.fog=new T.FogExp2(scene.background,shot.lighting?.fog??.025)
  const lighting=shot.lighting??{}
  scene.add(new T.HemisphereLight(lighting.fillSky??0xe6efff,lighting.fillGround??0xc3a27b,lighting.fillIntensity??1.75))
  const sun=new T.DirectionalLight(lighting.keyColor??0xffe7c7,lighting.keyIntensity??2.15)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  sun.shadow.radius=4;sun.shadow.blurSamples=8;sun.shadow.normalBias=.018
  scene.add(sun,sun.target)
  const camera=new T.PerspectiveCamera(shot.camera.fov??36,shot.camera.width/shot.camera.height,.05,500)
  camera.position.fromArray(shot.camera.position);camera.lookAt(...shot.camera.target)
  for(const box of shot.stage){
    const mesh=new T.Mesh(new T.BoxGeometry(...box.size),new T.MeshStandardMaterial({color:box.color??0x92927b,roughness:.93}))
    mesh.position.fromArray(box.center);mesh.castShadow=mesh.receiveShadow=true
    mesh.updateMatrixWorld(true)
    bounds.expandByObject(mesh)
    if(box.visible!==false)scene.add(mesh)
  }
  const center=bounds.getCenter(new T.Vector3()), reach=Math.max(4,bounds.getSize(new T.Vector3()).length()*.55)
  if(shot.rapids){
    center.fromArray(shot.camera.target)
    sun.shadow.mapSize.set(2048,2048)
    sun.shadow.normalBias=.010
  }
  const shadowReach=shot.rapids?14:reach
  sun.target.position.copy(center);sun.position.copy(center).add(new T.Vector3(...(shot.lighting?.direction??[-.7,1,.55])).normalize().multiplyScalar(reach*2))
  Object.assign(sun.shadow.camera,{left:-shadowReach,right:shadowReach,bottom:-shadowReach,top:shadowReach,near:.1,far:reach*4})
  sun.shadow.camera.updateProjectionMatrix()
  if(shot.directed&&!shot.forest&&!shot.rapids){
    scene.background=new T.Color(0x283632)
    const floor=new T.Mesh(new T.PlaneGeometry(100,100).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x66766f}))
    floor.position.y=-.008;floor.receiveShadow=true
    const grid=new T.GridHelper(70,70,0xd6caa1,0x879380)
    grid.material.transparent=true;grid.material.opacity=.36;grid.position.y=.003
    scene.add(floor,grid)
  }
  const models=new Map(),actors=new Map()
  const used=new Set([...shot.actors,...(shot.props??[])].map(o=>o.asset))
  for(const [key,item] of Object.entries(library)){
    if(shot.forest&&!used.has(key))continue
    const loader=new GLTFLoader()
    if(shot.actors.some(a=>a.asset===key&&a.asset==='forest-wolf'))loader.register(parser=>({
      name:'KHR_materials_pbrSpecularGlossiness',beforeRoot(){
        for(const m of parser.json.materials??[]){
          const spec=m.extensions?.KHR_materials_pbrSpecularGlossiness
          if(spec)m.pbrMetallicRoughness={baseColorTexture:spec.diffuseTexture,metallicFactor:0,roughnessFactor:.88}
        }
      }
    }))
    const model=await loader.parseAsync(item.buffer??Uint8Array.from(atob(item.bytes),c=>c.charCodeAt(0)).buffer,'')
    model.scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
    models.set(key,model)
  }
  const rapids=shot.rapids?addRapids(scene,shot.rapids,models,renderer,camera):null
  const drawRapidsLook=rapids?createRapidsLook(renderer,camera,shot.rapids.fill):null
  const items=new Map()
  let land
  for(const prop of shot.props??[]){
    if(shot.forest&&(!shot.directed||prop.id==='pine'))continue
    const obj=clone(models.get(prop.asset).scene)
    if(prop.owner){
      if(!items.has(prop.owner))items.set(prop.owner,new Map())
      items.get(prop.owner).set(prop.asset,obj)
    }
    obj.position.fromArray(prop.position);obj.rotation.y=prop.yaw??0;obj.scale.multiplyScalar(prop.scale??1)
    if(prop.grounded&&shot.responsive){
      land??=habitat(shot.forest)
      const {x,z}=obj.position,d=.65*(prop.scale??1),a=prop.yaw??0
      const h=s=>land.height(x+s*Math.cos(a),z-s*Math.sin(a))
      obj.position.y=(h(d)+h(-d))*.5+.005
      obj.rotation.set(0,a,Math.atan2(h(d)-h(-d),2*d),'YXZ')
    }
    scene.add(obj)
  }
  for(const actor of shot.actors){
    const model=models.get(actor.asset), obj=clone(model.scene), pivot=new T.Group()
    obj.scale.multiplyScalar(actor.scale??1);obj.rotation.y=actor.forwardOffset??0
    if(actor.groundOffset!=null)obj.position.y=actor.groundOffset
    if(actor.reach)obj.traverse(o=>{
      if(o.isSkinnedMesh)o.frustumCulled=false
      // Some viewers export baked unlit skin. Let opaque skin share
      // the forest sun and shade, retaining the original UVs and colour.
      const mat=o.material
      if(mat?.isMeshBasicMaterial&&!mat.transparent){
        o.material=new T.MeshStandardMaterial({map:mat.map,color:mat.color,side:mat.side,roughness:.87,metalness:0})
      }
    })
    if(actor.asset==='forest-wolf'){
      obj.position.y=actor.groundOffset
      obj.traverse(o=>{
        if(o.name.startsWith('Plane_'))o.visible=false
        if(!o.isMesh)return
        o.frustumCulled=false;o.material.side=T.DoubleSide
        if(o.name==='Object_7'){o.material.alphaTest=.43;o.material.transparent=false}
      })
    }
    pivot.add(obj);scene.add(pivot)
    const mixer=new T.AnimationMixer(obj), actions=new Map()
    for(const [name,spec] of Object.entries(library[actor.asset].clips)){
      actions.set(name,mixer.clipAction(resolveClip(model,spec,spec.external)))
    }
    if(managed(shot,actor)){
      const rig={pivot,mixer,actions}
      const plan=camperPlan({scene,rig,props:items.get(actor.id)??new Map(),actor,land:land??=habitat(shot.forest),shot,sim})
      requireMotion(actor.id,plan.audit)
      actors.set(actor.id,{...rig,bodyPlan:plan.draw})
      continue
    }
    const head=actor.gaze?obj.getObjectByName(actor.gaze.bone):null
    const perform=shot.directed&&actor.asset==='camper'?performer(pivot,actor,items.get(actor.id)??new Map()):null
    const plant=perform?footwork({pivot,mixer,actions},sim,actor):null
    if(actor.layers)throw Error('Wardrobe cues require shared terrain')
    actors.set(actor.id,{motion:perform&&shot.forest?.wind?packMotion(sim,actor,shot.forest.wind):null,seat:actor.seat,path:wildlifePath(actor),plant,perform,pivot,mixer,actions,look:actor.gaze,head,baseHead:head?.quaternion.clone()})
  }
  const drawForest=shot.forest?setupForest(scene,models,renderer,camera,shot,actors,sun,sim):null
  const reaction=shot.acting?.animal?encounter(shot,actors,items,sim,land):null
  const viewAxis=new T.Vector3(), aimRotation=new T.Quaternion(), parentRotation=new T.Quaternion()
  const count=sim.cut?.count??sim.frames.length
  function draw(frame){
    const i=(sim.cut?.start??0)+Math.min(count-1,Math.max(0,frame))
    const seconds=i/sim.fps
    reaction?.restore()
    rapids?.seek(seconds)
    for(const [id,rig] of actors){
      if(rig.bodyPlan){rig.bodyPlan(i);continue}
      const {perform,plant,look,head,baseHead}=rig
      const sample=sim.frames[i][id]
      const state=rig.path?rig.path(sample,seconds):sample
      if(head)head.quaternion.copy(baseHead)
      if(rig.path){
        rig.pivot.position.fromArray(state.position)
        rig.pivot.rotation.set(state.pitch??0,state.yaw,state.bank??0,'YXZ')
        const action=rig.actions.get(state.action)
        action.reset().play();action.time=state.phase%action.getClip().duration;rig.mixer.update(0)
      }else clipPose(rig,sim,id,i,sample.pitch!==undefined?6:shot.forest||shot.directed?15:6)
      plant?.(i)
      if(rig.seat)sit(rig.pivot,rig.seat,seconds)
      perform?.(state,seconds,rig.motion?.(i))
      if(head){
        // Work from the clip's pose and apply a small downward turn in actor space.
        baseHead.copy(head.quaternion)
        head.parent.getWorldQuaternion(parentRotation).invert()
        viewAxis.set(Math.cos(state.yaw),0,-Math.sin(state.yaw)).applyQuaternion(parentRotation)
        const pitch=look.pitch+(look.sweep??0)*Math.sin(seconds*.96+.35)
        head.quaternion.premultiply(aimRotation.setFromAxisAngle(viewAxis,pitch))
      }
    }
    reaction?.draw(i)
    if(drawForest)return drawForest(seconds)
    rapids?.capture()
    if(drawRapidsLook)drawRapidsLook(scene)
    else renderer.render(scene,camera)
  }
  if(manual)return {draw,dispose(){drawForest?.dispose();renderer.dispose();renderer.forceContextLoss()}}
  window.drawFilmFrame=draw;draw(0);window.filmReady=true
  if(!location.hash.includes('export')){
    const start=performance.now()
    function loop(now){draw(Math.floor((now-start)*sim.fps/1000)%count);requestAnimationFrame(loop)}
    requestAnimationFrame(loop)
  }
}
if(document.getElementById("film"))start(JSON.parse(document.getElementById("film").textContent)).catch(e=>{window.filmError=String(e);document.body.textContent=e.stack;console.error(e)})
