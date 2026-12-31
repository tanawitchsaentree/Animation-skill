import * as T from 'three'

// Measure toe/ankle clearance in metres from the actual bound clip. No pose
// evaluation in the physics loop: interpolate this small table by stride phase.
export function measureSoles(root,clip){
  const mixer=new T.AnimationMixer(root)
  const action=mixer.clipAction(clip).play()
  const feet=['Left','Right'].map(side=>[root.getObjectByName(side+'Foot'),root.getObjectByName(side+'ToeBase')])
  const v=new T.Vector3()
  const table=[]
  for(let i=0;i<64;i++){
    action.time=clip.duration*i/64
    mixer.update(0);root.updateMatrixWorld(true)
    table.push(feet.map(([ankle,toe])=>{
      if(!ankle||!toe)throw Error('Snow gait requires ankle and toe joints')
      const [x,y,z]=ankle.getWorldPosition(v).toArray()
      const [tx,ty,tz]=toe.getWorldPosition(v).toArray()
      return [x,y,z,tx,ty,tz]
    }))
  }
  mixer.stopAllAction()
  return table
}

export function sampleFoot(table,phase,side){
  const idx=(phase%1)*table.length,i=Math.floor(idx)
  const a=table[i][side],b=table[(i+1)%table.length][side]
  const at=n=>a[n]+(b[n]-a[n])*(idx-i)
  const x=at(0),y=at(1),z=at(2)
  // Calibrated from the boot ankle and toe heights of the bound camper walk.
  const clearance=Math.max(y-.193,at(4)-.123)
  const swing=T.MathUtils.smoothstep(clearance,.001,.068)
  const pressure=1-T.MathUtils.smoothstep(clearance,-.004,.027)
  return {x,z,y,swing,pressure,toe:at(4),yaw:Math.atan2(at(3)-x,at(5)-z)}
}

export function stepInSnow(actor,position,table,gait,pack,events,tick){
  const angle=actor.yaw,c=Math.cos(angle),s=Math.sin(angle)
  const phase=actor.phase/actor.strides[actor.action].seconds
  actor.contacts??=[null,null]
  actor.feet=[0,1].map(side=>{
    const sole=sampleFoot(table,phase,side)
    const localX=sole.x*(1+gait.depth),localZ=sole.z*gait.stride
    let x=position.x+localX*c+localZ*s,z=position.z+localZ*c-localX*s
    if(sole.pressure>.12){
      const planted=actor.contacts[side]??={x,z,yaw:angle+sole.yaw,pressure:0}
      x=planted.x;z=planted.z
      if(sole.pressure>planted.pressure+.075||sole.pressure===1&&planted.pressure<1){
        planted.pressure=sole.pressure
        const stamp={tick,side,x:x+.064*Math.sin(planted.yaw),z:z+.064*Math.cos(planted.yaw),yaw:planted.yaw,pressure:sole.pressure}
        const volume=pack.press(stamp)
        if(volume>0)events.push({...stamp,volume})
      }
    }else{
      actor.contacts[side]=null
      // The toe parts loose snow until the boot has lifted clear of the pack.
      const penetration=gait.depth*.74-(sole.toe-.096+gait.lift*sole.swing)
      if(penetration>.005){
        const stamp={tick,side,x:x+.14*s,z:z+.14*c,yaw:angle,drag:true,pressure:Math.min(.52,penetration/gait.depth)}
        const volume=pack.press(stamp)
        if(volume>0)events.push({...stamp,volume})
      }
    }
    return [x,sole.y+gait.lift*sole.swing,z]
  })
}
