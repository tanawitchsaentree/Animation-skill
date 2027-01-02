// Shared preflight and reduced-order support controller. SI units throughout.
// Position and velocity are in the support frame. A platform acceleration
// and an external force enter the same equations, with opposite signs.
import {Vector2,Vector3,MathUtils} from 'three'
const {clamp,smoothstep}=MathUtils
const V=(x=0,z=0)=>new Vector2(x,z)
const unit=a=>V(Math.sin(a),Math.cos(a))
const norm=a=>Math.atan2(Math.sin(a),Math.cos(a))
const g=9.81

// Ground-relative camera and terrain. The only input is acceleration of
// the support, never a prescribed pose or a threshold to start stepping.
export function groundMotion(spec){
  if(spec==null)return ()=>[0,0]
  const {acceleration,frequency=0,ramp=0}=spec
  if(!Array.isArray(acceleration)||acceleration.length!==2||
     !acceleration.every(Number.isFinite)||![frequency,ramp].every(n=>Number.isFinite(n)&&n>=0)||frequency>=30)
    throw Error('Expected ground acceleration [x,z] in m/s², frequency below 30 Hz and a nonnegative ramp')
  return t=>{
    const u=(frequency?Math.sin(2*Math.PI*frequency*t):1)*(ramp?clamp(t/ramp,0,1):1)
    return acceleration.map(a=>a*u)
  }
}

export function measureBody(model,run){
  const point=name=>{
    const b=model.getObjectByName(name)
    if(!b?.isBone)throw Error('Unbound locomotion joint '+name)
    return b.getWorldPosition(new Vector3())
  }
  const chain=(side,...names)=>{
    const points=names.map(n=>point(side+n))
    return points.slice(1).reduce((sum,p,i)=>sum+p.distanceTo(points[i]),0)
  }
  const mean=(...names)=>(chain('Left',...names)+chain('Right',...names))/2
  const leg=mean('UpLeg','Leg','Foot'),arm=mean('Arm','ForeArm','Hand')
  const foot=mean('Foot','ToeBase'),hip=point('Hips').y
  const span=point('LeftUpLeg').distanceTo(point('RightUpLeg'))
  const head=point('Head').y
  if(![leg,arm,foot,hip,head,span].every(x=>Number.isFinite(x)&&x>0)||head<=hip)
    throw Error('Invalid rest axes or segment lengths in grounded rig')
  // In-place running clip. Fit ground speed to the backwards stroke of
  // both shoes in the low part of stance. Ignore airborne frames.
  const distances=[]
  for(const k of [0,1]){
    const low=Math.min(...run.map(pair=>pair[k][1]))
    for(let i=0;i<run.length;i++){
      const f=run[i][k],next=run[(i+1)%run.length][k]
      if(f[1]>low+foot*.23||next[1]>low+foot*.23)continue
      const stroke=(f[2]-next[2]+f[5]-next[5])*.5*run.length
      if(stroke>0)distances.push(stroke)
    }
  }
  distances.sort((a,b)=>a-b)
  const stride=distances[Math.floor(distances.length/2)]
  if(!(stride>leg&&stride<6*leg))throw Error('Insufficient running stance in bound rig')
  return {leg,arm,foot,hip,span,head,stride}
}

