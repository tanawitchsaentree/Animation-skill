// Draw after the environment pass so the ink stays the same size at any depth.
export function gestureInk(ctx,actors,project,cues,t,w){
 for(const cue of cues??[]){
   const u=(t-cue.at)/cue.duration
   if(u<0||u>=1)continue
   const joint=actors.get(cue.actor).pivot.getObjectByName(cue.bone)
   const [x,y]=project(joint.getWorldPosition(joint.position.clone()))
   const ease=a=>a*a*(3-2*a)
   const enter=ease(Math.min(1,u/.235)),exit=ease(Math.max(0,(u-.72)/.28))
   const pop=u<.235?1.075*enter:u<.4?1.075-.075*ease((u-.235)/.165):1
   const unit=w/720,size=unit*pop*(1-.17*exit)
   ctx.save()
   ctx.translate(x+unit*cue.offset[0],y+unit*(cue.offset[1]+4*(1-enter)-4*exit))
   ctx.scale(size,size);ctx.rotate(cue.tilt||0);ctx.globalAlpha=enter*(1-exit)
   ctx.lineCap='round';ctx.lineJoin='round'
   ctx.beginPath()
   if(cue.kind==='question'){
     ctx.moveTo(-7,-7);ctx.bezierCurveTo(-6,-17,9,-16,7,-6)
     ctx.bezierCurveTo(6,-1,0,-2,0,4);ctx.moveTo(0,11);ctx.lineTo(0,11.7)
   }else if(cue.kind==='alert'){
     ctx.moveTo(-7,3);ctx.lineTo(-13,-5)
     ctx.moveTo(0,0);ctx.lineTo(0,-13)
     ctx.moveTo(7,3);ctx.lineTo(13,-6)
   }else{
     for(const r of [9,16]){
       ctx.moveTo(r*.7648,-r*.6442);ctx.arc(0,0,r,-.7,.7)
     }
   }
   ctx.lineWidth=6.4;ctx.strokeStyle='rgba(26,32,24,.74)';ctx.stroke()
   ctx.lineWidth=3.6;ctx.strokeStyle=cue.color??'#ffdf86';ctx.stroke()
   ctx.restore()
 }
}
