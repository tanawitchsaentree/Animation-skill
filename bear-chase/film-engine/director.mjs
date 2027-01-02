// Compile a reusable cast and beat sheet into the same shot the film engine checks.
export const gestures=['look','point','wave','nod','call','read','whistle']
export const templates={
  trex:{asset:'trex',initial:'idle',height:4.68,radius:.79,groundOffset:.035,reach:4.65,turnRate:1.3},
  moose:{asset:'moose',initial:'idle',height:2.13,radius:.57,groundOffset:.027,forwardOffset:Math.PI,reach:1.36,turnRate:2.4},
  wolf:{asset:'forest-wolf',initial:'idle',height:1.03,radius:.42,scale:.91,forwardOffset:Math.PI/2,groundOffset:.466},
  rabbit:{asset:'rabbit',initial:'Take 001',height:.35,radius:.12,scale:.0168},
  robin:{asset:'eurasian-robin',initial:'Bird|air_fly_A0',height:.12,radius:.042,scale:.071},
  camper:{asset:'camper',initial:'stand',height:1.75,radius:.31,framing:'miniature-human'},
  grizzly:{asset:'grizzly',initial:'idle',height:1.1,radius:.42}
}
const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const valid=s=>typeof s==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(s)&&!(s in Object.prototype)
export function direct(source){
  if(!source.cast)return source
  const {cast,beats,marks={},...shot}=structuredClone(source)
  if(!Array.isArray(cast)||!cast.length||!Array.isArray(beats))throw Error('Need cast and beats')
  const ids=new Map(),preceding=new Set(),bindings={}
  shot.actors=cast.map((role,i)=>{
    const preset=role.clone?ids.get(role.clone):templates[role.template]
    if(!preset||!valid(role.id)||ids.has(role.id)||!point(role.position))throw Error('Invalid cast member '+role.id)
    const actor={...preset,...role,offset:role.offset??i*.53}
    delete actor.clone
    if(!valid(actor.asset)||!(actor.height>0&&actor.radius>0&&actor.radius<actor.height/2))throw Error('Invalid rig '+role.id)
    ids.set(role.id,actor);bindings[role.id]=actor.asset
    return actor
  })
  for(const p of shot.props??[]){
    if(!valid(p.id)||ids.has(p.id)||!point(p.position))throw Error('Invalid prop '+p.id)
    bindings[p.id]=p.asset;ids.set(p.id,p)
  }
  for(const p of shot.props??[])if(p.owner&&!shot.actors.some(a=>a.id===p.owner))throw Error('Missing prop owner '+p.owner)
  for(const [id,pos] of Object.entries(marks)){
    if(!valid(id)||ids.has(id)||!point(pos))throw Error('Invalid mark '+id)
  }
  if(shot.responsive){
    // The physical outline and the rendered scooter share one transform.
    shot.forest.footprints=[]
    for(const p of shot.props??[])if(p.asset==='pcx'){
      const [x,,z]=p.position,a=p.yaw??0,k=p.scale??1
      if(!Number.isFinite(k)||k<=0||!Number.isFinite(a))throw Error('Invalid parked prop transform')
      for(const dx of [-.62,0,.62])shot.forest.footprints.push({x:x+dx*k*Math.cos(a),z:z-dx*k*Math.sin(a),r:.38*k,h:(dx===0?1.08:.68)*k})
    }
  }
  shot.review.bindings=bindings
  shot.directed=true
  // A sustained goal is owned by the controller for the whole take.
  // Explicit marks and finishing gestures still use the beat scheduler.
  shot.cues=beats.filter(b=>!(b.continuous&&b.action==='walk'&&ids.get(b.actor)?.autonomy?.goal==='travel')).map(b=>{
    const spec=ids.get(b.actor)
    if(!shot.actors.includes(spec)||!valid(b.id)||preceding.has(b.id))throw Error('Unknown actor or invalid beat '+b.id)
    if([b.at,b.after,b.near].filter(v=>v!=null).length!==1||
      b.at!=null&&(!Number.isFinite(b.at)||b.at<0)||b.after!=null&&!preceding.has(b.after)||
      b.near!=null&&(b.near===b.actor||!shot.actors.includes(ids.get(b.near))||!Number.isFinite(b.range)||b.range<=0))
      throw Error('Use one valid trigger (at, after or near) for '+b.id)
    if(!Number.isFinite(b.delay??0)||(b.delay??0)<0)throw Error('Invalid delay '+b.id)
    const cue={actor:b.actor,beat:b.id,at:b.at??0,after:b.after,near:b.near,range:b.range,delay:b.delay??0}
    preceding.add(b.id)
    const target=marks[b.target]??ids.get(b.target)?.position
    if(b.action==='walk'){
      if(!point(marks[b.target])||!Number.isFinite(b.speed??1.38)||(b.speed??1.38)<=0)throw Error('Need a valid destination and speed for '+b.id)
      return {...cue,do:'move',to:target,speed:b.speed??1.38,clip:b.clip??'walk',rest:spec.initial}
    }
    const duration=b.duration??2
    if(!Number.isFinite(duration)||duration<=0)throw Error('Invalid duration '+b.id)
    if(b.action==='play'){
      if(!valid(b.clip))throw Error('Missing clip for '+b.id)
      return {...cue,do:'play',clip:b.clip,duration,rest:spec.initial}
    }
    if(!gestures.includes(b.action)||spec.asset!=='camper')throw Error('Unsupported gesture '+b.action+' for '+spec.id)
    if((['point','look'].includes(b.action)||b.target)&&(!point(target)||b.target===b.actor))throw Error('Missing gesture target '+b.id)
    const item={read:'trail-phone',call:'trail-phone',whistle:'trail-whistle'}[b.action]
    if(item&&!shot.props?.some(p=>p.asset===item&&p.owner===b.actor))throw Error('Bind '+item+' to '+b.actor)
    return {...cue,do:'play',gesture:b.action,duration,focus:shot.actors.includes(ids.get(b.target))?b.target:target}
  })
  return shot
}

