import {PerspectiveCamera,Vector3} from "three"
import {createHash} from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const home = path.dirname(fileURLToPath(import.meta.url))
const hash = data => createHash('sha256').update(data).digest('hex')
const digest = async file => hash(await fs.readFile(file))
const refs = '../../docs/miniature/references/'
export const references = [refs+'camera-distance.png',refs+'frog-lake-v4.jpg', refs+'rapids-look-target.jpg']

// Include actual browser bundle and simulation output, including the bound clips.
export async function fingerprint(html, plan) {
  const sources = ['film.mjs','review.mjs','simulator.mjs','package-lock.json',
    '../package-lock.json', ...references]
  return hash(JSON.stringify([hash(html), plan, await Promise.all(
    sources.map(file => digest(path.join(home,file))))]))
}

export function planReview(shot, sim) {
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

export function reviewGate(dir, key, plan) {
  const file = stage => path.join(dir, stage==='look'?'still.png':'proof.mp4')
  const report = stage => path.join(dir, stage+'.json')
  const checks = stage => [...plan[stage], ...plan.mustSee.map(s=>'mustSee: '+s)]
  async function receipt(stage) {
    return {key, media:await digest(file(stage)),
      ...(stage==='motion'?{look:await digest(report('look'))}:{})}
  }
  async function record(stage) {
    const form = {...await receipt(stage), decision:'pending',
      observations:Object.fromEntries(checks(stage).map(name=>[name,'']))}
    await fs.writeFile(report(stage),JSON.stringify(form,null,2)+'\n')
    console.error('Inspect',file(stage),'then fill',report(stage))
  }
  async function verify(stage) {
    const retry = stage==='look'?'still':'proof'
    let form, expected
    try {
      form = JSON.parse(await fs.readFile(report(stage),'utf8'))
      expected = await receipt(stage)
    } catch (error) {
      throw Error('Missing or invalid '+stage+' review. Run film '+retry+' first. '+error.message)
    }
    if (Object.entries(expected).some(([k,v])=>form[k]!==v))
      throw Error('Stale '+stage+' review. Regenerate '+retry+' and inspect again.')
    const notes = checks(stage).map(name=>form.observations?.[name]?.trim?.())
    if (form.decision!=='pass' || notes.some(note=>!note || /^(ok|pass|yes|todo|pending|n\/a|ผ่าน)$/i.test(note))
        || new Set(notes).size!==notes.length)
      throw Error('Review pending. Inspect '+file(stage)+' and write distinct concrete observations in '+report(stage))
  }
  return {file,record,verify}
}
