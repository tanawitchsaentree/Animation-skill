import * as T from 'three'
const world=o=>o.getWorldPosition(new T.Vector3())
const rotation=o=>o.getWorldQuaternion(new T.Quaternion())

export function performer(pivot,spec,props){
  const rig=pivot.children[0],bone=n=>rig.getObjectByName(n)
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
  function arm(side,upper,fore,w){
    const aim=xyz=>new T.Vector3(...xyz).applyQuaternion(pivot.quaternion)
    orient(side+'Arm',side+'ForeArm',aim(upper),w)
    orient(side+'ForeArm',side+'Hand',aim(fore),w)
  }
  return state=>{
    for(const item of props.values())item.visible=false
    const {gesture:g,elapsed:t,duration}=state
    const w=g?T.MathUtils.smoothstep(Math.min(t,duration-t),0,Math.min(.46,duration*.36)):0
    bone('Head').rotateY(state.headYaw*.68)
    bone('Spine01').rotateY(state.headYaw*.26)
    if(!g)return
    if(g==='nod')bone('Head').rotateX(.34*w*Math.sin(t*7))
    if(g==='wave')arm('Right',[-1,.4,.36],[.55*Math.sin(t*8),1,.19],w)
    if(g==='point'){
      bone('Spine01').rotateY(.23*w)
      arm('Right',[-.08,-.12,1],[.04,.18,1],w)
    }
    if(['call','read','whistle'].includes(g)){
      const read=g==='read',call=g==='call'
      const target=world(bone('Head')).add(new T.Vector3(...(read?[-.04,-.29,.34]:call?[-.13,.025,.04]:[-.025,-.048,.18])).applyQuaternion(pivot.quaternion))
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
  }
}
