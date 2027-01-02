import * as T from 'three'
import {stoneGeometry} from './rapids.mjs'
import {reach} from './footwork.mjs'
export const point=o=>o.getWorldPosition(new T.Vector3())
export const rotation=o=>o.getWorldQuaternion(new T.Quaternion())
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
const {smoothstep:s,clamp}=T.MathUtils
const sides=['Left','Right']

// Close a non-cyclic capture without modifying the registered source. Ease
// both ends to zero velocity. Restrict idle excursion under a seated pose.
export function idleCycle(clip){
  const out=clip.clone()
  for(const track of out.tracks){
    const n=track.getValueSize(),a=track.values,first=a.slice(0,n)
    for(let i=0;i<track.times.length;i++){
      const u=track.times[i]/clip.duration
      const w=s(u,0,.085)*(1-s(u,.66,1))
      if(n===4)Q().fromArray(first).slerp(Q().fromArray(a,i*n),w).normalize().toArray(a,i*n)
      else for(let j=0;j<n;j++)a[i*n+j]=T.MathUtils.lerp(first[j],a[i*n+j],w)
    }
  }
  return out
}

// Use the same surface and transforms as the instanced forest.
export function rockTransform(o){
  return [o.x,o.y-o.r*.18,o.z,o.r,o.h,.89*o.r,o.yaw,.16,.08]
}
export function seatAt(land,origin,yaw,height){
  const front=V(Math.sin(yaw),0,Math.cos(yaw))
  const rocks=land.solids.filter(o=>o.kind==='rock'&&o.h>height*.13)
    .map(o=>({o,delta:V(o.x-origin.x,0,o.z-origin.z)}))
    .filter(({o,delta})=>delta.dot(front)<0&&delta.length()<o.r+height*.45)
    .sort((a,b)=>a.delta.length()-a.o.r-b.delta.length()+b.o.r)
  for(const {o,delta} of rocks){
    const [x,y,z,w,h,d,a,b,c]=rockTransform(o)
    const mesh=new T.Mesh(stoneGeometry(land.bearing&&o.r>=.32?8:2))
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(b,a,c,'YXZ')
    mesh.updateMatrixWorld()
    const ray=new T.Raycaster(),down=V(0,-1,0)
    let best,cost=Infinity
    for(let back=.22*height;back<.39*height;back+=.01*height){
      const p=origin.clone().addScaledVector(front,-back)
      ray.set(p.clone().add(V(0,height,0)),down)
      const hit=ray.intersectObject(mesh)[0]
      if(!hit)continue
      const rise=hit.point.y-origin.y
      if(rise<.12*height||rise>.37*height)continue
      const score=Math.abs(back-.29*height)+Math.abs(rise-.245*height)
      if(score<cost){cost=score;best=hit.point}
    }
    mesh.geometry.dispose();mesh.material.dispose()
    if(best)return best
  }
  throw Error('No reachable rock seat behind actor. Check position, facing and rock height')
}

export function bodyRig(pivot){
  const bone=n=>pivot.getObjectByName(n),hips=bone('Hips')
  function limb(side,keys){
    const [hip,knee,ankle]=keys.map(k=>bone(side+k))
    const upper=point(hip).distanceTo(point(knee)),lower=point(knee).distanceTo(point(ankle))
    return {hip,knee,ankle,upper,lower,length:upper+lower,side}
  }
  const legs=sides.map(side=>limb(side,['UpLeg','Leg','Foot']))
  const arms=sides.map(side=>limb(side,['Arm','ForeArm','Hand']))
  const local=(...xyz)=>V(...xyz).applyQuaternion(pivot.quaternion)
  function movePelvis(target,feet){
    const delta=target.clone().sub(point(hips))
    let lower=0
    legs.forEach((leg,k)=>{
      const v=point(leg.hip).add(delta).sub(feet[k].p)
      lower=Math.max(lower,v.y-Math.sqrt(Math.max(0,(leg.length-.001)**2-v.x*v.x-v.z*v.z)))
    })
    target.y-=lower
    hips.position.copy(hips.parent.worldToLocal(target))
    legs.forEach((leg,k)=>reach(leg,feet[k].p,local(k?-.16:.16,0,1),feet[k].q))
  }
  return {bone,hips,pivot,legs,arms,local,movePelvis}
}

