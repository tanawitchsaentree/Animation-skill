import {Vector2,MathUtils} from 'three'

// A non-cyclic capture contributes root deltas, never absolute world
// positions. Keep collision sweeps, surface response and sensory override.
export function withCapture(mind,actor,tracks,land,events){
  const name=actor.autonomy?.variant
  const track=tracks?.[name]
  if(!track){
    if(name==='runTurn')throw Error('Unbound captured trajectory')
    return mind
  }
  const {trajectory,seconds}=track
  if(!Number.isFinite(seconds)||seconds<=0||!Array.isArray(trajectory)||trajectory.length<2||
    trajectory.some(p=>p.length!==3||!p.every(Number.isFinite)))throw Error('Invalid capture trajectory')
  const at=t=>{
    const index=MathUtils.clamp(t/seconds,0,1)*(trajectory.length-1)
    const i=Math.min(trajectory.length-2,Math.floor(index))
    return trajectory[i].map((v,j)=>MathUtils.lerp(v,trajectory[i+1][j],index-i))
  }
  const axis=actor.yaw,scale=actor.scale??1
  const blend=Math.min(.36,seconds*.18)
  let clock=0,age=0,ended=null,active=false,delta
  const end=(reason,t)=>{
    if(ended)return
    ended=reason
    events.push({type:'capture',actor:actor.id,state:reason,time:t})
  }
  function step(objects,world,t,dt){
    const v=mind.step(objects,world,t,dt)
    if(!ended&&actor.mode!=='rest')end('interrupted',t)
    if(ended){
      age+=dt
      active=age<blend&&v.length()<.12
      return v
    }
    if(!clock)events.push({type:'capture',actor:actor.id,state:name,time:t})
    const prev=at(clock),rate=MathUtils.clamp(Math.sqrt((world.friction??.8)/.65)*(1-land.depth*.76),.7,1)
    clock=Math.min(seconds,clock+dt*rate)
    const now=at(clock)
    active=true
    actor.yaw=axis+now[2]
    delta=new Vector2(now[0]-prev[0],now[1]-prev[1]).rotateAround(new Vector2(),-axis).multiplyScalar(scale)
    const p=actor.body.translation()
    if(land.clearance(p.x+delta.x,p.z+delta.y)<actor.radius+.012){
      end('blocked',t)
      return v
    }
    if(clock===seconds)end('settled',t)
    return delta.clone().divideScalar(dt)
  }
  function feedback(displacement,dt){
    const f=mind.feedback(displacement,dt)
    if(!active)return f
    if(!ended&&Math.hypot(displacement.x-delta.x,displacement.z-delta.y)>.008)end('blocked',clock)
    const weight=1-MathUtils.smoothstep(age,0,blend)
    // The source already includes acceleration lean.
    actor.action=name;actor.phase=Math.min(clock,seconds-.00001)
    return {...f,lean:[0,0],cycle:actor.phase/seconds,move:weight,strideScale:1,
      transition:{name,time:actor.phase,weight,settled:ended==='settled'}}
  }
  return {step,feedback,state:mind.state}
}
