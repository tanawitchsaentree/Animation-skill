import * as T from 'three'

const up=new T.Vector3(0,1,0)
const pos=n=>n.getWorldPosition(new T.Vector3())
const rot=n=>n.getWorldQuaternion(new T.Quaternion())
const ease=T.MathUtils.smoothstep
const sides=['Left','Right']

// Sample the same crossfade at any time, including out-of-order still requests.
export function clipPose({pivot,mixer,actions},sim,id,i,blendFrames){
  const state=sim.frames[i][id]
  pivot.position.fromArray(state.position);pivot.rotation.y=state.yaw
  mixer.stopAllAction()
  let first=i
  while(first>0&&i-first<blendFrames-1&&sim.frames[first-1][id].action===state.action)first--
  const weight=first>0?ease(i-first+1,0,blendFrames):1
  function pose(key,phase,w){
    const a=actions.get(key);a.reset().play();a.time=phase%a.getClip().duration;a.setEffectiveWeight(w)
  }
  if(weight<1){
    const old=sim.frames[first-1][id]
    pose(old.action,old.phase+(i-first+1)/sim.fps,1-weight)
  }
  pose(state.action,state.phase,weight);mixer.update(0)
}

function aim(joint,child,dir){
  const q=rot(joint.parent)
  const delta=new T.Quaternion().setFromUnitVectors(pos(child).sub(pos(joint)).normalize(),dir.normalize())
  joint.quaternion.premultiply(q.clone().invert().multiply(delta).multiply(q))
}

function reach({hip,knee,ankle},target,pole,orientation){
  const a=pos(hip),b=pos(knee),c=pos(ankle)
  const axis=target.clone().sub(a),l1=b.distanceTo(a),l2=c.distanceTo(b)
  const d=T.MathUtils.clamp(axis.length(),Math.abs(l1-l2)+.0001,l1+l2-.00001)
  const along=(d*d+l1*l1-l2*l2)/(2*d)
  axis.normalize()
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    .multiplyScalar(Math.sqrt(Math.max(0,l1*l1-along*along))).addScaledVector(axis,along)
  aim(hip,knee,pole)
  aim(knee,ankle,target.clone().sub(pos(knee)))
  ankle.quaternion.copy(rot(ankle.parent).invert().multiply(orientation))
}