// Bend about the triangle normal. Align the lower bone in the straight
// configuration first, so a folded elbow never asks for a 180° aim.
export function solveArm(arm,goal,pole,weight,dt){
  const {hip,knee,ankle,upper:a,lower:b}=arm
  const src=[hip,knee,ankle].map(o=>o.quaternion.clone())
  if(weight>0){
    const base=point(hip),axis=goal.clone().sub(base)
    const span=angle=>Math.sqrt(a*a+b*b+2*a*b*Math.cos(angle))
    const d=clamp(axis.length(),span(2.62),span(.09))
    if(axis.lengthSq()<1e-10)axis.copy(point(ankle).sub(base))
    axis.normalize()
    const right=pole.clone().addScaledVector(axis,-pole.dot(axis))
    if(right.lengthSq()<1e-7)right.crossVectors(axis,Math.abs(axis.y)<.9?V(0,1,0):V(1,0,0))
    right.normalize()
    // Parallel transport the elbow plane. Cap swivel instead of silently
    // flipping to the other side when the pole crosses the reach axis.
    if(arm.swivel){
      const prev=arm.swivel.clone().applyQuaternion(Q().setFromUnitVectors(arm.axis,axis))
      const angle=Math.atan2(axis.dot(prev.clone().cross(right)),prev.dot(right))
      right.copy(prev.applyAxisAngle(axis,clamp(angle,-5*dt,5*dt))).normalize()
    }
    arm.axis=axis
    arm.swivel=right.clone()
    const cos=clamp((d*d+a*a-b*b)/(2*a*d),-1,1)
    const u=axis.clone().multiplyScalar(cos).addScaledVector(right,Math.sqrt(1-cos*cos))
    const v=axis.clone().multiplyScalar(d).addScaledVector(u,-a).normalize()
    const align=(joint,from,to)=>{
      const q=rotation(joint.parent)
      joint.quaternion.premultiply(q.clone().invert().multiply(Q().setFromUnitVectors(from,to)).multiply(q))
    }
    align(hip,point(knee).sub(base).normalize(),u)
    align(knee,point(ankle).sub(point(knee)).normalize(),u)
    align(knee,u,v)
    // Transport roll along the swinging bones, allowing only a bounded
    // correction towards the anatomical reference about each long axis.
    const wanted=[rotation(hip),rotation(knee)]
    if(arm.basis){
      for(const [j,o] of [hip,knee].entries()){
        const dir=[u,v][j],old=arm.basis[j]
        const transported=Q().setFromUnitVectors(old.dir,dir).multiply(old.q)
        wanted[j]=transported.rotateTowards(wanted[j],dt*4)
        o.quaternion.copy(rotation(o.parent).invert().multiply(wanted[j]))
      }
    }
    arm.basis=[{q:wanted[0],dir:u},{q:wanted[1],dir:v}]
    // The camper has a wrist as its terminal bone. Keep its grip aligned
    // with the forearm, rather than aiming a palm through the elbow.
    ankle.quaternion.identity()
    for(const [i,node] of [hip,knee,ankle].entries()){
      const q=node.quaternion.clone()
      node.quaternion.copy(src[i]).slerp(q,weight)
    }
  }
  if(!weight){arm.swivel=null;arm.basis=null}
  // Bound angular velocity on both acquisition and release. Evaluated in
  // increasing take order once, never from the last requested preview frame.
  for(const [i,node] of [hip,knee,ankle].entries()){
    const last=arm.previous?.[i]
    if(last)node.quaternion.copy(last.clone().rotateTowards(node.quaternion,[13,16,8][i]*dt))
  }
  arm.previous=[hip,knee,ankle].map(n=>n.quaternion.clone())
  return point(ankle).distanceTo(goal)
}

// Share one ankle target across the start, stance, swing and exit. Fade
// snow pressure at both ends of each contiguous walking interval.
export function supportPlan(rig,sim,id,land){
  const {legs,movePelvis,hips,bone}=rig
  const samples=sim.frames.map(f=>f[id]),window=Math.max(2,Math.round(sim.fps*.32))
  const blend=new Float32Array(samples.length)
  for(let i=0;i<samples.length;){
    if(!samples[i].feet){i++;continue}
    const start=i
    while(i<samples.length&&samples[i].feet)i++
    for(let j=start;j<i;j++){
      const onset=start===0&&samples[j].motor?1:s(j-start+1,0,window)
      const release=i===samples.length&&samples[j].motor?1:s(i-j,0,window)
      blend[j]=onset*release
    }
  }
  return i=>{
    const state=samples[i],w=blend[i]
    const feet=legs.map((l,k)=>{
      const p=point(l.ankle),q=rotation(l.ankle)
      if(w){
        const snow=V(...state.feet[k])
        snow.y-=Math.min(.045,land.depth*.45)
        p.lerp(snow,w)
        if(state.motor&&state.motor.gait!=='run'&&state.loaded?.[k]){
          p.x=snow.x;p.z=snow.z
        }
      }
      return {p,q}
    })
    if(w){
      const effort=w*land.depth/.34
      const center=point(hips);center.y-=.042*effort
      movePelvis(center,feet)
      bone('Spine01').rotateX(.24*effort)
    }
    return {feet,weight:w}
  }
}

// Project the hip path onto its reachable envelope. A low stance is
// anticipated on approach and released over several frames at toe-off.
export function anticipate(rig,frames,fps){
  // Cover the entire reachable height range for deep crouches. Truncating
  // the parabola at a fixed time introduces a pop as a low support exits.
  const span=Math.max(2,Math.ceil(fps*Math.sqrt(rig.legs[0].length/4.5)))
  const {hips,movePelvis}=rig
  const plans=frames.map(({feet,y},i)=>{
    const result=feet.map((f,k)=>{
      const p=V()
      let sum=0
      for(let j=Math.max(i-2,0);j<=Math.min(frames.length-1,i+2);j++){
        const w=[6,4,1][Math.abs(j-i)]
        p.addScaledVector(frames[j].feet[k].p,w)
        sum+=w
      }
      p.divideScalar(sum)
      if(frames[i].locked?.[k]){p.x=f.p.x;p.z=f.p.z}
      return {q:f.q,p}
    })
    let height=y
    for(let j=Math.max(i-span,0);j<=Math.min(frames.length-1,i+span);j++){
      height=Math.min(height,frames[j].y+4.5*((j-i)/fps)**2)
    }
    return {feet:result,height}
  })
  return i=>{
    const {feet,height}=plans[i]
    const center=point(hips);center.y=height
    movePelvis(center,feet)
    return feet
  }
}
