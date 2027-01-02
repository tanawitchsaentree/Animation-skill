// Edit points are half-open frame ranges in one simulated take. All cues,
// footsteps and cloth motion continue on the original clock across cuts.
export function planCut(frames,edit,fps=30){
  let start=edit?.in??0,end=edit?.out??frames.length
  if(edit?.follow){
    const speeds=frames.map(f=>f[edit.follow]?.speed)
    if(!speeds.every(Number.isFinite))throw Error('Unknown moving actor '+edit.follow)
    const threshold=Math.max(.3,.72*Math.max(...speeds)),moving=v=>v>=threshold
    start=edit.in??speeds.findIndex(moving)
    end=edit.out??(speeds.findLastIndex(moving)+1)
    if(start<0||!moving(speeds[start])||!moving(speeds[end-1]))
      throw Error('Cannot cut mid-stride. Check the route and handles')
    if(edit.frames!=null){
      if(!Number.isInteger(edit.frames)||edit.frames<1||edit.frames>end-start)
        throw Error('Trail too short for edit duration')
      start+=Math.floor((end-start-edit.frames)/2)
      end=start+edit.frames
    }
    if(speeds.slice(start,end).some(v=>v<.05))throw Error('Unmotivated stop in continuous walk')
  }
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||start>=end||end>frames.length)
    throw Error('Invalid edit range. Use frame numbers [in, out) inside the take')
  const check=(id,i)=>{
    const s=frames[i][id]
    if(!s||!Number.isFinite(s.speed)||s.speed<.3)
      throw Error('Expected movement at edit for '+id+' frame '+i+'; extend the approach or exit')
  }
  for(const id of edit?.movingIn??[])check(id,start)
  for(const id of edit?.movingOut??[])check(id,end-1)
  return {start,end,count:end-start,seconds:(end-start)/fps}
}
export function cutView(sim){
  if(!sim.cut)return sim
  const {start,end}=sim.cut
  return {...sim,frames:sim.frames.slice(start,end),events:sim.events
    .filter(e=>e.time>=start/sim.fps&&e.time<end/sim.fps)
    .map(e=>({...e,time:e.time-start/sim.fps}))}
}
// Split an already solved take, retaining the actual support state instead
// of restarting a walk for every camera. Use these samples for sound as well.
export function stepsInCut(sim,id,cut=sim.cut??planCut(sim.frames),poses){
  const steps=[]
  for(let i=cut.start;i<cut.end;i++){
    const cur=sim.frames[i][id],prev=sim.frames[i-1]?.[id]
    const loaded=cur.loaded??poses?.[i]?.contact
    loaded?.forEach((on,side)=>{
      if(on&&!(prev?.loaded??poses?.[i-1]?.contact)?.[side]){
        const position=poses?.[i]?.joints[side?'RightFoot':'LeftFoot'].slice(0,3)??cur.feet[side]
        steps.push({side,frame:i-cut.start,time:(i-cut.start)/sim.fps,position})
      }
    })
  }
  return steps
}
