import {MathUtils,Vector2} from 'three'
import {route} from './response.mjs'
import {locomotor} from './locomotor.mjs'
const {clamp,smoothstep}=MathUtils
const V=(x,z)=>new Vector2(x,z)
const xy=p=>V(p.x,p.z)
const heading=a=>V(Math.sin(a),Math.cos(a))
const place=(land,p,h=0)=>({x:p.x,z:p.y,y:land.height(p.x,p.y)+h})
const extent=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)

// Observations contain geometry and motion only. The controller never
// receives another agent's goal, route, species or future positions.
export function observe(actor,objects,land,memory,t,dt){
  const p=actor.body.translation(),here=xy(p),forward=heading(actor.yaw)
  const eye={x:p.x,y:p.y+actor.height*.85,z:p.z}
  for(const o of objects){
    if(o.id===actor.id)continue
    const relative=xy(o).sub(here),dist=relative.length()
    if(dist<.0001)continue
    const bearing=relative.clone().divideScalar(dist)
    const radius=o.radius??.35,height=o.height??1
    const facing=bearing.dot(forward),old=memory.get(o.id)
    const v=o.velocity?V(...o.velocity):old?xy(o).sub(old.pos).divideScalar(Math.max(dt,t-old.time)):V(0,0)
    const visible=dist<actor.height*8&&facing>-.22&&land.visible(eye,place(land,xy(o),height*.78))
    const audible=dist<(o.noise??v.length()*Math.sqrt(radius*2)*2.8)
    if(!visible&&!audible)continue
    const closing=-v.dot(bearing)
    const approach=clamp(closing/Math.max(v.length(),.01),0,1)
    const miss=relative.clone().addScaledVector(v,clamp(-relative.dot(v)/Math.max(.01,v.lengthSq()),0,3)).length()
    const intercept=Math.exp(-Math.max(0,miss-radius-actor.radius)/actor.height)
    const looming=smoothstep(closing,1.1,2.8)*approach*intercept
    const rate=closing+V(...(actor.observedVelocity??[0,0])).dot(bearing)
    const urgent=smoothstep(rate,-actor.height,0)
    const danger=Math.max(looming*(.5+.5*urgent),clamp(o.hazard??0,0,1))
    const near=clamp((radius+actor.radius+actor.height*2+Math.max(0,rate)*1.5)/dist,0,1)
    const risk=danger*near*(visible?1:.86)
    const filtered=(old?.risk??0)+(risk-(old?.risk??0))*(1-Math.exp(-dt*(risk>(old?.risk??0)?12:2)))
    memory.set(o.id,{id:o.id,pos:xy(o),v,radius,height,risk:filtered,time:t,sense:visible?'sight':'sound'})
  }
  const threats=[]
  for(const [id,m] of memory){
    const age=t-m.time
    if(age>3){memory.delete(id);continue}
    const risk=m.risk*Math.exp(-age*1.25)
    if(risk>.01)threats.push({...m,pos:m.pos.clone().addScaledVector(m.v,Math.min(age,.45)),risk})
  }
  return threats.sort((a,b)=>b.risk-a.risk)
}