// One plan per cast member. Keep the capture outside support intervals.
// Only joint transforms are sampled here, without drawing intermediate frames.
export function footwork(rig,sim,spec){
  const {pivot}=rig,id=spec.id,scale=spec.scale??1
  const bone=n=>pivot.getObjectByName(n),hips=bone('Hips')
  const legs=sides.map(s=>({hip:bone(s+'UpLeg'),knee:bone(s+'Leg'),ankle:bone(s+'Foot'),toe:bone(s+'ToeBase')}))
  const frames=sim.frames.map(f=>f[id]),plan=[]
  const span=Math.round(.255*sim.fps)
  let planted,step,previous,settle=0
  for(const [i,f] of frames.entries()){
    const moving=f.action==='walk'
    const still=f.action==='stand'
    if(!still||previous!=='stand')planted=null
    if(previous==='walk'&&!f.feet)settle=14
    previous=f.action
    if(f.feet||(!still&&!moving)){step=null;settle=0;continue}
    if(moving||settle>0){
      clipPose(rig,sim,id,i,15)
      const feet=legs.map(({ankle,toe})=>{
        const p=pos(ankle)
        const gap=Math.min(p.y-.115*scale,pos(toe).y-.049*scale)-f.position[1]
        return {p,gap}
      })
      const drop=Math.min(...feet.map(x=>x.gap))
      plan[i]={drop,feet:feet.map(({p,gap})=>({target:p,contact:gap-drop<.014*scale}))}
      settle=Math.max(0,settle-1)
      step=null
      continue
    }
    if(!planted){
      clipPose(rig,sim,id,i,15)
      planted=legs.map(({ankle})=>({target:pos(ankle),orientation:rot(ankle),yaw:f.yaw}))
    }
    // Open the foot on the turning side first, then transfer weight and close.
    if(!step){
      let j=i
      while(j<i+span&&frames[j+1]?.action==='stand')j++
      const yaw=frames[j].yaw
      const delta=planted.map(x=>yaw-x.yaw)
      const k=Math.abs(delta[0])===Math.abs(delta[1])?(delta[0]>0?0:1):
        Number(Math.abs(delta[1])>Math.abs(delta[0]))
      if(Math.abs(delta[k])>.125&&j>i){
        const q=new T.Quaternion().setFromAxisAngle(up,delta[k])
        const start=planted[k],origin=new T.Vector3(...f.position)
        const target=start.target.clone().sub(origin).applyQuaternion(q).add(origin)
        step={k,i,j,end:{yaw,target,orientation:q.multiply(start.orientation)}}
      }
    }
    const feet=planted.map(x=>({...x,locked:true}))
    let shift=0
    if(step){
      const {k,i:start,j,end}=step,u=ease(i,start,j),lift=Math.sin(Math.PI*u)
      const foot=feet[k]
      foot.target=foot.target.clone().lerp(end.target,u)
      foot.target.y+=lift*.065*scale
      foot.orientation=foot.orientation.clone().slerp(end.orientation,u)
      foot.locked=lift<.001
      shift=(k?1:-1)*lift*.035*scale
      if(i===j){planted[k]=end;step=null}
    }
    plan[i]={feet,shift}
  }
  // Pin the flat part of each stance to its median-time sample. Blend at toe-off.
  for(let k=0;k<2;k++){
    // During a crossfade a swinging toe can be low without bearing weight.
    for(let i=1;i<plan.length;i++){
      const foot=plan[i]?.feet[k],prev=plan[i-1]?.feet[k]
      if(foot?.contact&&prev&&foot.target.distanceTo(prev.target)>.021*scale)foot.contact=false
    }
    for(let i=0;i<plan.length;i++){
      if(!plan[i]?.feet[k].contact)continue
      const a=i
      while(plan[i+1]?.feet[k].contact)i++
      const pin=plan[(a+i)>>1].feet[k].target.clone()
      for(let j=a;j<=i;j++){
        const foot=plan[j].feet[k],w=ease(Math.min(j-a,i-j),0,2)
        foot.locked=w===1
        foot.target.lerp(pin.setY(foot.target.y),w)
      }
    }
  }
  return i=>{
    const entry=plan[i]
    if(!entry)return
    const {feet,drop,shift}=entry
    if(drop!==undefined)pivot.position.y-=drop
    const center=pos(hips)
    if(shift)center.add(new T.Vector3(shift,0,0).applyQuaternion(pivot.quaternion))
    const targets=feet.map(x=>x.target.clone())
    if(drop!==undefined)for(const p of targets)p.y-=drop
    // Lower the pelvis just enough to avoid hyperextension on the support side.
    let lower=0
    const offset=center.clone().sub(pos(hips))
    legs.forEach(({hip,knee,ankle},k)=>{
      const a=pos(hip),b=pos(knee),c=pos(ankle)
      const length=a.distanceTo(b)+b.distanceTo(c)-.0002
      const d=a.add(offset).sub(targets[k])
      lower=Math.max(lower,d.y-Math.sqrt(Math.max(0,length*length-d.x*d.x-d.z*d.z)))
    })
    center.y-=lower
    hips.position.copy(hips.parent.worldToLocal(center))
    legs.forEach((leg,k)=>{
      const foot=feet[k]
      if(drop!==undefined&&!foot.contact&&!lower)return
      const pole=new T.Vector3(k?-.125:.125,0,1).applyQuaternion(pivot.quaternion)
      reach(leg,targets[k],pole,foot.orientation??rot(leg.ankle))
    })
    return feet
  }
}
