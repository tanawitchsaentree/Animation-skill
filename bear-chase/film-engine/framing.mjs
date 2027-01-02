import {cutView} from './take.mjs'
import {PerspectiveCamera,Vector3} from "three"
export function planReview(shot, sim) {
  sim=cutView(sim)
  const plan = shot.review
  if (!plan || !Array.isArray(plan.mustSee) || !plan.mustSee.length ||
      plan.mustSee.some(s => typeof s !== 'string' || !s.trim()) ||
      !['blocking','environment'].includes(plan.type) ||
      (shot.rapids && plan.type !== 'environment'))
    throw Error('Declare review.type (environment for rapids or blocking) and review.mustSee observations')
  const {stillAt,proofAt} = plan
  const frame = t => Math.floor(t*sim.fps)
  const total = sim.frames.length
  if (![stillAt, proofAt].every(t => Number.isFinite(t) && t>=0 && frame(t)<total))
    throw Error('review.stillAt and proofAt must be seconds inside the shot')
  const count = Math.min(total, sim.fps*2)
  const start = frame(proofAt)
  if (start+count>total) throw Error('Move proofAt earlier to fit a two-second proof')
  const {position,target,width,height,fov}=shot.camera
  const camera=new PerspectiveCamera(fov??36,width/height,.05,500)
  camera.position.fromArray(position)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  const people = shot.actors.filter(a=>a.framing==='miniature-human' ||
    (plan.type==='environment' && a.asset==='camper'))
  if(people.length && shot.forest?.views)throw Error('Use the locked scene camera for the miniature trail')
  for(const actor of people){
    for(const [i,frame] of sim.frames.entries()){
      const foot=new Vector3().fromArray(frame[actor.id].position)
      const head=foot.clone()
      head.y+=actor.height
      const ratio=(head.project(camera).y-foot.project(camera).y)/2
      if(!(ratio>=.058 && ratio<=.07))
        throw Error(actor.id+' standing height '+(100*ratio).toFixed(2)+'% at frame '+i+' outside miniature distance (5.8–7% of frame height)')
    }
  }
  const samples=[frame(stillAt),...Array.from({length:count},(_,i)=>start+i)]
  for(const actor of shot.actors){
    for(const i of samples){
      const point=new Vector3().fromArray(sim.frames[i][actor.id].position)
      point.y+=actor.height/2
      point.project(camera)
      if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))>1)
        throw Error(actor.id+' center outside review camera at frame '+i)
    }
  }
  const contacts=sim.events.filter(event=>event.type==='contact')
  if(contacts.length && !contacts.some(({time})=>time>=start/sim.fps && time<(start+count)/sim.fps))
    throw Error('Review proof must include contact')
  const look = ['framingAndScale','lightAndDepth','materialsAndShadows']
  if (plan.type==='environment') look.push('terrainAndDistantVegetation')
  const motion = ['gazeAndWeight','contactAndContinuity']
  if (shot.rapids) {
    look.push('riverbedAndReflections')
    motion.push('currentAndFoam','sprayOriginAndLanding')
  }
  return {mustSee:plan.mustSee, look, motion, still:frame(stillAt), start, count}
}