// Test multiple sight lines across the body. A narrow pole can provide
// partial protection but cannot certify that both shoulders are hidden.
export function protection(land,p,source,radius,height){
  const wind=source.direction!=null
  const dir=wind?heading(source.direction):p.clone().sub(xy(source)).normalize(),side=V(dir.y,-dir.x)
  let blocked=0
  for(const s of [-1,0,1])for(const level of [.54,.84]){
    const goal=place(land,p.clone().addScaledVector(side,s*radius*.62),height*level)
    const origin=wind?{x:goal.x-dir.x*height*2,y:goal.y,z:goal.z-dir.y*height*2}:source
    if(!land.visible(origin,goal))blocked++
  }
  return blocked/6
}
function distanceCost(path,start){
  return path.reduce((d,p,i)=>d+extent(p,path[i-1]??start),0)
}
function coverTargets(land,actor,where,source){
  const h=actor.height
  const candidates=land.solids.filter(o=>o.h>h*.55&&extent(o,where)<h*5+o.r)
    .sort((a,b)=>(extent(a,where)-a.r)-(extent(b,where)-b.r)).slice(0,22)
  const list=[]
  for(const solid of candidates){
    const axis=source.direction!=null?heading(source.direction):xy(solid).sub(xy(source)).normalize()
    for(const angle of [0,-.38,.38]){
      const dir=axis.clone().rotateAround(V(0,0),angle)
      const p=xy(solid).addScaledVector(dir,solid.r+actor.radius+.24)
      if(land.clearance(p.x,p.y)<actor.radius+.05)continue
      const blocked=protection(land,p,source,actor.radius,h)
      if(blocked)list.push({p,blocked})
    }
  }
  list.sort((a,b)=>b.blocked-a.blocked||a.p.distanceTo(xy(where))-b.p.distanceTo(xy(where)))
  return list.slice(0,8)
}
function pathClearance(land,actor,start,path){
  let worst=Infinity
  for(const [i,q] of path.entries()){
    const a=path[i-1]??start,n=Math.ceil(extent(q,a)/Math.max(.08,actor.radius*.6))
    for(let j=1;j<=n;j++){
      const x=a.x+(q.x-a.x)*j/n,z=a.z+(q.z-a.z)*j/n
      worst=Math.min(worst,land.clearance(x,z)-actor.radius)
      if(worst<-.005)return worst
    }
  }
  return worst
}