export function finishBeat(actor,t,completed,events){
  const b=actor.beat
  if(!b)return
  if(b.do==='move'?actor.path.length>0:t+1e-7<actor.started+b.duration)return
  completed.set(b.beat,t)
  events.push({type:'finished',actor:actor.id,beat:b.beat,time:t})
  if(b.do==='move')actor.arrived=t
  if(b.rest){actor.action=b.rest;actor.phase=actor.offset??0}
  actor.beat=null
}


const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const limit=(v,max)=>Math.max(-max,Math.min(max,v))
export function updateFocus(actor,actors,dt,t){
  const focus=actor.prepare??actor.beat?.focus, p=actor.body.translation()
  const mark=Array.isArray(focus),other=actors.get(focus)
  const target=mark?{x:focus[0],y:focus[1],z:focus[2]}:other?.body.translation()
  let yaw=0,pitch=0
  if(target){
    const dx=target.x-p.x,dz=target.z-p.z,r=Math.hypot(dx,dz)
    yaw=r>.01?wrap(Math.atan2(dx,dz)-actor.yaw):0
    pitch=Math.atan2(p.y+actor.height*.86-target.y-(other?.height??0)*.86,r)
    // Let small adjustments stay in the neck. Start a step only after the glance.
    const age=t-actor.started,lead=.115+.038*Math.sin(actor.offset*13)
    if(Math.abs(yaw)>.57)actor.turning=true
    if(age>lead&&t-(actor.arrived??-1)>.46&&actor.turning){
      const goal=limit(yaw*5,2.65)
      actor.spin+=limit(goal-actor.spin,dt*13)
      const step=limit(actor.spin*dt,Math.abs(yaw))
      actor.yaw+=step
      yaw-=step
    }
  }else actor.turning=false
  if(!actor.turning)actor.spin=0
  const follow=1-Math.exp(-dt*13)
  actor.headYaw=(actor.headYaw??0)+(limit(yaw,1.22)-(actor.headYaw??0))*follow
  actor.headPitch=(actor.headPitch??0)+(limit(pitch,.53)-(actor.headPitch??0))*follow
  actor.aimYaw=yaw
}
