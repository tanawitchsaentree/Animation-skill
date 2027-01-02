import * as T from 'three'

// Measure toe/ankle clearance in metres from the actual bound clip. No pose
// evaluation in the physics loop: interpolate this small table by stride phase.
export function measureSoles(root,clip,transition=false){
  const mixer=new T.AnimationMixer(root)
  const action=mixer.clipAction(clip).play()
  const feet=['Left','Right'].map(side=>[root.getObjectByName(side+'Foot'),root.getObjectByName(side+'ToeBase')])
  const v=new T.Vector3()
  const table=[]
  const count=transition?Math.ceil(clip.duration*60)+1:64
  for(let i=0;i<count;i++){
    action.time=clip.duration*i/(transition?count-1:count)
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

export function sampleFoot(table,phase,side,transition=false){
  const idx=transition?Math.min(1,phase)*(table.length-1):(phase%1)*table.length,i=Math.floor(idx)
  const a=table[i][side],b=table[(i+1)%table.length][side]
  const at=n=>a[n]+(b[n]-a[n])*(idx-i)
  const x=at(0),y=at(1),z=at(2)
  // Calibrated from the boot ankle and toe heights of the bound camper walk.
  const clearance=Math.max(y-.193,at(4)-.123)
  const swing=T.MathUtils.smoothstep(clearance,.001,.068)
  const pressure=1-T.MathUtils.smoothstep(clearance,-.004,.027)
  return {x,z,y,swing,pressure,toe:at(4),yaw:Math.atan2(at(3)-x,at(5)-z)}
}

export function stepInSnow(actor,position,table,gait,pack,events,tick,cycles){
  const angle=actor.yaw,c=Math.cos(angle),s=Math.sin(angle)
  const phase=actor.phase/actor.strides[actor.action].seconds
  actor.contacts??=[null,null]
  actor.feet=[0,1].map(side=>{
    const transition=!!actor.motor?.transition
    const sole=sampleFoot(cycles?.walk??table,phase,side,transition)
    if(!transition&&actor.motor&&actor.motor.gait!=='run'){
      // Boot height alone cannot distinguish a forward brush from a
      // planted foot, especially when looking over a shoulder.
      const h=1/table.length
      const slope=(sampleFoot(table,phase+h,side).z-sampleFoot(table,phase+1-h,side).z)/(2*h)
      const speed=actor.strides[actor.action].metres
      const stroke=slope*(actor.motor.gait==='backRun'?1:-1)/speed
      sole.pressure*=T.MathUtils.smoothstep(stroke,.28,.75)
    }
    if(cycles){
      const run=sampleFoot(cycles.run,phase,side)
      for(const key of ['x','y','z','toe'])
        sole[key]=T.MathUtils.lerp(sole[key],run[key],actor.motor.mix)
      // A small residual blend of a planted walk must never anchor the
      // foot in mid-air while the runner's leg is already in swing.
      const clearance=Math.max(sole.y-.193,sole.toe-.123)
      sole.pressure=1-T.MathUtils.smoothstep(clearance,-.004,.027)
      sole.swing=T.MathUtils.smoothstep(clearance,.001,.068)
      const angle=run.yaw-sole.yaw
      sole.yaw+=actor.motor.mix*Math.atan2(Math.sin(angle),Math.cos(angle))
    }
    const localX=sole.x*(1+gait.depth),localZ=sole.z*gait.stride
    // Apply recovery before contact and stamping. A lifted shoe can
    // brush loose powder but is not supporting weight during transfer.
    const [dx,lift,dz]=actor.motor?.support[side]??[0,0,0]
    if(lift>0){
      sole.pressure=0
      sole.toe+=lift
      sole.y+=lift
    }
    let x=position.x+localX*c+localZ*s+dx,z=position.z+localZ*c-localX*s+dz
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
