import * as T from 'three'
const {sin,cos,atan2,hypot,abs}=Math
const wrap=x=>atan2(sin(x),cos(x))
const gap=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const vector=p=>new T.Vector3(p.x,p.y,p.z)
const eye=(a,p)=>({...p,y:p.y+a.height*.82})
export function validateResponse(shot){
 if(!shot.directed||!shot.forest||shot.rapids||shot.stage.length!==1||shot.stage[0].visible!==false)
   throw Error('Use a directed forest and one invisible framing box with responsive terrain')
 for(const a of shot.actors){
  if(a.flight||a.bounds||a.seat||a.radius>1.25)throw Error('Unsupported ground rig '+a.id)
  if(a.autonomy){
   const variant=a.autonomy.variant
   if(variant&&(!['runTurn','lookRun','backRun'].includes(variant)||!a.strides?.[variant]))throw Error('Missing captured motion '+variant)
   if(a.asset!=='camper'||a.initial!=='stand'||!['travel','rest','hide','flee'].includes(a.autonomy.goal)||
      !Number.isFinite(a.autonomy.pace??1.44)||(a.autonomy.pace??1.44)<=0)
     throw Error('Invalid autonomous role '+a.id)
  }
  if(a.noise!=null&&(!Number.isFinite(a.noise)||a.noise<0)||a.hazard!=null&&(!Number.isFinite(a.hazard)||a.hazard<0||a.hazard>1))
    throw Error('Invalid sensory properties for '+a.id)
  const r=a.react
  if(!r)continue
  if(!['follow','approach','flee','watch','pursue'].includes(r.mode)||r.target===a.id||
     !shot.actors.some(b=>b.id===r.target)||shot.cues.some(c=>c.actor===a.id))
    throw Error('Invalid or conflicting response for '+a.id)
  for(const key of ['range','distance','speed','hearing','escape','latency','fov'])
    if(r[key]!=null&&(!Number.isFinite(r[key])||r[key]<0))throw Error('Invalid '+key+' for '+a.id)
  if(!a.strides?.[r.clip??'walk']&&r.mode!=='watch')throw Error('Missing measured gait for '+a.id)
  if(r.mode==='pursue'&&!a.strides?.[r.clip??'run'])throw Error('Missing pursuit gait for '+a.id)
  if((r.mode==='flee'||r.retreatOn)&&!a.strides?.[r.escapeClip??'run'])throw Error('Missing escape gait for '+a.id)
 }
}

// Recast can return a partial path. Never steer to one endpoint and brake
// against another. Scripted marks must be attainable, reactive goals may move.
export function route(query,land,actor,goal,soft=false){
 const start=actor.body.translation(),options={halfExtents:{x:1.45,y:2,z:1.45}}
 const target={x:goal.x,y:land.height(goal.x,goal.z),z:goal.z}
 const near=query.findClosestPoint(target,options)
 const bad=()=>{if(soft)return [];throw Error('Unreachable destination for '+actor.id+' at '+goal.x+','+goal.z)}
 if(!near.success||(!soft&&gap(target,near.point)>.18))return bad()
 const path=query.computePath(start,near.point,options)
 if(!path.success||!path.path.length)return bad()
 const end=path.path.at(-1)
 if(gap(end,near.point)>.18||land.clearance(end.x,end.z)<actor.radius)return bad()
 const points=path.path.map(vector)
 while(points.length&&gap(start,points[0])<.025)points.shift()
 return points
}

