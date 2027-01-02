// Distances are metres and angles radians. Never compare across cuts.
export const limits=Object.freeze({
  rootMismatch:.025,headTravel:.105,headTurn:Math.PI/6,armTurn:Math.PI/4,elbowTravel:.15,wristTravel:.18,
  footSwitch:.085,hipSwitch:.03,plantedSlip:.035,miss:.05,packTravel:.16
})
export function motionAudit(samples,fps=30){
  const peaks={},errors=[],holds=[]
  let still=0
  for(const [i,f] of samples.entries()){
    const prev=samples[i-1]
    const check=(name,value,joint)=>{
      if(!Number.isFinite(value))throw Error('Non-finite joint '+joint+' at '+i)
      if(!peaks[name]||value>peaks[name].value)peaks[name]={value,frame:i,joint}
      if(value>limits[name])errors.push({frame:i,joint,name,value,limit:limits[name]})
    }
    if(f.speed<.05)still++
    if(still&&(f.speed>=.05||i===samples.length-1)){
      const end=i+Number(f.speed<.05)
      if(still>=fps*.5)holds.push({start:end-still,end,seconds:still/fps})
      still=0
    }
    const transport=f.root&&prev?.root?f.root.map((x,j)=>x-prev.root[j]):[0,0,0]
    if(f.root&&prev?.root){
      // Check transport independently. Keep all stance tests in world space.
      const expected=(f.speed+prev.speed)/(2*fps)
      check('rootMismatch',Math.abs(Math.hypot(transport[0],transport[2])-expected),'root')
    }
    for(const a of f.contacts??[])if(a.weight>=.95)check('miss',a.error,a.kind)
    for(const [name,j] of Object.entries(f.joints)){
      if(!j.every(Number.isFinite))throw Error('Non-finite '+name+' at '+i)
      if(!prev)continue
      const p=prev.joints[name]
      const delta=Math.hypot(j[0]-p[0]-transport[0],j[1]-p[1]-transport[1],j[2]-p[2]-transport[2])
      const turn=2*Math.acos(Math.min(1,Math.abs(j[3]*p[3]+j[4]*p[4]+j[5]*p[5]+j[6]*p[6])))
      const rate=fps/30
      if(name==='Head'){check('headTravel',delta*rate,name);check('headTurn',turn*rate,name)}
      if(name==='pack')check('packTravel',delta*rate,name)
      if(/(Arm|Hand)$/.test(name))check('armTurn',turn*rate,name)
      if(name.endsWith('Hand'))check('wristTravel',delta*rate,name)
      if(name.endsWith('ForeArm'))check('elbowTravel',delta*rate,name)
      if(name==='Hips'&&prev.snow!==f.snow)check('hipSwitch',Math.abs(j[1]-p[1])*rate,name)
      if(name.endsWith('Foot')){
        if(prev.snow!==f.snow)check('footSwitch',Math.hypot(j[0]-p[0],j[1]-p[1],j[2]-p[2])*rate,name)
        const k=Number(name.startsWith('Right'))
        if(f.loaded?.[k]&&prev.loaded?.[k])check('plantedSlip',Math.hypot(j[0]-p[0],j[2]-p[2])*rate,name)
      }
    }
  }
  return {frames:samples.length,peaks,holds,errors}
}
export function requireMotion(id,report){
  if(report.errors.length){
    const e=report.errors[0]
    throw Error('Motion audit '+id+' failed '+report.errors.length+' checks. '+e.name+' '+e.joint+' frame '+e.frame+' '+e.value.toFixed(4)+' > '+e.limit.toFixed(4))
  }
}
