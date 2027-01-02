// A stimulus can draw attention without taking ownership of locomotion.
// Resolve sources against the simulated world, not a specific episode.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const xyz=(pos,h)=>({x:pos[0],y:pos[1]+h,z:pos[2]})
export function attention(shot,frames,land,events,fps=30,cut){
  const cast=new Map(shot.actors.map(actor=>[actor.id,actor]))
  for(const actor of shot.actors){
    if(!actor.attention)continue
    const {id,height}=actor
    const stimuli=structuredClone(actor.stimuli??[])
    for(const other of shot.actors)if(!actor.autonomy&&other.react&&other.id!==id&&!stimuli.some(s=>s.source===other.id))
      stimuli.push({kind:'sight',source:other.id})
    for(const e of stimuli){
      if(!['sound','sight'].includes(e.kind))throw Error('Unknown stimulus '+e.kind)
      if(e.source&&!cast.has(e.source))throw Error('Missing event source '+e.source)
      if(e.position&&(!Array.isArray(e.position)||e.position.length!==2||!e.position.every(Number.isFinite)))throw Error('Event location must be [x,z]')
      if(e.side&&!['left','right'].includes(e.side))throw Error('Unknown event side')
      if(!e.source&&!e.position&&!e.side)throw Error('Supply event source, position or side')
      if(e.progress!==undefined&&(!(e.progress>=0&&e.progress<=1)||!Number.isFinite(e.progress)))throw Error('Invalid event progress')
      if(e.range!==undefined&&!(Number.isFinite(e.range)&&e.range>0))throw Error('Invalid event range')
      if(e.at!==undefined&&!(Number.isFinite(e.at)&&e.at>=0))throw Error('Invalid event time')
    }
    const samples=frames.map(f=>f[id])
    const from=cut?.start??0,to=cut?.end??samples.length
    let travel=0
    const distance=samples.map((s,i)=>{
      if(i>=from&&i<to)travel+=s.speed/fps
      return travel
    })
    let yaw=0,pitch=0,active=null
    const locks=new Set()
    for(const [i,state] of samples.entries()){
      const eye=xyz(state.position,height*.86),t=i/fps
      const progress=travel>0?distance[i]/travel:(i-from)/Math.max(1,to-from-1)
      const locate=e=>{
        if(e.source)return xyz(frames[i][e.source].position,cast.get(e.source).height*.8)
        if(e.position){
          const [x,z]=e.position
          return {x,z,y:land.height(x,z)+height*.64}
        }
        const bearing=state.yaw+(e.side==='left'?1:-1)*Math.PI/2
        return {x:eye.x+height*Math.sin(bearing),y:eye.y,z:eye.z+height*Math.cos(bearing)}
      }
      for(const [index,e] of stimuli.entries()){
        if(locks.has(index))continue
        const onCue=e.at!=null?(i-from)/fps>=e.at:progress>=(e.progress??(e.source||e.position?0:.5))
        if(!onCue)continue
        const target=locate(e)
        const dx=target.x-eye.x,dz=target.z-eye.z,dist=Math.hypot(dx,dz)
        if(dist>(e.range??height*(e.kind==='sound'?6:3)))continue
        if(e.kind==='sight'&&(Math.abs(wrap(Math.atan2(dx,dz)-state.yaw))>1.65||!land.visible(eye,target)))continue
        locks.add(index)
        const score=(e.kind==='sound'?1.5:1)/(1+dist/height)
        if(active&&t<active.until&&score<active.score)continue
        active={score,target,source:e.source,until:t+.55+score}
        events.push({type:'noticed',actor:id,target:e.source??e.kind,sense:e.kind,time:t,position:target})
      }
      let aim=0,tilt=0
      if(active&&t<active.until&&!state.gesture){
        const q=active.source?locate(active):active.target
        const dx=q.x-eye.x,dz=q.z-eye.z
        aim=clamp(wrap(Math.atan2(dx,dz)-state.yaw),-1.08,1.08)
        tilt=clamp(Math.atan2(eye.y-q.y,Math.hypot(dx,dz)),-.4,.4)
      }
      // Rate-limited tracking, independent of the route and stride clock.
      const alpha=1-Math.exp(-8/fps)
      yaw+=clamp((aim-yaw)*alpha,-3.4/fps,3.4/fps)
      pitch+=(tilt-pitch)*alpha
      state.headYaw=clamp((state.headYaw??0)+yaw,-1.22,1.22)
      state.headPitch=clamp((state.headPitch??0)+pitch,-.53,.53)
    }
  }
  events.sort((a,b)=>a.time-b.time)
}
