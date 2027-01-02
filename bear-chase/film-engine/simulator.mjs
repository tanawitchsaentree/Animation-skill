import {withCapture} from './trajectory.mjs'
import {groundMotion} from './locomotor.mjs'
import {agency} from './agency.mjs'
import {attention} from './attention.mjs'
import {planCut} from './take.mjs'
import {habitat} from './habitat.mjs'
import {inspectMotion,respond,route,steer,validateResponse} from './response.mjs'
import {adaptSnowStride} from './snow-cadence.mjs'
import {finishBeat,updateFocus} from './director.mjs'
import {Snowpack,travel} from './snowpack.mjs'
import {sampleFoot,stepInSnow} from './snow-gait.mjs'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {init, NavMeshQuery} from '@recast-navigation/core'
import {generateSoloNavMesh} from '@recast-navigation/generators'

const v = xyz => new T.Vector3(...xyz)
export async function simulate(shot,soles={},sampleWorld) {
  if(shot.responsive)validateResponse(shot)
  const land=shot.responsive?habitat(shot.forest):null
  const pack=shot.forest?.season==='winter'?new Snowpack(shot.forest.snowDepth??.19):null
  const stamps=[]
  let arrival=null
  await Promise.all([init(), R.init()])
  const world = new R.World({x:0, y:-9.81, z:0})
  const events = new R.EventQueue(true)
  const positions=land?.geometry.attributes.position.array??[], indices=land?.walkable()??[], obstacles=new Set(), actors=new Map(), handles=new Map()
  let query, navMesh
  const dt=1/60
  world.timestep=dt
  try {
    if(land){
      world.createCollider(R.ColliderDesc.trimesh(positions,new Uint32Array(land.geometry.index.array)))
      for(const o of land.solids){
        const h=Math.max(o.h,.55)
        const c=world.createCollider(R.ColliderDesc.cylinder(h/2,o.r).setTranslation(o.x,o.y+h/2,o.z))
        obstacles.add(c.handle)
      }
    }
    if(!land)for (const box of shot.stage) {
      const size=v(box.size), center=v(box.center)
      const collider=world.createCollider(R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2).setTranslation(...box.center))
      obstacles.add(collider.handle)
      const geometry=new T.BoxGeometry(...box.size).translate(center.x,center.y,center.z)
      const offset=positions.length/3
      for(const index of geometry.index.array) indices.push(index+offset)
      positions.push(...geometry.attributes.position.array)
      geometry.dispose()
    }
    // The terrain mesh already excludes 16 cm around each solid.
    // Account for that inset on broad animal rigs, then still require
    // full body clearance for every step and collision sweep.
    const radius=Math.max(...shot.actors.map(a=>a.radius-(a.reach?.16:0)))
    const result=generateSoloNavMesh(positions,indices,{cs:.10,ch:.05,walkableHeight:30,walkableClimb:land?5:3,walkableRadius:Math.ceil(radius/.10),minRegionArea:1})
    if(!result.success) throw Error('Recast could not build the stage navmesh')
    navMesh=result.navMesh
    query=new NavMeshQuery(navMesh)
    for(const spec of shot.actors){
      if(actors.has(spec.id))throw Error('Duplicate actor '+spec.id)
      const spawn=[...spec.position]
      if(land){
        if(land.clearance(spawn[0],spawn[2])<spec.radius)throw Error('Obstructed spawn '+spec.id)
        spawn[1]=land.height(spawn[0],spawn[2])+.012
        for(const b of actors.values())if(Math.hypot(b.position[0]-spawn[0],b.position[2]-spawn[2])<spec.radius+b.radius)throw Error('Overlapping spawn '+spec.id)
      }
      const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...spawn))
      const collider=world.createCollider(R.ColliderDesc.capsule(spec.height/2-spec.radius,spec.radius)
        .setTranslation(0,spec.height/2,0).setActiveCollisionTypes(R.ActiveCollisionTypes.ALL)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),body)
      const controller=world.createCharacterController(.012)
      if(!land){controller.enableAutostep(.15,.15,false);controller.enableSnapToGround(.18)}
      const actor={...spec,body,collider,controller,path:[],yaw:spec.yaw??0,action:spec.initial,phase:spec.offset??0,speed:0}
      handles.set(collider.handle,spec.id)
      actors.set(spec.id,actor)
    }
    if(shot.forest||shot.directed)world.step(events) // Initialize the floor before the first controller sweep.
    const triggered=new Map(),completed=new Map(),frames=[],log=[],fired=new Set(),contact=new Set()
    const minds=new Map(),ground=groundMotion(shot.forest?.ground)
    for(const a of actors.values())if(a.autonomy){
      if(!land||a.react||shot.cues.some(c=>c.actor===a.id))throw Error('An autonomous role owns its path and needs shared terrain')
      const mind=agency(a,land,query,soles.body,shot.forest.wind,log)
      minds.set(a.id,withCapture(mind,a,soles.transitions,land,log))
    }
    if(shot.forest?.ground&&!minds.size)throw Error('Moving ground requires a responsive performer')
    for(const cue of shot.cues){
      if(!actors.has(cue.actor))throw Error('Unknown actor '+cue.actor)
      if(cue.onContact && !actors.has(cue.onContact))throw Error('Unknown contact '+cue.onContact)
      if(!cue.onContact && !Number.isFinite(cue.at))throw Error('Cue needs at or onContact')
      if(!['move','play','stop'].includes(cue.do))throw Error('Unknown cue '+cue.do)
    }
    function execute(cue,t,index){
      const actor=actors.get(cue.actor)
      if(cue.beat){
        if(actor.beat)throw Error('Overlapping beats '+actor.beat.beat+' and '+cue.beat)
        actor.beat=cue;actor.started=t;actor.spin=0;actor.turning=false
      }
      if(cue.do==='move'){
        const origin=actor.body.translation(), goal=v(cue.to)
        const path=land?{success:true,path:[]}:query.computePath(origin,goal)
        if(land){
          let cursor=origin
          for(const knot of [...(actor.trail??[]).map(v),goal]){
            const segment=route(query,land,{id:actor.id,radius:actor.radius,body:{translation:()=>cursor}},knot,knot!==goal)
            if(segment.length){path.path.push(...segment);cursor=segment.at(-1)}
          }
        }
        if(land)goal.y=land.height(goal.x,goal.z)
        if(!path.success || !path.path.length || v3(path.path.at(-1)).distanceTo(goal)>.35)throw Error('Unreachable destination for '+actor.id)
        actor.path=path.path.map(v3)
        if(land)actor.goal=actor.path.at(-1)
        if(cue.beat&&actor.asset==='camper'){
          const first=actor.path.find(p=>Math.hypot(p.x-origin.x,p.z-origin.z)>.05)
          if(first){
            const delta=Math.atan2(first.x-origin.x,first.z-origin.z)-actor.yaw
            if(Math.cos(delta)<Math.cos(.7))actor.prepare=[first.x,origin.y+actor.height*.86,first.z]
          }
        }
        actor.speed=cue.speed;actor.velocity=0;actor.launched=false
        if(!(actor.speed>0))throw Error('Invalid speed for '+actor.id)
        log.push({type:'route',actor:actor.id,points:path.path,time:t})
      }else if(cue.do==='stop')actor.path=[]
      if(cue.clip&&!actor.prepare){actor.action=cue.clip;actor.phase=0}
      fired.add(index)
      log.push({type:'cue',index,time:t})
    }
    function v3(p){return new T.Vector3(p.x,p.y,p.z)}
    for(let tick=0;tick<Math.round(shot.duration/dt);tick++){
      const t=tick*dt
      if(shot.directed)for(const a of actors.values())finishBeat(a,t,completed,log)
      shot.cues.forEach((cue,i)=>{
        if(fired.has(i))return
        if(cue.beat){
          if(cue.near&&!triggered.has(i)){
            const a=actors.get(cue.actor).body.translation(),b=actors.get(cue.near).body.translation()
            if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=cue.range){
              triggered.set(i,t)
              log.push({type:'noticed',actor:cue.actor,target:cue.near,time:t})
            }
          }
          const start=cue.near?triggered.get(i):cue.after?completed.get(cue.after):cue.at
          if(start!==undefined&&t+1e-7>=start+(cue.delay??0))execute(cue,t,i)
          return
        }
        if(pack&&cue.waitForSnowArrival&&cue.do==='stop'&&actors.get(cue.actor).path.length)return
        if(cue.onContact ? contact.has([cue.actor,cue.onContact].sort().join('|')) : t>=cue.at)execute(cue,t,i)
      })
      contact.clear()
      // Read a single coherent snapshot before any actor advances.
      const observations=minds.size?[...actors.values()].map(a=>{
        const p=a.body.translation()
        return {id:a.id,x:p.x,z:p.z,height:a.height,radius:a.radius,velocity:a.observedVelocity??[0,0],hazard:a.hazard,noise:a.noise}
      }):[]
      const outside=sampleWorld?.(t,observations)??{}
      const objects=observations.concat(outside.entities??[])
      for(const actor of actors.values()){
        const mind=minds.get(actor.id)
        if(land&&actor.react)respond(actor,actors,land,query,t,log)
        if(shot.directed&&!mind)updateFocus(actor,actors,dt,t)
        if(actor.prepare&&Math.abs(actor.aimYaw)<.16){
          actor.prepare=null
          actor.action=actor.beat.clip;actor.phase=0
        }
        if(land&&!mind){
          const closing=actor.path.length>0
          steer(actor,actors,land,dt)
          if(pack&&closing&&!actor.path.length&&actor.beat?.do==='move')arrival=t
        }
        const start=v3(actor.body.translation()), next=start.clone()
        let requested
        if(mind){
          const loads=outside.loads?.[actor.id]??{}
          const friction=loads.friction??shot.forest.friction??Math.max(.24,.83-land.depth)
          const previousSteps=mind.state.steps
          const v=mind.step(objects,{acceleration:ground(t),...loads,friction},t,dt)
          if(mind.state.steps>previousSteps)log.push({type:'balance',actor:actor.id,state:'recovery-step',time:t})
          requested=new T.Vector3(v.x*dt,0,v.y*dt)
        }
        let gait=pack&&(actor.path.length||mind)?travel(pack,start.x,start.z,actor.yaw):null
        let stride=actor.strides?.[actor.action]
        if(!land&&gait&&stride&&actor.action==='walk')gait=adaptSnowStride(gait,stride,actor.speed)
        if(land&&gait){
          const effort=Math.min(1,gait.depth/.34)
          gait.speed=1-.23*effort
          if(stride)gait.stride=T.MathUtils.clamp(actor.speed*gait.speed*stride.seconds/stride.metres,.55,1.18)
        }
        if(!mind){
          let speed=actor.speed*(gait?.speed??1)
          // A directed sprint uses the available grip for push-off and braking.
          const sprint=land&&actor.beat?.clip==='run'&&actor.beat.do==='move'
          const drive=sprint?Math.min(7.5,9.81*(shot.forest.friction??.72)):0
          if(land){
            const dest=actor.path.at(-1)
            const remaining=dest?Math.hypot(dest.x-start.x,dest.z-start.z):0
            const slope=land.height(start.x+.4*Math.sin(actor.yaw),start.z+.4*Math.cos(actor.yaw))-land.height(start.x,start.z)
            speed*=T.MathUtils.clamp(1-.87*Math.max(0,slope),.72,1)*(actor.alignment??1)
            speed=Math.min(speed,Math.sqrt((sprint?2*drive:6)*remaining),(actor.actualSpeed??0)+dt*(sprint?drive:actor.react?5:3.6))
          }
          if(actor.beat?.do==='move'){
            const remaining=actor.path.at(-1)
            const distance=remaining?Math.hypot(remaining.x-start.x,remaining.z-start.z):0
            speed=actor.velocity=Math.min(speed,actor.velocity+dt*(sprint?drive:3.2),Math.sqrt((sprint?2*drive:5)*distance))
          }
          if(actor.prepare)actor.velocity=speed=0
          let budget=speed*dt
          while(actor.path.length && budget>0){
            const delta=actor.path[0].clone().sub(next)
            // Recast reports the top of the occupied voxel. Keep feet on the stage surface.
            delta.y=0
            const length=delta.length(), step=Math.min(budget,length)
            if(length>1e-6)next.addScaledVector(delta,step/length)
            budget-=step
            if(length<=step+.00001)actor.path.shift()
          }
          requested=next.sub(start)
        }
        // On a single flat stage, sweeping diagonally into the floor can stall
        // slow oblique walks. Keep gravity for stairs, drops and initial settling.
        const flat=!land&&shot.directed&&shot.stage.length===1&&
          Math.abs(start.y-shot.stage[0].center[1]-shot.stage[0].size[1]/2-.012)<.002
        requested.y=flat||land?0:-.08
        actor.controller.computeColliderMovement(actor.collider,requested,undefined,undefined,c=>obstacles.has(c.handle)||!!land&&handles.has(c.handle)&&c.handle!==actor.collider.handle)
        const actual=v3(actor.controller.computedMovement())
        if(land){
          const x=start.x+actual.x,z=start.z+actual.z
          if(land.clearance(x,z)<actor.radius-.015)throw Error('Unsafe route '+actor.id+' at '+t.toFixed(2))
          for(const b of actors.values())if(b!==actor){
            const q=b.body.nextTranslation()
            if(Math.hypot(q.x-x,q.z-z)<actor.radius+b.radius-.01)actual.set(0,0,0)
          }
          actual.y=land.height(start.x+actual.x,start.z+actual.z)+.012-start.y
          actor.actualSpeed=Math.hypot(actual.x,actual.z)/dt
          actor.stalled=actor.path.length&&!actor.prepare&&actor.actualSpeed<.035?(actor.stalled??0)+dt:0
          if(actor.stalled>1.65)throw Error('Stalled '+actor.id+' at '+t.toFixed(2))
          if(!actor.path.length&&actor.goal&&Math.hypot(x-actor.goal.x,z-actor.goal.z)>.08)throw Error('Missed stop '+actor.id)
        }
        if(flat)actual.y=shot.stage[0].center[1]+shot.stage[0].size[1]/2+.012-start.y
        if(!land&&(!(shot.forest||shot.directed)||Math.hypot(requested.x,requested.z)>.001)&&Math.hypot(actual.x,actual.z)>1e-5){
          const desired=Math.atan2(actual.x,actual.z)
          const diff=Math.atan2(Math.sin(desired-actor.yaw),Math.cos(desired-actor.yaw))
          actor.yaw=shot.directed?actor.yaw+T.MathUtils.clamp(diff,-dt*4,dt*4):desired
        }
        actor.observedVelocity=[actual.x/dt,actual.z/dt]
        actor.body.setNextKinematicTranslation(start.add(actual))
        if(land&&actor.react&&actor.action===actor.initial)actor.turnDistance=0
        if(land&&(actor.asset==='forest-wolf'||actor.reach)){
          const {x,z}=start,d=actor.radius>.5?actor.radius:.54,c=Math.cos(actor.yaw),s=Math.sin(actor.yaw)
          actor.pitch=-Math.atan2(land.height(x+s*d,z+c*d)-land.height(x-s*d,z-c*d),2*d)
        }
        if(mind){
          const contact=actor.contacts
          actor.motor=mind.feedback(actual,dt)
          if(actor.motor.transition)actor.contacts=contact
          stride=actor.strides?.[actor.action]
          const cycle=actor.motor.cycle
          mind.state.stance=stride?[0,1].map(k=>sampleFoot(soles[actor.action],cycle,k).pressure>.12):null
          if(gait&&stride)gait.stride=actor.motor.strideScale
        }else if(land&&stride&&(actor.react||actor.beat?.clip==='run')){
          if(!actor.react&&actor.strides.walk){
            const walk=actor.strides.walk
            // Let the ongoing stride blend directly into rest. A second
            // clip change during the final half-step would reset the arms.
            actor.launched ||= actor.actualSpeed>=walk.metres/walk.seconds*1.25
            const next=actor.launched?'run':'walk'
            if(next!==actor.action){
              actor.phase*=actor.strides[next].seconds/stride.seconds
              actor.action=next
              stride=actor.strides[next]
            }
          }
          const distance=Math.hypot(actual.x,actual.z)+(actor.turnDistance??0)
          const phase=distance*stride.seconds/stride.metres
          actor.phase+=distance>0?T.MathUtils.clamp(phase,.81*dt,1.36*dt):0
        }else actor.phase+=stride?Math.hypot(actual.x,actual.z)/(stride.metres*(gait?.stride??1))*stride.seconds:dt
        actor.feet=null
        if(mind&&!stride)actor.contacts=null
        if(gait&&stride&&(!land||actor.asset==='camper')){
          if(!soles[actor.action])throw Error('Missing snow foot binding for '+actor.action)
          stepInSnow(actor,start,soles[actor.action],gait,pack,stamps,tick,mind&&actor.motor.gait==='run'&&!actor.motor.transition?soles:null)
          if(land)for(const foot of actor.feet)foot[1]+=land.height(foot[0],foot[2])
          if(!actor.path.length&&(!land||actor.beat?.do==='move'))arrival=t
        }
      }
      world.step(events)
      events.drainCollisionEvents((a,b,started)=>{
        if(!started || !handles.has(a)||!handles.has(b))return
        const pair=[handles.get(a),handles.get(b)].sort()
        contact.add(pair.join('|'));log.push({type:'contact',pair,time:t})
      })
      if(tick%2===0)frames.push(Object.fromEntries([...actors].map(([id,a])=>[id,{
        position:v3(a.body.translation()).toArray(),yaw:a.yaw,action:a.action,phase:a.phase,...(a.motor?{motor:a.motor}:{}),...(shot.directed?{headYaw:a.headYaw,headPitch:a.headPitch,aimYaw:a.aimYaw,gesture:a.beat?.gesture,elapsed:t-(a.started??t),duration:a.beat?.duration}:{}),...(a.feet?{feet:a.feet,...(land?{loaded:a.contacts.map(Boolean)}:{})}:{}),...(land?{mode:a.mode,speed:a.actualSpeed,pitch:a.pitch}:{})
      }])))
    }
    if(shot.directed)for(const a of actors.values()){
      finishBeat(a,shot.duration,completed,log)
      if(a.beat)throw Error('Shot ends before '+a.beat.beat+' finishes')
    }
    for(const [i,c] of shot.cues.entries())if(!fired.has(i)&&!c.optional)throw Error('Required cue did not fire: '+i)
    const cut=shot.edit?planCut(frames,shot.edit):undefined
    // Retreat along the solved path, face the opposite direction and
    // rewind the walking cycle by the distance the foot actually travels.
    for(const a of shot.actors)if(a.backpedal){
      for(const frame of frames){
        const state=frame[a.id]
        state.yaw+=Math.PI
        if(state.action==='walk'){
          const period=a.strides.walk.seconds
          state.phase=period-state.phase%period
        }
      }
    }
    if(land)attention(shot,frames,land,log,30,cut)
    const audit=land?inspectMotion(frames,shot.actors):null
    if(land)for(const a of actors.values()){
      if(!a.react||a.react.optional)continue
      const states=log.filter(e=>e.type==='response'&&e.actor===a.id).map(e=>e.state)
      if(!states.length)throw Error('Untriggered response '+a.id)
      if((a.react.mode==='flee'||a.react.retreatOn)&&!states.includes('safe'))throw Error('Unfinished retreat '+a.id)
      if(a.react.mode==='approach'&&(!states.includes('watch')||log.some(e=>e.type==='blocked'&&e.actor===a.id)&&!states.includes('approach')))throw Error('Unfinished approach '+a.id)
    }
    return {fps:30,frames,...(cut?{cut}:{}),events:log,...(land?{audit}:{}),...(pack?{snow:{stamps,arrival,depth:pack.depth,bytes:pack.tiles.size*64*64*4}}:{})}
  } finally {query?.destroy();navMesh?.destroy();events.free();world.free()}
}