export function perceive(land,a,target){
 const p=a.body.translation(),q=target.body.translation(),r=a.react
 const d=gap(p,q),angle=wrap(atan2(q.x-p.x,q.z-p.z)-a.yaw)
 const visible=d<=(r.range??7)&&abs(angle)<=(r.fov??230)*Math.PI/360&&land.visible(eye(a,p),eye(target,q))
 const loud=target.beat?.gesture==='whistle'
 const hearing=(r.hearing??3)*(loud?3:Math.min(1.6,(target.actualSpeed??0)/1.15))
 return {visible,heard:d<hearing,d,p,q}
}
export function respond(a,actors,land,query,t,log){
 const r=a.react,target=actors.get(r.target),{visible,heard,p,q,d}=perceive(land,a,target)
 const record=(type,detail={})=>log.push({type,actor:a.id,target:r.target,time:t,...detail})
 function state(next){
  if(a.mode!==next){a.mode=next;record('response',{state:next})}
 }
 if(visible||heard){
  if(!a.memory){
   a.ready=t+Math.max(0,(r.latency??.19)+.065*sin(a.offset*7))
   record('noticed',{sense:visible?'sight':'sound'})
  }
  a.memory={x:q.x,z:q.z,at:t}
  if(r.retreatOn&&target.beat?.gesture===r.retreatOn&&(visible||r.retreatOn==='whistle')){
    const delay=(r.latency??.19)+.12+.045*sin(a.offset*11)
    if(t-target.started>=delay)a.alarmed=true
  }
 }
 if(!a.memory||t<a.ready)return
 const escape=a.alarmed||r.mode==='flee'
 const stop=()=>{a.path=[];a.velocity=0;a.speed=0;a.action=a.initial;a.lastGoal=null}
 if(!escape&&t-a.memory.at>(r.memory??1.45)){
   stop();state('lost');a.memory=null;a.face=null;return
 }
 const m=a.memory,angle=atan2(p.x-m.x,p.z-m.z),distance=gap(p,m)
 const spacing=Math.max((a.reach??a.radius)+target.radius+.25,r.distance??(r.mode==='pursue'?0:2.35))
 if(escape){
  if(!a.escape){
   const candidates=[]
   for(const off of [0,.42,-.42,.85,-.85,1.35,-1.35])for(const fraction of [1,.65]){
    const len=(r.escape??3.3)*fraction
    const goal={x:p.x+sin(angle+off)*len,z:p.z+cos(angle+off)*len}
    const path=route(query,land,a,goal,true)
    if(path.length&&gap(path.at(-1),m)>distance+.6){
     const cost=path.reduce((n,v,i)=>n+gap(v,path[i-1]??p),0)
     candidates.push({path,score:gap(path.at(-1),m)-.32*cost})
    }
   }
   const best=candidates.sort((a,b)=>b.score-a.score)[0]
   if(!best)throw Error('No safe retreat for '+a.id+' at '+t.toFixed(2))
   a.path=best.path;a.escape=true;a.face=null;state('retreat')
   record('route',{points:a.path.map(v=>({...v}))})
  }
  if(!a.path.length){stop();state('safe');return}
  a.moveClip=r.escapeClip??'run';a.speed=r.escapeSpeed??3.65
 }else{
  a.face=m
  if(r.mode==='watch'||distance<spacing+.09||(a.mode==='watch'&&((r.mode==='approach'&&a.reached)||distance<spacing+.46))){
   a.reached=true;stop();state('watch');return
  }
  const az=angle+(r.flank??0)
  const goal={x:m.x+sin(az)*spacing,z:m.z+cos(az)*spacing}
  if(t>=(a.nextPlan??0)&&(!a.lastGoal||gap(a.lastGoal,goal)>.26)){
   a.nextPlan=t+.24;a.lastGoal=goal
   a.path=route(query,land,a,goal,true)
   if(!a.path.length){record('blocked');state('watch')}
   else{state('approach');record('route',{points:a.path.map(v=>({...v}))})}
  }
  if(!a.path.length){a.speed=0;a.action=a.initial;state('watch');return}
  a.moveClip=r.clip??(r.mode==='pursue'?'run':'walk')
  const gait=a.strides[a.moveClip]
  a.speed=r.speed??(a.reach?gait.metres/gait.seconds:Math.min(r.mode==='pursue'?3.1:1.4,gait.metres/gait.seconds*1.22))
 }
}

