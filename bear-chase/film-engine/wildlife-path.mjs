import * as T from 'three'
export function wildlifePath(actor){
 if(actor.flight){
  const {at,seconds,points}=actor.flight
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return (state,t)=>{
    const u=T.MathUtils.clamp((t-at)/seconds,0,1)
    const p=curve.getPointAt(u),d=curve.getTangentAt(u)
    p.y+=.04*Math.sin(17*t+actor.offset)
    return {...state,position:p.toArray(),yaw:Math.atan2(d.x,d.z),phase:(t+actor.offset)*1.45,bank:-d.x*.64,pitch:-Math.asin(d.y)}
  }
 }
 if(actor.bounds){
   const {at,period,hops,finish}=actor.bounds
   const a=new T.Vector3(...actor.position),b=new T.Vector3(...finish)
   return (state,t)=>{
     const cycle=T.MathUtils.clamp((t-at)/period,0,hops),u=cycle%1
     const p=a.clone().lerp(b,(Math.floor(cycle)+u-.057*Math.sin(2*Math.PI*u))/hops)
     p.y+=.125*4*u*(1-u)
     return {...state,position:p.toArray(),yaw:Math.atan2(b.x-a.x,b.z-a.z),phase:u*.43333333}
   }
 }
}
