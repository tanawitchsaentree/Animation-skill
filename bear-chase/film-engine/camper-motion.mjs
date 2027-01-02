import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {layers} from './layers.mjs'
import {anticipate,bodyRig,idleCycle,point,rotation,supportPlan} from './body-ik.mjs'
import {performer} from './performance.mjs'
import {clipPose,footwork,sit} from './footwork.mjs'
import {packMotion} from './wind.mjs'
import {resolveClip} from './animation.mjs'
import {motionAudit} from './motion-audit.mjs'

export const managed=(shot,actor)=>shot.directed&&actor.asset==='camper'&&shot.responsive
const joints=['Hips','Spine02','neck','Head',...['Left','Right'].flatMap(s=>['Arm','ForeArm','Hand','Leg','Foot','ToeBase'].map(n=>s+n))]
// Store final transforms rather than a history-dependent smoothing state.
// A random seek restores the exact same pose as sequential playback.
function cachePose(nodes,n){
  const fields=[]
  let width=0
  for(const node of nodes){
    const material=node.material
    const color=material?.color,opacity=material?.transparent
    const morph=node.morphTargetInfluences
    fields.push({node,color,opacity,morph,offset:width})
    width+=11+(color?3:0)+(opacity?1:0)+(morph?.length??0)
  }
  const data=new Float32Array(width*n)
  return function sample(frame,write=false){
    for(const {node,color,opacity,morph,offset} of fields){
      let k=frame*width+offset
      if(write){
        node.position.toArray(data,k);node.quaternion.toArray(data,k+3);node.scale.toArray(data,k+7)
        data[k+10]=Number(node.visible);k+=11
        if(color){color.toArray(data,k);k+=3}
        if(opacity)data[k++]=node.material.opacity
        if(morph)data.set(morph,k)
      }else{
        node.position.fromArray(data,k);node.quaternion.fromArray(data,k+3).normalize();node.scale.fromArray(data,k+7)
        node.visible=!!data[k+10];k+=11
        if(color){color.fromArray(data,k);k+=3}
        if(opacity)node.material.opacity=data[k++]
        if(morph)for(let j=0;j<morph.length;j++)morph[j]=data[k++]
      }
    }
  }
}
export function camperPlan({scene,rig,props,actor,land,shot,sim,playback=true}){
  const {pivot,actions,mixer}=rig,{id}=actor
  const body=bodyRig(pivot),bag=props.get('trail-pack')
  const cues=actor.intent?walkingCues(actor,sim):actor.layers
  if(cues&&!bag)throw Error('Bind a trail-pack to '+id+' before using wardrobe cues')
  if(actions.has('stand'))actions.set('stand',mixer.clipAction(idleCycle(actions.get('stand').getClip())))
  const perform=performer(pivot,actor,props)
  const motion=shot.forest?.wind?packMotion(sim,actor,shot.forest.wind):null
  const nodes=[pivot,...props.values()]
  pivot.traverse(o=>{if(o.isBone||o.morphTargetInfluences?.length)nodes.push(o)})
  const first=scene.children.length
  const dress=cues?layers(scene,pivot,bag,cues,sim,id,body,land,shot.forest.wind):null
  for(const o of scene.children.slice(first))o.traverse(m=>nodes.push(m))
  const cache=playback?cachePose(nodes,sim.frames.length):null
  // Keep a continuous base support solution even across the first and
  // last snow samples. The snow solver takes over progressively.
  const base={fps:sim.fps,frames:sim.frames.map(f=>({[id]:{...f[id],feet:null}}))}

  const record=joints.map(n=>[n,body.bone(n)])
  if(bag)record.push(['pack',bag])
  // A moving actor can glance back without replacing the measured
  // supporting leg. Sample only the torso and neck at the same gait phase.
  const glance=(actions.get('lookRun')?.getClip().tracks??[])
    .filter(tr=>/^(Spine(01|02)?|neck|Head)\.quaternion$/.test(tr.name))
    .map(tr=>({bone:body.bone(tr.name.split('.')[0]),sample:tr.createInterpolant()}))
  const samples=[]
  const rest=actor.layers?.rest
  const relaxed=['Spine','Spine01','Spine02','neck','Head'].map(name=>body.bone(name)).filter(Boolean)
  const neutral=relaxed.map(b=>b.quaternion.clone())
  const ground=footwork(rig,base,actor),support=supportPlan(body,sim,id,land)
  const prepared=sim.frames.map((frame,i)=>{
    clipPose(rig,sim,id,i,15)
    const baseFeet=ground(i)
    const {feet,weight}=support(i)
    const state=frame[id]
    const moving=state.action==='walk'||state.motor&&state.action!=='stand'
    const dryLock=state.motor&&!state.feet&&moving?baseFeet?.map(f=>!!f.locked):null
    return {feet,contact:moving?baseFeet?.map(f=>!!f.contact):undefined,y:point(body.hips).y,
      locked:weight===1||state.motor&&state.motor.gait!=='run'&&state.loaded?state.loaded:dryLock,dryLock,weight}
  })
  // A finished turn can leave a wide, staggered stance. Keep the boots
  // where the capture planted them as its upper body blends into idle.
  // Release ahead of the next step or disturbance, never at a camera cut.
  const states=sim.frames.map(f=>f[id])
  const planted=states.findIndex(f=>f.motor?.transition?.settled)
  if(planted>=0){
    const origin=states[planted],anchors=prepared[planted].feet
    const stable=f=>f.motor&&(f.motor.transition?.settled||f.action==='stand')&&
      Math.abs(f.yaw-origin.yaw)<.04&&f.speed<.12&&!f.motor.support.some(v=>v[1]>0)
    let end=planted
    while(end<states.length&&stable(states[end]))end++
    for(let i=planted;i<end;i++){
      const weight=end===states.length?1:T.MathUtils.smoothstep(end-i,0,sim.fps*.3)
      const frame=prepared[i]
      frame.feet.forEach(({p,q},k)=>{
        p.lerp(anchors[k].p,weight)
        q.slerp(anchors[k].q,weight)
      })
      if(weight===1)frame.locked=frame.dryLock=[true,true]
    }
  }
  const stance=anticipate(body,prepared,sim.fps)
  for(let i=0;i<sim.frames.length;i++){
    const f=sim.frames[i][id],t=i/sim.fps
    clipPose(rig,sim,id,i,15)
    if(actor.attention&&f.action==='stand'){
      // Gentle respiration and weight shifts under the captured idle.
      // Fade on approach to locomotion, including after a long hold.
      const look=Math.round(sim.fps*.4)
      let edge=look
      for(let j=1;j<look;j++)if([sim.frames[i+j],sim.frames[i-j]].some(v=>v&&v[id].action!=='stand')){edge=j;break}
      const idle=T.MathUtils.smoothstep(edge,0,look)
      const breath=Math.sin(1.52*t+.25*Math.sin(.55*t)+(actor.offset??0))
      relaxed.forEach((joint,k)=>joint.quaternion.slerp(neutral[k],.73*idle))
      body.bone('Spine02').rotateX(.017*breath*idle)
      body.bone('neck').rotateY(.035*idle*Math.sin(t*.79))
    }
    if(rest){
      const [a,b,d,e]=rest
      const seated=T.MathUtils.smoothstep(t,a,b)*(1-T.MathUtils.smoothstep(t,d,e))
      relaxed.forEach((joint,k)=>joint.quaternion.slerp(neutral[k],seated*.88))
    }
    const feet=stance(i)
    if(f.motor){
      const {shift:[x,z],lean:[pitch,roll],support,stability}=f.motor
      const brace=1-stability
      support.forEach(([dx,lift,dz],k)=>{
        if(!Math.hypot(dx,lift,dz))return
        const foot=feet[k].p
        const rise=land.height(foot.x+dx,foot.z+dz)-land.height(foot.x,foot.z)
        foot.addScaledVector(new T.Vector3(dx,lift+rise,dz),1-prepared[i].weight)
      })
      if(brace>0||support.some(v=>v.some(Boolean)))body.movePelvis(point(body.hips).add(new T.Vector3(x,-brace*body.legs[0].length*.11,z)),feet)
      // Rotate in the actor's ground frame, independent of the rig's bone axes.
      const bend=(joint,axis,angle)=>{
        const q=rotation(joint.parent)
        joint.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis.applyQuaternion(q.invert()),angle))
      }
      const shift=new T.Vector3(x,0,z)
      const counter=shift.multiplyScalar(-.7/body.legs[0].length)
      bend(body.bone('Spine01'),body.local(1,0,0),pitch+counter.dot(body.local(0,0,1)))
      bend(body.bone('Spine01'),body.local(0,0,1),-roll-counter.dot(body.local(1,0,0)))
      body.arms.forEach(({hip},k)=>bend(hip,body.local(0,0,1),(k?-1:1)*.75*brace))
    }
    body.bone("Spine01").rotateX(.24*prepared[i].weight*land.depth/.34)
    if(actor.seat)sit(pivot,actor.seat,t)
    const offset=motion?.(i)
    if(f.motor?.gait==='run'&&!f.motor.transition&&glance.length){
      const weight=T.MathUtils.smoothstep(Math.abs(f.headYaw),.15,1.12)*f.motor.mix*.6
      if(weight>0)for(const {bone,sample} of glance){
        const time=(f.motor.cycle%1)*actions.get('lookRun').getClip().duration
        const q=new T.Quaternion().fromArray(sample.evaluate(time)).normalize()
        if(f.headYaw<0){q.y*=-1;q.z*=-1}
        bone.quaternion.slerp(q,weight)
      }
    }
    perform(f,t,offset)
    const contacts=dress?.(f,t,feet,offset)
    if(actor.gaze){
      const {bone,pitch,sweep}=actor.gaze
      const head=body.bone(bone),q=rotation(head.parent).invert()
      const axis=body.local(1,0,0).applyQuaternion(q)
      head.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,pitch+(sweep??0)*Math.sin(t*.96+.35)))
    }
    cache?.(i,true)
    samples.push({speed:f.speed,...(Number.isFinite(f.speed)?{root:f.position}:{}),snow:!!f.feet,loaded:f.loaded??prepared[i].dryLock?.map((locked,k)=>locked&&!f.motor.support[k][1]),contact:prepared[i].contact,contacts,
      joints:Object.fromEntries(record.map(([name,node])=>[name,[...point(node).toArray(),...rotation(node).toArray()]]))})
  }
  cache?.(0)
  return {draw:cache,samples,audit:motionAudit(samples,sim.fps)}
}

