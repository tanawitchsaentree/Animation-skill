export {planReview} from './framing.mjs'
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
  const sources = ['film.mjs','review.mjs','framing.mjs','director.mjs','simulator.mjs','package-lock.json',
    '../package-lock.json', ...references]
  return hash(JSON.stringify([hash(html), plan, await Promise.all(
    sources.map(file => digest(path.join(home,file))))]))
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
