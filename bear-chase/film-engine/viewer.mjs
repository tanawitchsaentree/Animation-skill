import {setupForest} from './forest.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {resolveClip} from './animation.mjs'
import {addRapids} from './rapids.mjs'
import {createRapidsLook} from './rapids-look.mjs'

async function start(){
  const {shot,library,sim}=JSON.parse(document.getElementById('film').textContent)
  const renderer=new T.WebGLRenderer({alpha:!!shot.forest,antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(shot.camera.width,shot.camera.height,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=shot.rapids?T.PCFShadowMap:T.VSMShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  document.body.append(renderer.domElement)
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
  const models=new Map(),actors=new Map()
  for(const [key,item] of Object.entries(library)){
    const model=await new GLTFLoader().parseAsync(Uint8Array.from(atob(item.bytes),c=>c.charCodeAt(0)).buffer,'')
    model.scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
    models.set(key,model)
  }
  const rapids=shot.rapids?addRapids(scene,shot.rapids,models,renderer,camera):null
  const drawRapidsLook=rapids?createRapidsLook(renderer,camera,shot.rapids.fill):null
  for(const prop of shot.props??[]){
    if(shot.forest)continue
    const obj=clone(models.get(prop.asset).scene)
    obj.position.fromArray(prop.position);obj.rotation.y=prop.yaw??0;obj.scale.multiplyScalar(prop.scale??1);scene.add(obj)
  }
  for(const actor of shot.actors){
    const model=models.get(actor.asset), obj=clone(model.scene), pivot=new T.Group()
    obj.scale.multiplyScalar(actor.scale??1);obj.rotation.y=actor.forwardOffset??0
    pivot.add(obj);scene.add(pivot)
    const mixer=new T.AnimationMixer(obj), actions=new Map()
    for(const [name,spec] of Object.entries(library[actor.asset].clips)){
      actions.set(name,mixer.clipAction(resolveClip(model,spec,spec.external)))
    }
    const head=actor.gaze?obj.getObjectByName(actor.gaze.bone):null
    actors.set(actor.id,{pivot,mixer,actions,look:actor.gaze,head,baseHead:head?.quaternion.clone()})
  }
  const drawForest=shot.forest?setupForest(scene,models,renderer,camera,shot,actors,sun,sim):null
  const viewAxis=new T.Vector3(), aimRotation=new T.Quaternion(), parentRotation=new T.Quaternion()
  function draw(frame){
    const i=Math.min(sim.frames.length-1,Math.max(0,frame))
    const seconds=i/sim.fps
    rapids?.seek(seconds)
    for(const [id,{pivot,mixer,actions,look,head,baseHead}] of actors){
      const state=sim.frames[i][id]
      pivot.position.fromArray(state.position);pivot.rotation.y=state.yaw
      if(head)head.quaternion.copy(baseHead)
      mixer.stopAllAction()
      let first=i
      const blendFrames=shot.forest?15:6
      while(first>0&&i-first<blendFrames-1&&sim.frames[first-1][id].action===state.action)first--
      const weight=first>0?T.MathUtils.smoothstep(i-first+1,0,blendFrames):1
      function pose(key,phase,w){
        const a=actions.get(key);a.reset().play();a.time=phase%a.getClip().duration;a.setEffectiveWeight(w)
      }
      if(weight<1){const old=sim.frames[first-1][id];pose(old.action,old.phase+(i-first+1)/sim.fps,1-weight)}
      pose(state.action,state.phase,Math.min(1,weight));mixer.update(0)
      if(head){
        // Work from the clip's pose and apply a small downward turn in actor space.
        baseHead.copy(head.quaternion)
        head.parent.getWorldQuaternion(parentRotation).invert()
        viewAxis.set(Math.cos(state.yaw),0,-Math.sin(state.yaw)).applyQuaternion(parentRotation)
        const pitch=look.pitch+(look.sweep??0)*Math.sin(seconds*.96+.35)
        head.quaternion.premultiply(aimRotation.setFromAxisAngle(viewAxis,pitch))
      }
    }
    if(drawForest)return drawForest(seconds)
    rapids?.capture()
    if(drawRapidsLook)drawRapidsLook(scene)
    else renderer.render(scene,camera)
  }
  window.drawFilmFrame=draw;draw(0);window.filmReady=true
  if(!location.hash.includes('export')){
    const start=performance.now()
    function loop(now){draw(Math.floor((now-start)*sim.fps/1000)%sim.frames.length);requestAnimationFrame(loop)}
    requestAnimationFrame(loop)
  }
}
start().catch(e=>{window.filmError=String(e);document.body.textContent=e.stack;console.error(e)})
