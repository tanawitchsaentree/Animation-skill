import * as T from 'three'
import {clipPose,reach} from './footwork.mjs'
const pos=b=>b.getWorldPosition(new T.Vector3())
const rot=b=>b.getWorldQuaternion(new T.Quaternion())

// Work from the bound and crossfaded clip, including body lean and turn.
// Cache by source frame so seeking a still and playing it give identical pins.
export function pawPlan(rig,id,sim,land){
 const legs=[]
 rig.pivot.traverse(b=>{
  if(!/^(Vorderpfote|Pfote2)_/.test(b.name))return
  const ankle=b.name.startsWith('Pfote2')?b.parent:b
  legs.push({hip:ankle.parent.parent,knee:ankle.parent,ankle,pad:b})
 })
 if(legs.length!==4)throw Error('Expected four bound paw chains for '+id)
 const frames=sim.frames.map((f,i)=>{
  clipPose(rig,sim,id,i,6)
  return legs.map(({pad})=>{
   const p=pos(pad)
   return {p,gap:p.y-land.height(p.x,p.z)}
  })
 })
 const stamps=[]
 for(let k=0;k<legs.length;k++){
  const row=frames.map(f=>f[k])
  const contact=row.map((v,i)=>{
   const low=Math.min(...row.slice(Math.max(0,i-6),i+7).map(u=>u.gap))
   return v.gap<.105&&v.gap<low+.035
  })
  for(let i=0;i<row.length;i++){
   if(!contact[i])continue
   const start=i
   while(contact[i+1]&&row[start].p.distanceTo(row[i+1].p)<.15)i++
   const middle=row[(start+i)>>1].p,point=middle.clone()
   point.y=land.height(point.x,point.z)+.038
   for(let j=start;j<=i;j++){
    const w=Math.min(1,(j-start+1)/2,(i-j+1)/2)
    row[j].goal=row[j].p.clone().lerp(point,w)
   }
   const state=sim.frames[start][id]
   if(sim.snow&&state.speed>.09&&(!start||!contact[start-1])&&land.clearance(point.x,point.z)>.06){
    const pressure=Math.min(.86,.43+.11*state.speed)
    stamps.push({x:point.x,z:point.z,yaw:state.yaw,paw:true,tick:start*2,pressure,volume:.002*pressure})
   }
  }
 }
 function plant(i){
  for(const [k,leg] of legs.entries()){
   const {goal}=frames[i][k]
   if(!goal)continue
   const pad=pos(leg.pad),adjust=goal.clone().sub(pad).clampLength(0,.095)
   const pole=pos(leg.knee).sub(pos(leg.hip))
   reach(leg,pos(leg.ankle).add(adjust),pole,rot(leg.ankle))
  }
 }
 return {plant,stamps}
}
