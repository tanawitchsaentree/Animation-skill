import {finishBeat,updateFocus} from './director.mjs'
import {Snowpack,travel} from './snowpack.mjs'
import {stepInSnow} from './snow-gait.mjs'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {init, NavMeshQuery} from '@recast-navigation/core'
import {generateSoloNavMesh} from '@recast-navigation/generators'

const v = xyz => new T.Vector3(...xyz)
export async function simulate(shot,soles={}) {
  const pack=shot.forest?.season==='winter'?new Snowpack(shot.forest.snowDepth??.19):null
  const stamps=[]
  let arrival=null
  await Promise.all([init(), R.init()])
  const world = new R.World({x:0, y:-9.81, z:0})
  const events = new R.EventQueue(true)
  const positions=[], indices=[], obstacles=new Set(), actors=new Map(), handles=new Map()
  let query, navMesh
  const dt=1/60
  world.timestep=dt
  try {
    for (const box of shot.stage) {
      const size=v(box.size), center=v(box.center)
      const collider=world.createCollider(R.ColliderDesc.cuboid(size.x/2,size.y/2,size.z/2).setTranslation(...box.center))
      obstacles.add(collider.handle)
      const geometry=new T.BoxGeometry(...box.size).translate(center.x,center.y,center.z)
      const offset=positions.length/3
      for(const index of geometry.index.array) indices.push(index+offset)
      positions.push(...geometry.attributes.position.array)
      geometry.dispose()
    }
    const radius=Math.max(...shot.actors.map(a=>a.radius))
    const result=generateSoloNavMesh(positions,indices,{cs:.10,ch:.05,walkableHeight:30,walkableClimb:3,walkableRadius:Math.ceil(radius/.10),minRegionArea:1})
    if(!result.success) throw Error('Recast could not build the stage navmesh')
    navMesh=result.navMesh
    query=new NavMeshQuery(navMesh)
    for(const spec of shot.actors){
      if(actors.has(spec.id))throw Error('Duplicate actor '+spec.id)
      const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...spec.position))
      const collider=world.createCollider(R.ColliderDesc.capsule(spec.height/2-spec.radius,spec.radius)
        .setTranslation(0,spec.height/2,0).setActiveCollisionTypes(R.ActiveCollisionTypes.ALL)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),body)
      const controller=world.createCharacterController(.012)
      controller.enableAutostep(.15,.15,false);controller.enableSnapToGround(.18)
      const actor={...spec,body,collider,controller,path:[],yaw:spec.yaw??0,action:spec.initial,phase:spec.offset??0,speed:0}
      handles.set(collider.handle,spec.id)
      actors.set(spec.id,actor)
    }
    if(shot.forest||shot.directed)world.step(events) // Initialize the floor before the first controller sweep.
    const triggered=new Map(),completed=new Map(),frames=[],log=[],fired=new Set(),contact=new Set()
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
        const path=query.computePath(origin,goal)
        if(!path.success || !path.path.length || v3(path.path.at(-1)).distanceTo(goal)>.35)throw Error('Unreachable destination for '+actor.id)
        actor.path=path.path.map(v3)
        if(cue.beat&&actor.asset==='camper'){
          const first=actor.path.find(p=>Math.hypot(p.x-origin.x,p.z-origin.z)>.05)
          if(first){
            const delta=Math.atan2(first.x-origin.x,first.z-origin.z)-actor.yaw
            if(Math.cos(delta)<Math.cos(.7))actor.prepare=[first.x,origin.y+actor.height*.86,first.z]
          }
        }
        actor.speed=cue.speed;actor.velocity=0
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
      for(const actor of actors.values()){
        if(shot.directed)updateFocus(actor,actors,dt,t)
        if(actor.prepare&&Math.abs(actor.aimYaw)<.16){
          actor.prepare=null
          actor.action=actor.beat.clip;actor.phase=0
        }
        const start=v3(actor.body.translation()), next=start.clone()
        const gait=pack&&actor.path.length?travel(pack,start.x,start.z,actor.yaw):null
        let speed=actor.speed*(gait?.speed??1)
        if(actor.beat?.do==='move'){
          const remaining=actor.path.at(-1)
          const distance=remaining?Math.hypot(remaining.x-start.x,remaining.z-start.z):0
          speed=actor.velocity=Math.min(speed,actor.velocity+dt*3.2,Math.sqrt(5*distance))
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
        const requested=next.sub(start)
        requested.y=-.08
        actor.controller.computeColliderMovement(actor.collider,requested,undefined,undefined,c=>obstacles.has(c.handle))
        const actual=v3(actor.controller.computedMovement())
        if((!(shot.forest||shot.directed)||Math.hypot(requested.x,requested.z)>.001)&&Math.hypot(actual.x,actual.z)>1e-5){
          const desired=Math.atan2(actual.x,actual.z)
          const diff=Math.atan2(Math.sin(desired-actor.yaw),Math.cos(desired-actor.yaw))
          actor.yaw=shot.directed?actor.yaw+T.MathUtils.clamp(diff,-dt*4,dt*4):desired
        }
        actor.body.setNextKinematicTranslation(start.add(actual))
        const stride=actor.strides?.[actor.action]
        actor.phase+=stride?Math.hypot(actual.x,actual.z)/(stride.metres*(gait?.stride??1))*stride.seconds:dt
        actor.feet=null
        if(gait&&stride){
          if(!soles[actor.action])throw Error('Missing snow foot binding for '+actor.action)
          stepInSnow(actor,start,soles[actor.action],gait,pack,stamps,tick)
          if(!actor.path.length)arrival=t
        }
      }
      world.step(events)
      events.drainCollisionEvents((a,b,started)=>{
        if(!started || !handles.has(a)||!handles.has(b))return
        const pair=[handles.get(a),handles.get(b)].sort()
        contact.add(pair.join('|'));log.push({type:'contact',pair,time:t})
      })
      if(tick%2===0)frames.push(Object.fromEntries([...actors].map(([id,a])=>[id,{
        position:v3(a.body.translation()).toArray(),yaw:a.yaw,action:a.action,phase:a.phase,...(shot.directed?{headYaw:a.headYaw,headPitch:a.headPitch,aimYaw:a.aimYaw,gesture:a.beat?.gesture,elapsed:t-(a.started??t),duration:a.beat?.duration}:{}),...(a.feet?{feet:a.feet}:{})
      }])))
    }
    if(shot.directed)for(const a of actors.values()){
      finishBeat(a,shot.duration,completed,log)
      if(a.beat)throw Error('Shot ends before '+a.beat.beat+' finishes')
    }
    for(const [i,c] of shot.cues.entries())if(!fired.has(i)&&!c.optional)throw Error('Required cue did not fire: '+i)
    return {fps:30,frames,events:log,...(pack?{snow:{stamps,arrival,depth:pack.depth,bytes:pack.tiles.size*64*64*4}}:{})}
  } finally {query?.destroy();navMesh?.destroy();events.free();world.free()}
}