// Same transforms for preflight on the texture-free GLTF graph and WebGL.
export function inspectCamper(shot,actor,sim,land,models,library){
  const scene=new T.Scene(),pivot=new T.Group(),model=models.get(actor.asset),obj=clone(model.scene)
  obj.scale.multiplyScalar(actor.scale??1);obj.rotation.y=actor.forwardOffset??0
  pivot.add(obj);scene.add(pivot)
  const props=new Map()
  for(const p of shot.props??[])if(p.owner===actor.id){
    const o=clone(models.get(p.asset).scene)
    o.position.fromArray(p.position);o.rotation.y=p.yaw??0;o.scale.multiplyScalar(p.scale??1)
    props.set(p.asset,o);scene.add(o)
  }
  const mixer=new T.AnimationMixer(obj),actions=new Map()
  for(const [name,spec] of Object.entries(library[actor.asset].clips))
    actions.set(name,mixer.clipAction(resolveClip(model,spec,spec.external)))
  return camperPlan({scene,rig:{pivot,mixer,actions},props,actor,land,shot,sim,playback:false})
}

// Direction follows travelled distance and measured pace on this take.
export function walkingCues(actor,sim){
  const {exertion=0,wipe}=actor.intent
  if(!Number.isFinite(exertion)||exertion<0||exertion>1)throw Error('Exertion is a fraction from 0 to 1')
  const cues=structuredClone(actor.layers??{})
  const samples=sim.frames.map(f=>f[actor.id])
  const first=samples.findIndex(s=>s.speed>.3),last=samples.findLastIndex(s=>s.speed>.3)
  if(first<0)throw Error('Walking direction needs a moving actor')
  let total=0,breath=0
  const distance=samples.map(({speed},i)=>{
    total+=speed/sim.fps
    if(exertion>0&&speed>.3){
      breath+=(.25+.32*exertion)*speed/(1.4*sim.fps)
      if(breath>=1){(cues.breath??=[]).push(i/sim.fps);breath--}
    }
    return total
  })
  if(wipe){
    const mid=distance.findIndex(d=>d>=total/2),span=Math.min(mid-first,last-mid,Math.round(sim.fps*(.86+.16*exertion)))
    if(span<sim.fps*.65)throw Error('Extend the route for a mid-stride wipe')
    ;(cues.wipe??=[]).push([(mid-span)/sim.fps,(mid+span)/sim.fps])
  }
  cues.lean??=exertion*.23
  return cues
}