// Receding horizon, with a budget for path queries and hysteresis on the
// last feasible plan. Score actual reachable paths, not the requested marks.
export function agency(actor,land,query,rig,wind,log){
  const motor=locomotor(actor,rig,(site,foot)=>{
    const p=actor.body.translation(),x=p.x+site.x,z=p.z+site.y
    return land.clearance(x,z)>foot*.5&&Math.abs(land.height(x,z)-p.y)<rig.leg*.28
  }),body=motor.state,mem=new Map()
  const objective=actor.autonomy?.goal??'rest'
  const walking=Number(objective==='travel'),escape=Number(objective==='flee'),shelter=Number(objective==='hide')
  const bearing=land.bearing,along=heading(bearing)
  const direction=heading(actor.yaw).dot(along)>=0?1:-1
  const preferred=heading(actor.yaw).multiplyScalar(actor.autonomy?.variant==='backRun'?-1:1)
  let path=[],destination=null,current=null,planAt=0,lastRisk=0,turn=0,goalType=''
  let lastThreat,heldSource,covered=0
  let previousYaw=actor.yaw,turning=0
  // Remove tiny or passed navmesh corners only with an unobstructed sweep.
  function lookAhead(points,here){
    const horizon=actor.radius+body.velocity.length()*.35
    while(points.length>1&&extent(here,points[0])<horizon){
      if(pathClearance(land,actor,here,[points[1]])<.035)break
      points.shift()
    }
  }
  const step=(objects,world,t,dt)=>{
    const here=actor.body.translation(),p=xy(here),front=heading(actor.yaw).multiplyScalar(actor.autonomy?.variant==='backRun'?-1:1)
    turning=turning*Math.exp(-dt*(.28+body.velocity.length()/actor.height))+Math.abs(actor.yaw-previousYaw)
    previousYaw=actor.yaw
    const threats=observe(actor,objects,land,mem,t,dt)
    const nearby=objects.filter(o=>o.id!==actor.id&&o.radius&&extent(o,here)<actor.height*3&&
      land.visible(place(land,p,actor.height*.8),place(land,xy(o),(o.height??1)*.72)))
    const danger=1-threats.reduce((x,m)=>x*(1-m.risk),1)
    const priority=smoothstep(danger,.11,.63)
    const flee=Math.max(escape,priority)
    const lead=threats[0]
    if(lead&&priority>.04){
      if(lastThreat!==lead.id)log.push({type:'perceived',actor:actor.id,target:lead.id,sense:lead.sense,time:t})
      lastThreat=lead.id
      heldSource=place(land,lead.pos,lead.height*.8)
    }else if(!lead)lastThreat=undefined
    const source=heldSource??{direction:wind?.direction??Math.PI/2}
    const coverDemand=Math.max(shelter,priority*.8)
    const routeWeight=walking*(1-flee)
    const level=body.stability
    const stride=Math.max(1,actor.height*(1+level*.7))
    const alongPath=p.dot(along)+direction*stride
    const trail=V(...land.trailPoint(alongPath))
    const away=V(0,0)
    for(const m of threats)away.addScaledVector(p.clone().sub(m.pos).normalize(),m.risk)
    const imprinted=away.lengthSq()>.001?away.normalize():preferred
    const desired=trail.clone().sub(p).normalize().multiplyScalar(routeWeight)
      .addScaledVector(imprinted,flee).addScaledVector(front,.05)
    desired.normalize()
    const pace=actor.autonomy?.pace??body.walk
    const speed=Math.min(body.run,pace*(1-flee)+body.run*flee)
    const braking=body.velocity.lengthSq()/(2*Math.max(.35,body.acceleration))
    const reached=destination&&p.distanceTo(destination)<actor.radius*.65
    const need=walking+escape+shelter+priority
    const finding=shelter&&priority<.25
    while(path.length&&extent(here,path[0])<Math.max(.13,body.velocity.length()*dt*2))path.shift()
    if(t>=planAt||Math.abs(danger-lastRisk)>.23||(!path.length&&current==='move')){
      planAt=t+.23
      lastRisk=danger
      covered=coverDemand?protection(land,p,source,actor.radius,actor.height):0
      const choices=[]
      const safe=!lead||lead.pos.distanceTo(p)>lead.radius+actor.radius+actor.height*.65
      const hold=covered>=.83&&coverDemand>.3&&safe
      if(need>.015&&!hold){
        const length=Math.max(stride,braking+actor.height)
        if(destination&&(!reached||finding))choices.push({p:destination,retain:true})
        if(routeWeight)choices.push({p:trail})
        const angles=[0,.48,-.48,.95,-.95,1.5,-1.5,2.15,-2.15,Math.PI]
        for(const a of angles)choices.push({p:p.clone().addScaledVector(desired.clone().rotateAround(V(0,0),a),length)})
        if(coverDemand>.1)choices.push(...coverTargets(land,actor,here,source))
      }
      let best
      for(const c of choices){
        const points=route(query,land,actor,place(land,c.p),true)
        if(!points.length)continue
        lookAhead(points,here)
        const end=xy(points.at(-1)),delta=end.clone().sub(p),advance=delta.length()
        if(advance<.1||end.distanceTo(c.p)>.46)continue
        const gap=pathClearance(land,actor,here,points)
        if(gap<-.005)continue
        // Include nearby bodies even when their approach is harmless.
        // Static navigation has no knowledge of other moving actors.
        let blockage=0
        for(const o of nearby){
          let from=p
          for(const q of points){
            const segment=xy(q).sub(from)
            const u=xy(o).sub(from).dot(segment)/Math.max(1e-8,segment.lengthSq())
            const gap=from.clone().addScaledVector(segment,clamp(u,0,1)).distanceTo(xy(o))-actor.radius-o.radius
            blockage=Math.max(blockage,Math.max(0,.32-gap))
            from=xy(q)
          }
        }
        const len=distanceCost(points,here)
        const first=xy(points[0]).sub(p).normalize(),bend=Math.acos(clamp(first.dot(front),-1,1))
        const entry=bend/Math.max(.6,body.turnRate)
        const climb=Math.max(0,land.height(end.x,end.y)-here.y)
        const time=len/Math.max(speed,.25)+entry
        const shield=coverDemand>.1?protection(land,end,source,actor.radius,actor.height):0
        let safety=0
        for(const threat of threats){
          const forecast=threat.pos.clone().addScaledVector(threat.v,Math.min(time,.65))
          // Compare gains over the same horizon. A distant tree should
          // not keep winning just because it is farther than a nearby wall.
          const gain=Math.min(stride,end.distanceTo(forecast)-p.distanceTo(forecast))
          let from=p,near=p.distanceTo(threat.pos)
          for(const q of points){
            const segment=xy(q).sub(from)
            const u=threat.pos.clone().sub(from).dot(segment)/Math.max(1e-8,segment.lengthSq())
            near=Math.min(near,from.clone().addScaledVector(segment,clamp(u,0,1)).distanceTo(threat.pos))
            from=xy(q)
          }
          safety+=threat.risk*(gain-2*Math.max(0,p.distanceTo(threat.pos)-near))
        }
        const progress=Math.min(stride,delta.dot(desired))
        const track=walking*(1-flee)*end.distanceTo(trail)
        const cost=blockage*actor.height*6+turning*bend*.72+.32*len+.75*entry+bend*braking+.7*climb+.12/(.12+Math.max(gap,0))
        const score=progress*Math.max(flee,routeWeight)+safety*1.6+shield*coverDemand*actor.height*4.5/(1+time*.4)
          -Math.max(0,len-stride)*.46
          -track-cost+(c.retain?.68:0)
        const shelterRank=finding?Math.round(shield*6):0
        if(!best||shelterRank>best.shelterRank||shelterRank===best.shelterRank&&score>best.score)
          best={score,points,end,shield,shelterRank}
      }
      const partial=finding&&safe&&!hold&&covered>0&&covered>=(best?.shield??0)
      if(partial)best=null
      path=best?.points??[]
      destination=best?.end??null
      current=best?'move':'hold'
      let next='rest'
      if(hold)next='covered'
      else if(partial)next='partial-cover'
      else if(need>.015){
        if(!best)next='blocked'
        else if(best.shield>.5&&coverDemand>.25)next='seeking-cover'
        else if(flee>.27)next='escaping'
        else next=shelter?'searching':walking?'travelling':'alert'
      }
      if(next!==goalType){
        log.push({type:'decision',actor:actor.id,state:next,time:t,risk:danger,protection:covered,goal:destination?.toArray(),alternatives:choices.length})
        goalType=next
      }
    }
    const target=V(0,0)
    if(path.length){
      lookAhead(path,here)
      const dir=xy(path[0]).sub(p)
      const dist=distanceCost(path,here)
      const terminal=coverDemand>.1&&protection(land,destination,source,actor.radius,actor.height)>.5
      const stop=terminal?Math.sqrt(2*Math.max(.2,body.acceleration)*Math.max(0,dist-.04)):Infinity
      const traction=clamp((world.friction??.8)/.65,.15,1)
      const terrain=clamp(1-.8*land.depth-.8*Math.max(0,path[0].y-here.y)/Math.max(.25,dir.length()),.52,1)
      const bend=path.length>1?1-clamp(dir.clone().normalize().dot(xy(path[1]).sub(xy(path[0])).normalize()),-1,1):0
      const corner=bend>.02?Math.sqrt(Math.max(.2,body.acceleration)*(2*Math.max(0,dir.length()-actor.radius)+actor.radius/bend)):Infinity
      target.copy(dir).normalize().multiplyScalar(Math.min(corner,stop,speed*terrain*Math.sqrt(traction)))
    }
    const v=motor.command(target,world,dt)
    const side=lead?.pos.clone().sub(p)
    const aim=side?Math.atan2(side.x,side.y)-actor.yaw:0
    const bearingToSource=Math.atan2(Math.sin(aim),Math.cos(aim))
    const angle=Math.abs(bearingToSource)>2.8&&Math.abs(turn)>.2?Math.sign(turn):clamp(bearingToSource,-1,1)
    turn+=clamp(angle*priority-turn,-3*dt,3*dt)
    actor.headYaw=turn
    actor.mode=goalType
    return v
  }
  return {step,feedback:motor.feedback,state:body}
}