// Rotate toward a reachable segment first. Use measured displacement for
// playback, including after sweeps, never elapsed seconds on a blocked path.
export function steer(a,actors,land,dt){
 const p=a.body.translation()
 while(a.path.length&&gap(a.path[0],p)<(a.path.length>1?.08:.027))a.path.shift()
 const goal=a.path[0],intent=goal??(a.react?a.face:null)
 if(!intent||a.prepare)return
 let dx=intent.x-p.x,dz=intent.z-p.z
 const len=hypot(dx,dz)
 if(len<.001)return
 dx/=len;dz/=len
 if(goal)for(const other of actors.values())if(other!==a){
  const b=other.body.translation(),d=gap(p,b),margin=a.radius+other.radius+.48
  if(d<margin&&d>.001){
   const pressure=(margin-d)/margin
   dx+=(p.x-b.x)/d*pressure;dz+=(p.z-b.z)/d*pressure
  }
 }
 const delta=wrap(atan2(dx,dz)-a.yaw)
 const rate=a.turnRate??(a.react?3.15:3.55)
 a.angular=(a.angular??0)+T.MathUtils.clamp(T.MathUtils.clamp(delta*7,-rate,rate)-(a.angular??0),-dt*16,dt*16)
 const turn=Math.sign(delta)===Math.sign(a.angular)?Math.sign(delta)*Math.min(abs(delta),abs(a.angular)*dt):0
 a.yaw+=turn
 a.alignment=Math.max(0,cos(delta))**2
 if(a.react){
  const slowTurn=abs(delta)>.42&&abs(turn)>.01
  const advancing=goal&&a.alignment>.08
  const wantsRun=advancing&&a.moveClip==='run'
  const action=advancing?(wantsRun&&a.strides.walk&&(a.actualSpeed??0)<(a.action==='run'?1.65:2.1)?'walk':a.moveClip):slowTurn&&a.strides.walk?'walk':a.initial
  a.turnDistance=slowTurn?.22*abs(turn):0
  if(a.action!==action){a.action=action;a.phase=a.offset??0}
 }
}

export function inspectMotion(frames,actors,fps=30){
 const summary={}
 for(const a of actors){
  let total=0,turn=0,peak=0,slow=0,lockedSlip=null
  const turns=[0]
  const samples=frames.map(f=>f[a.id])
  for(let i=1;i<samples.length;i++){
   const f=samples[i],prev=samples[i-1],speed=hypot(f.position[0]-prev.position[0],f.position[2]-prev.position[2])*fps
   const yaw=abs(wrap(f.yaw-prev.yaw))
   if(![...f.position,f.phase,speed,yaw].every(Number.isFinite))throw Error('Nonfinite motion '+a.id+' frame '+i)
   if(speed>Math.max(9,(a.react?.escapeSpeed??0)*1.3)||yaw*fps>6)throw Error('Motion jump '+a.id+' frame '+i)
   peak=Math.max(speed,peak);total+=speed/fps;turn+=yaw;turns.push(turn)
   if(i>=fps*2){
    const old=samples[i-fps*2]
    if(turn-turns[i-fps*2]>Math.PI*1.45&&hypot(f.position[0]-old.position[0],f.position[2]-old.position[2])<.75)
     throw Error('Spin '+a.id+' frame '+i)
   }
   const stride=a.strides?.[f.action]
   let advance=f.phase-prev.phase
   if(a.backpedal&&f.action==='walk'&&stride){
     // The backwards clip counts down to zero and wraps to its duration.
     advance=advance>stride.seconds*.5?stride.seconds-advance:-advance
   }
   if(stride&&f.action===prev.action&&speed>.45&&advance*fps<.68)slow++
   else slow=0
   if(slow>fps*.85)throw Error('Slow gait '+a.id+' frame '+i)
   for(let k=0;k<2;k++)if(f.loaded?.[k]&&prev.loaded?.[k]){
    const x=f.feet[k],y=prev.feet[k]
    lockedSlip=Math.max(lockedSlip??0,hypot(x[0]-y[0],x[2]-y[2]))
    if(lockedSlip>.035)throw Error('Foot slide '+a.id+' frame '+i)
   }
  }
  summary[a.id]={metres:total,turnDegrees:turn*180/Math.PI,peakSpeed:peak,lockedSlip}
 }
 return summary
}
