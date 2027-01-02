import * as T from 'three'
const v=()=>new T.Vector3()
const loc=o=>o.getWorldPosition(v())
const smooth=T.MathUtils.smoothstep
// The supplied rig stops at each wrist. Construct a relative grip target in
// bind coordinates, keeping the original geometry and the other clones intact.
export function shapeHands(root){
 const grips=[]
 root.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return
   const geo=mesh.geometry.clone(),{position,skinIndex,skinWeight}=geo.attributes
   for(const [side,sign] of [['Left',1],['Right',-1]]){
     const k=mesh.skeleton.bones.findIndex(b=>b.name===side+'Hand')
     if(k<0)continue
     const local=mesh.skeleton.boneInverses[k].clone().multiply(mesh.bindMatrix)
     const from=local.clone().invert(),delta=new T.Float32BufferAttribute(new Float32Array(3*position.count),3)
     let found=false
     for(let i=0;i<position.count;i++){
       let weight=0
       for(let j=0;j<4;j++)if(skinIndex.getComponent(i,j)===k)weight+=skinWeight.getComponent(i,j)
       if(weight<.1)continue
       const orig=v().fromBufferAttribute(position,i),p=orig.clone().applyMatrix4(local)
       const {x,y,z}=p
       if(y<2)continue
       const thumb=smooth(z,3.35,5.55)*smooth(sign*x,.28,1.85)
       const d=Math.max(0,y-7.6),a=d*.218
       p.x+=sign*((1-Math.cos(a))/.218*(1-thumb)+thumb*1.55)
       p.y+=(Math.sin(a)/.218-d)*(1-thumb)
       p.z-=smooth(y,3,13)*(z*.33+thumb*3.1)
       p.applyMatrix4(from).sub(orig).multiplyScalar(weight)
       delta.setXYZ(i,p.x,p.y,p.z);found=true
     }
     if(!found)continue
     geo.morphTargetsRelative=true
     const targets=geo.morphAttributes.position??=[]
     delta.name=side+'Grip'
     grips.push([mesh,targets.length,sign]);targets.push(delta)
   }
   mesh.geometry=geo;mesh.updateMorphTargets()
 })
 return (pivot,state,seat,weight)=>{
   const g=state.gesture,hold=['read','call','whistle'].includes(g)?weight:0
   for(const [mesh,index,sign] of grips){
     const active=sign<0
     mesh.morphTargetInfluences[index]=active&&hold?.51+.46*hold:active&&g==='wave'?.47-.29*weight:.6-.17*seat
   }
   for(const [side,sign] of [['Left',1],['Right',-1]]){
     const h=root.getObjectByName(side+'Hand'),fore=root.getObjectByName(side+'ForeArm')
     const forward=loc(h).sub(loc(fore)).normalize()
     const local=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(pivot.quaternion)
     const fingers=forward.clone().lerp(local(-sign*.06,-.19,1),seat*.64).normalize()
     let twist=-sign*(.19+.61*seat)
     if(sign<0){
       if(g==='wave')twist-=1.22*weight
       if(hold){
         const aim=g==='read'?local(.06,.62,.79):local(.08,1,.05)
         fingers.lerp(aim,hold*.71).normalize()
         twist+=(g==='read'?1.04:1.38)*hold
       }
     }
     // Bound wrist flexion relative to the posed elbow. Use the same
     // handed basis on both sides: local +Y follows the knuckles.
     const angle=forward.angleTo(fingers),limit=seat>.1?.65:.45
     if(angle>limit)fingers.lerp(forward,1-limit/angle).normalize()
     // Rotate around the forearm's longitudinal axis instead of extracting
     // roll from a projected palm vector, which flips near collinearity.
     fore.rotateY(twist*.76)
     const q=fore.getWorldQuaternion(new T.Quaternion()).invert()
     h.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),fingers.applyQuaternion(q).normalize())
     h.rotateY(.24*twist)
   }
 }
}