// The motion clips provide the nominal gait. This model solves the
// additional balance correction about that gait and closes the loop with
// the displacement accepted by the collision controller on every tick.
export function locomotor(actor,rig,canStep=()=>true){
  if(!rig||!actor.strides?.run||!actor.strides?.walk)
    throw Error('Measure walk, run and support dimensions before starting '+actor.id)
  const {leg,hip,foot,span}=rig
  const mass=actor.mass??73,load=actor.load??0
  if(!(Number.isFinite(mass)&&mass>0&&Number.isFinite(load)&&load>=0))throw Error('Invalid body mass or load')
  const omega=Math.sqrt(g/hip),power=mass/(mass+load)
  const velocity=V(),offset=V(),drift=V(),tilt=V()
  const feet=[V(),V()],start=V()
  const speedFor=clip=>actor.strides[clip].metres/actor.strides[clip].seconds
  const variant=actor.autonomy?.variant
  const gait=['backRun','lookRun'].includes(variant)?variant:'run'
  if(!actor.strides[gait])throw Error('Missing measured stride '+gait)
  const sign=gait==='backRun'?-1:1
  const walk=speedFor('walk'),run=speedFor(gait)*Math.sqrt(power)
  let loadFactor=0,mu=.8,angular=0,effort=0,travel=0,momentum=0,stepTime=0
  let move=0,recovery=null,steps=0,support=0,settling=false
  const state={walk,run,velocity,grip:mu,acceleration:0,stability:1,turnRate:Math.min(4.3,g*mu/leg),steps:0}
  function command(target,world,dt){
    const friction=world.friction??.8
    if(!Number.isFinite(friction)||friction<0)throw Error('Invalid ground friction')
    mu=friction
    const env=V(...(world.force??[0,0])).divideScalar(mass+load).sub(V(...(world.acceleration??[0,0])))
    if(![env.x,env.y].every(Number.isFinite))throw Error('Non-finite external load')
    const forward=unit(actor.yaw),side=unit(actor.yaw+Math.PI/2)
    const capture=offset.clone().addScaledVector(drift,1/omega)
    const width=span*.5+foot*.26,depth=foot*.92
    const radius=Math.hypot(capture.dot(side)/width,capture.dot(forward)/depth)
    // Limit contact pressure to the current support. A corrective step
    // relocates support when ankle torque alone cannot arrest the motion.
    const speed=velocity.length()
    const contact=actor.contacts??state.stance
    const airborne=contact&&contact.every(c=>!c)&&speed>walk
    const reach=leg*.57
    const dx=capture.dot(side)
    const nextSide=Math.abs(dx)>foot*.14?Number(dx<0):1-support
    const landing=capture.clone().addScaledVector(drift,.16).clampLength(0,reach)
    const heights=[0,0]
    if(!recovery){
      const exposed=radius>1&&capture.distanceTo(feet[nextSide])>Math.min(width,depth)*.88
      const reset=feet[0].lengthSq()>feet[1].lengthSq()?0:1
      const home=radius<.38&&feet[reset].length()>foot*.04
      if(exposed||home){
        const k=exposed?nextSide:reset
        const goal=exposed?landing:V()
        const site=goal.clone().addScaledVector(side,(k?-1:1)*span*.5)
        if(canStep(site,foot)){
          support=k
          settling=!exposed
          start.copy(feet[k])
          recovery=goal
          stepTime=0
          if(exposed)steps++
        }
      }
    }
    if(recovery){
      stepTime=Math.min(1,stepTime+dt*omega/(settling?.92:.62))
      feet[support].copy(start).lerp(recovery,smoothstep(stepTime,0,1))
      heights[support]=stepTime===1?0:Math.min(foot*.48,start.distanceTo(recovery)*.4)*Math.sin(Math.PI*stepTime)
      if(stepTime===1)recovery=null
    }
    const pressure=offset.clone().multiplyScalar(2.65).addScaledVector(drift,2.6/omega)
    const bound=(axis,r)=>{
      const edges=feet.map((p,k)=>k===support&&recovery?0:p.dot(axis)*.84)
      return clamp(pressure.dot(axis),Math.min(0,...edges)-r,Math.max(0,...edges)+r)
    }
    const cop=side.clone().multiplyScalar(bound(side,width)).addScaledVector(forward,bound(forward,depth))
    const torque=offset.clone().sub(cop).multiplyScalar(omega*omega)
    // Hip strategy supplements the ankle when the capture point leaves
    // the support polygon. The shared force budget also limits steering.
    const hipForce=offset.clone().multiplyScalar(-9).addScaledVector(drift,-4.5).clampLength(0,power*g*.34)
    const cap=Math.min(g*mu,power*g)
    const correct=torque.add(hipForce).clampLength(0,cap)
    drift.addScaledVector(env.add(correct),dt)
    offset.addScaledVector(drift,dt)
    if(offset.length()>reach||!Number.isFinite(offset.length()))
      throw Error('Balance beyond recoverable support for '+actor.id+'; fall simulation required')
    loadFactor+=(clamp(radius*.75,0,1)-loadFactor)*(1-Math.exp(-dt*11))
    const traction=Math.sqrt(Math.max(0,cap**2-correct.lengthSq()))*(airborne?.38:1)
    const accel=Math.min(traction,power*g*.52)*(1-.6*loadFactor)
    const maxTurn=Math.min(4.3,Math.max(.3,traction/Math.max(speed,leg)))*(1-.45*loadFactor)
    const delta=target.lengthSq()>.00001?norm(Math.atan2(sign*target.x,sign*target.y)-actor.yaw):0
    angular+=clamp(clamp(delta*8,-maxTurn,maxTurn)-angular,-dt*16,dt*16)
    const turn=Math.sign(angular)===Math.sign(delta)?Math.sign(delta)*Math.min(Math.abs(delta),Math.abs(angular)*dt):0
    actor.yaw+=turn
    const desired=unit(actor.yaw).multiplyScalar(sign*target.length()*Math.max(0,Math.cos(delta))*(1-.45*loadFactor))
    const drive=desired.sub(velocity).clampLength(0,accel*dt)
    momentum=turn
    state.grip=mu;state.stability=1-loadFactor;state.turnRate=maxTurn;state.acceleration=accel;state.steps=steps
    state.correction=feet.map((p,k)=>[p.x,heights[k],p.y])
    return velocity.clone().add(drive)
  }
  function feedback(displacement,dt){
    const actual=V(displacement.x,displacement.z).divideScalar(dt)
    const dv=actual.clone().sub(velocity).multiplyScalar(1/dt)
    // Actual braking and cornering change the torso target. A blocked
    // sweep cannot accrue gait distance.
    tilt.lerp(dv.clampLength(0,g*.5).multiplyScalar(.52/g),1-Math.exp(-8*dt))
    velocity.copy(actual)
    const speed=velocity.length(),dist=speed*dt+Math.abs(momentum)*span*.72
    effort+=(clamp(speed/run+loadFactor,0,1)-effort)*(1-Math.exp(-dt*3))
    travel+=dist
    const ratio=gait==='run'?smoothstep(speed,walk*.98,Math.max(walk*1.25,run*.86)):1
    const cadence=(1-ratio)/actor.strides.walk.metres+ratio/actor.strides[gait].metres
    const moving=speed>(actor.action===actor.initial?.11:.035)||Math.abs(momentum)>dt*.9
    const activity=smoothstep(dist/dt,.025,walk*.72)
    move+=(activity-move)*(1-Math.exp(-dt*(gait==='run'?14:9)))
    const cycle=state.cycle??0
    // At low traction shorten the stroke. Keep cadence at a plausible
    // stepping frequency without moving the gait clock during a hold.
    const frequency=dist/dt*cadence
    const base=(1-ratio)/actor.strides.walk.seconds+ratio/actor.strides[gait].seconds
    const strideScale=clamp(frequency/(base*.8),.38,1)
    state.cycle=cycle+dist*cadence/strideScale
    state.mix+=(ratio-state.mix)*(1-Math.exp(-dt*9))
    const next=moving?(gait!=='run'||state.mix>.5?gait:'walk'):actor.initial
    if(!moving)actor.contacts=null
    actor.action=next
    actor.phase=moving?state.cycle*actor.strides[next].seconds:actor.phase+dt
    const f=unit(actor.yaw),right=unit(actor.yaw+Math.PI/2)
    state.frame={shift:[offset.x,offset.y],lean:[tilt.dot(f),tilt.dot(right)],support:state.correction,
      stability:state.stability,strideScale,move,gait,mix:gait==='run'?state.mix:1,cycle:state.cycle,effort,travel,steps}
    return state.frame
  }
  state.mix=0
  return {state,command,feedback}
}
