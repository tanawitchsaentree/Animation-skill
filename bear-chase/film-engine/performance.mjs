import {shapeHands} from './hands.mjs'
import * as T from 'three'
const world=o=>o.getWorldPosition(new T.Vector3())
const rotation=o=>o.getWorldQuaternion(new T.Quaternion())

export function performer(pivot,spec,props){
  const rig=pivot.children[0],bones=new Map()
  rig.traverse(n=>{if(n.isBone)bones.set(n.name,n)})
  const bone=n=>bones.get(n)
  const tempo=1+.09*Math.sin((spec.offset??0)*9.7)
  if(spec.coat){
    const tint=new T.Color(spec.coat)
    rig.traverse(node=>{
      if(!node.isMesh)return
      node.material=node.material.clone()
      node.material.onBeforeCompile=shader=>{
        shader.uniforms.coat={value:tint}
        shader.fragmentShader='uniform vec3 coat;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec3 texel=diffuseColor.rgb;
          float plaid=smoothstep(1.9,3.8,texel.r/max(.002,max(texel.g,texel.b)));
          diffuseColor.rgb=mix(texel,coat*texel.r*1.8,plaid);`)
      }
    })
  }
  function orient(a,b,d,w){
    const joint=bone(a),p=rotation(joint.parent)
    const delta=new T.Quaternion().setFromUnitVectors(world(bone(b)).sub(world(joint)).normalize(),d.normalize())
    const next=p.clone().invert().multiply(delta).multiply(p).multiply(joint.quaternion)
    joint.quaternion.slerp(next,w)
  }
  const grip=spec.grip?shapeHands(rig):null
  return (state,seconds=0,motion)=>{
    for(const item of props.values())item.visible=false
    const {gesture:g,elapsed:t,duration}=state
    const smooth=T.MathUtils.smoothstep
    const envelope=(delay,rise,release)=>g?smooth(t/duration,delay/tempo,Math.min(.49,(delay+rise)/tempo))*
      smooth(1-t/duration,0,release):0
    const w=envelope(.025,Math.min(.29,.48/duration),Math.min(.32,.53/duration))
    bone('Head').rotateY(state.headYaw*.57)
    bone('neck').rotateY(state.headYaw*.21)
    bone('Spine01').rotateY(state.headYaw*.22)
    bone('Head').rotateX(state.headPitch*.7)
    bone('neck').rotateX(state.headPitch*.3)
    const bag=props.get('trail-pack')
    if(bag){
      fitPack(pivot,bag,motion)
      bag.visible=true
    }
    const settle=()=>grip?.(pivot,state,spec.seat?smooth(seconds,spec.seat.at,spec.seat.at+spec.seat.seconds):0,w)
    if(!g){settle();return}
    const u=t/duration
    if(g==='nod'){
      // One asymmetric dip, then a small rebound and settle.
      const pulse=(c,width)=>Math.exp(-(((u-c)/width)**2))
      const dip=w*(.32*pulse(.34,.102)-.073*pulse(.49,.098)+.075*pulse(.65,.10))
      bone('Head').rotateX(dip)
      bone('Spine01').rotateX(dip*.22)
    }
    if(g==='wave'||g==='point'){
      const wave=g==='wave'
      const ready=wave?1:1-smooth(Math.abs(state.aimYaw),.4,1.4)
      const reach=envelope(.045,.30,.31)*ready
      const wrist=envelope(.12,.27,.26)*ready
      bone('Spine01').rotateY(.19*reach)
      bone('Spine02').rotateZ(-.055*reach)
      const swing=Math.sin(tempo*t*8.3-.6*u*u)
      const yaw=state.aimYaw,down=Math.min(.36,state.headPitch*.68)
      const line=[Math.sin(yaw),-down,Math.cos(yaw)]
      const aim=v=>new T.Vector3(...v).applyQuaternion(pivot.quaternion)
      orient('RightArm','RightForeArm',aim(wave?[-1,.46+.1*swing,.36]:[line[0]-.09,-down-.14,line[2]]),reach)
      orient('RightForeArm','RightHand',aim(wave?[.51*swing,1,.19]:[line[0]+.09,-down+.14,line[2]]),wrist)
      bone('RightHand').rotateZ(wrist*(wave?.22*Math.sin(tempo*t*8.3-.53):-.1))
    }
    if(['call','read','whistle'].includes(g)){
      const read=g==='read',call=g==='call'
      const target=world(bone('Head')).add(new T.Vector3(...(read?[-.04,-.29,.34]:call?[-.13,grip?-.065:.025,.04]:[-.025,grip?-.129:-.048,.18])).applyQuaternion(pivot.quaternion))
      const shoulder=world(bone('RightArm')),elbow=world(bone('RightForeArm')),wrist=world(bone('RightHand'))
      const a=shoulder.distanceTo(elbow),b=elbow.distanceTo(wrist),axis=target.sub(shoulder)
      const len=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001)
      axis.normalize()
      const along=(a*a-b*b+len*len)/(2*len)
      const pole=new T.Vector3(-.48,-1,.5).applyQuaternion(pivot.quaternion)
      pole.addScaledVector(axis,-pole.dot(axis)).normalize().multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(axis,along)
      orient('RightArm','RightForeArm',pole,w)
      orient('RightForeArm','RightHand',axis.multiplyScalar(len).add(shoulder).sub(world(bone('RightForeArm'))),w)
      if(read)bone('Head').rotateX(.43*w)
      const item=props.get(g==='whistle'?'trail-whistle':'trail-phone')
      item.visible=w>.08
      item.position.copy(world(bone('RightHand'))).add(new T.Vector3(.018,.054,0).applyQuaternion(pivot.quaternion))
      item.quaternion.copy(pivot.quaternion);item.rotateY(call?1.5:0);item.rotateX(read?-.5:0)
    }
    settle()
  }
}

export function fitPack(pivot,bag,motion){
  const bone=n=>pivot.getObjectByName(n)
  const up=world(bone('neck')).sub(world(bone('Hips'))).normalize()
  const across=world(bone('LeftArm')).sub(world(bone('RightArm'))).normalize()
  const front=new T.Vector3().crossVectors(across,up).normalize()
  bag.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,front.clone().cross(across),front))
  bag.position.copy(world(bone('neck'))).addScaledVector(up,-.216).addScaledVector(front,-.195)
  if(motion){
    bag.position.addScaledVector(across,motion[0]).addScaledVector(up,motion[1])
    bag.rotateZ(-motion[0]*2.2)
  }
}
