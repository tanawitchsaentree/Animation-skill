import {measureBody} from './locomotor.mjs'
import {inspectCamper,managed} from './camper-motion.mjs'
import {requireMotion} from './motion-audit.mjs'
import {habitat} from './habitat.mjs'
import {cutView,stepsInCut} from './take.mjs'
import {findContinuity,checkContinuity} from './continuity.mjs'
import {seasonFor} from './seasons.mjs'
import {measureSoles} from './snow-gait.mjs'
import {decodeProp} from './project-props.mjs'
import {direct} from './director.mjs'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {fingerprint,planReview,reviewGate} from './review.mjs'
import {spawn,spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer} from 'three'
import {chromium} from 'playwright'
import {simulate} from './simulator.mjs'
import {resolveClip} from './animation.mjs'
const home=path.dirname(fileURLToPath(import.meta.url))
const [command,input,arg]=process.argv.slice(2)
const season=['check','still'].includes(command)&&arg?.startsWith('--season=')?arg.slice(9):undefined
const output=season===undefined?arg:undefined
if(!['check','preview','still','proof','render','studio'].includes(command)||!input||
   (['preview','render','studio'].includes(command)?!output:!!output))
  throw Error('Usage: film check|still scene.json [--season=winter] | proof scene.json | studio|preview scene.json film.html | render scene.json film.mp4')
if(output && path.extname(output)!==(command!=='render'?'.html':'.mp4'))throw Error('Expected .html preview or .mp4 render')
const readJson=async p=>JSON.parse(await fs.readFile(p,'utf8'))
const source=await readJson(input)
const shot=direct(source)
seasonFor(shot,season)
const regPath=shot.library?path.resolve(path.dirname(input),shot.library):path.join(home,'library.json')
const registry=await readJson(regPath), library={}
checkContinuity(await findContinuity(input),shot,registry)
const local=new Map()
for(const [id,asset] of Object.entries(shot.localProps??{})){
  if(Object.hasOwn(registry,id))throw Error('Duplicate local asset '+id)
  const model=id+'.glb'
  local.set(model,Buffer.from(await decodeProp(id,asset)))
  registry[id]={kind:'prop',model,sha256:asset.sha256}
}
delete shot.localProps
const readAsset=p=>local.get(p)??fs.readFile(path.resolve(path.dirname(regPath),p))
const sha=b=>createHash('sha256').update(b).digest('hex')
const finiteVector=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(Number.isFinite)
const sceneryAssets=[]
globalThis.ProgressEvent??=class{}
const requiredSystems=['recast-navigation','rapier-physics','three-renderer','animation-mixer','json-director']
const problems=[]
const requireValue=(ok,message)=>{if(!ok)problems.push(message)}
requireValue(Array.isArray(shot.systems),'Scene must declare systems: '+requiredSystems.join(', '))
for(const name of requiredSystems)requireValue(shot.systems?.includes(name),'Missing required system: '+name)
requireValue(Number.isFinite(shot.duration)&&shot.duration>0,'duration must be a positive number')
requireValue(Array.isArray(shot.actors)&&shot.actors.length>0,'Scene needs at least one actor')
requireValue(Array.isArray(shot.stage)&&shot.stage.length>0,'Scene needs solid stage geometry')
requireValue(shot.camera&&Number.isFinite(shot.camera.width)&&shot.camera.width>0&&Number.isFinite(shot.camera.height)&&shot.camera.height>0,'camera width and height must be positive numbers')
const camera=shot.camera
requireValue(finiteVector(camera?.position,3)&&finiteVector(camera?.target,3)&&camera.position.some((v,i)=>v!==camera.target[i]),'Camera requires distinct position and target')
requireValue([camera?.width,camera?.height].every(v=>Number.isInteger(v)&&v%2===0)&&camera.width*16===camera.height*9,'Use even native 9:16 dimensions')
requireValue(camera?.fov===undefined||(Number.isFinite(camera.fov)&&camera.fov>0&&camera.fov<180),'Invalid field of view')
requireValue(Array.isArray(shot.cues),'Declare cues, using [] for a static shot')
const bindings=shot.review?.bindings??{}
const ids=new Set()
for(const entity of [...(shot.actors??[]),...(shot.props??[])]){
  requireValue(typeof entity.id==='string'&&entity.id.length>0,'Every actor/prop needs a non-empty id')
  if(ids.has(entity.id))problems.push('Duplicate actor/prop id: '+entity.id)
  ids.add(entity.id)
  requireValue(Object.hasOwn(bindings,entity.id)&&bindings[entity.id]===entity.asset,'Asset does not match review.bindings for '+entity.id)
  requireValue(typeof entity.asset==='string'&&!!registry[entity.asset],'Missing library asset for '+entity.id+': '+entity.asset)
  requireValue(Array.isArray(entity.position)&&entity.position.length===3&&entity.position.every(Number.isFinite),'Invalid position for '+entity.id)
  if(shot.actors?.includes(entity)){
    requireValue(Number.isFinite(entity.height)&&entity.height>0,'Invalid height for actor '+entity.id)
    requireValue(Number.isFinite(entity.radius)&&entity.radius>0&&entity.radius<entity.height/2,'Invalid collision radius for actor '+entity.id)
    requireValue(typeof entity.initial==='string'&&entity.initial.length>0,'Actor '+entity.id+' needs an initial clip')
    if(entity.gaze)requireValue(typeof entity.gaze.bone==='string'&&Number.isFinite(entity.gaze.pitch)&&Number.isFinite(entity.gaze.sweep??0),'Invalid gaze for '+entity.id)
  }
}
for(const id of Object.keys(bindings))requireValue(ids.has(id),'Missing planned actor or prop '+id)
for(const [i,box] of (shot.stage??[]).entries())requireValue(Array.isArray(box.center)&&box.center.length===3&&box.center.every(Number.isFinite)&&Array.isArray(box.size)&&box.size.length===3&&box.size.every(x=>Number.isFinite(x)&&x>0),'Invalid stage box '+i)
if(shot.rapids){
  const {speed,seed,rocks,vegetation,fill}=shot.rapids
  requireValue(Number.isFinite(speed)&&speed>0&&Number.isInteger(seed),'Rapids need a positive speed and an integer seed')
  requireValue(Array.isArray(rocks)&&rocks.length>0&&rocks.length<=24&&rocks.every(rock=>finiteVector(rock,6)&&rock.slice(3).every(size=>size>0)),'Rapids need 1 to 24 rocks with finite positions and positive sizes')
  if(fill)requireValue(finiteVector(fill.position,3)&&finiteVector(fill.target,3)&&Number.isFinite(fill.intensity)&&fill.intensity>=0,'Invalid rapids fill light')
  if(vegetation){
    requireValue(Array.isArray(vegetation.pines)&&vegetation.pines.length>0,'Rapids vegetation needs pine assets')
    if(Array.isArray(vegetation.pines))sceneryAssets.push(...vegetation.pines)
    for(const asset of [vegetation.fern,vegetation.shrub])if(asset!==undefined)sceneryAssets.push(asset)
    for(const id of sceneryAssets)requireValue(typeof id==='string'&&registry[id]?.kind==='prop','Missing rapids prop asset: '+id)
  }
}
for(const [i,cue] of (shot.cues??[]).entries()){
  requireValue(!!cue.actor&&shot.actors?.some(actor=>actor.id===cue.actor),'Cue '+i+' references unknown actor '+cue.actor)
  if(cue.onContact)requireValue(shot.actors?.some(actor=>actor.id===cue.onContact),'Cue '+i+' references unknown contact actor '+cue.onContact)
  requireValue(['move','play','stop'].includes(cue.do),'Cue '+i+' has unknown action '+cue.do)
  if(cue.do==='move')requireValue(Array.isArray(cue.to)&&cue.to.length===3&&cue.to.every(Number.isFinite),'Cue '+i+' has invalid destination')
}
if(problems.length)throw Error('Scene preflight failed:\n - '+problems.join('\n - '))
const models=new Map(),inputs={},soles={}
for(const entity of [...shot.actors,...(shot.props??[]),...sceneryAssets.map(asset=>({id:asset,asset}))]){
  const asset=registry[entity.asset]
  if(!asset)throw Error('Missing library asset for '+entity.id+': '+entity.asset)
  const expectedKind=shot.actors.includes(entity)?'actor':'prop'
  if(asset.kind!==expectedKind)throw Error('Wrong asset kind for '+entity.id+': expected '+expectedKind+', got '+(asset.kind??'unregistered'))
  if(library[entity.asset]){
    if(entity.gaze&&!library[entity.asset].boneNames.includes(entity.gaze.bone))throw Error('Missing gaze bone '+entity.gaze.bone+' for '+entity.id)
    continue
  }
  const bytes=await readAsset(asset.model)
  inputs[asset.model]=sha(bytes)
  if(!asset.sha256||asset.sha256!==inputs[asset.model])throw Error('Wrong asset or changed library file for '+entity.id+' ('+entity.asset+'): expected '+(asset.sha256??'a pinned SHA-256')+', got '+inputs[asset.model])
  const jsonSize=bytes.readUInt32LE(12), gltf=JSON.parse(bytes.subarray(20,20+jsonSize))
  // Use the original scene graph and skin for binding checks. Images are rendered by the viewer.
  delete gltf.images;delete gltf.textures;delete gltf.materials
  for(const mesh of gltf.meshes)for(const primitive of mesh.primitives)delete primitive.material
  gltf.buffers[0].uri='data:application/octet-stream;base64,'+bytes.subarray(28+jsonSize).toString('base64')
  const model=await new GLTFLoader().parseAsync(JSON.stringify(gltf),'')
  models.set(entity.asset,model)
  const boneNames=[]
  model.scene.traverse(node=>{if(node.isBone)boneNames.push(node.name)})
  if(entity.gaze&&!boneNames.includes(entity.gaze.bone))throw Error('Missing gaze bone '+entity.gaze.bone+' for '+entity.id)
  const clips={},mixer=new AnimationMixer(model.scene)
  for(const [name,spec] of Object.entries(asset.clips??{})){
    let external
    if(spec.path){
      const raw=await readAsset(spec.path)
      inputs[spec.path]=sha(raw)
      if(spec.clipSha256!==inputs[spec.path])throw Error('External clip hash mismatch for '+name)
      external=JSON.parse(raw)
    }
    if(spec.source){
      const source=await readAsset(spec.source)
      inputs[spec.source]=sha(source)
      if(!spec.sourceSha256||spec.sourceSha256!==inputs[spec.source]||spec.clipSha256!==inputs[spec.path])throw Error('Retarget binding changed for '+name+'; rebuild the motion and update its registry hashes')
    }
    const clip=resolveClip(model,spec,external)
    mixer.clipAction(clip).play();mixer.update(clip.duration*.37);mixer.stopAllAction()
    if(entity.asset==='camper'&&(['walk','run'].includes(name)||spec.mode)){
      soles[name]=measureSoles(model.scene,clip,spec.mode==='transition')
      if(spec.mode==='transition'){
        soles.transitions??={}
        soles.transitions[name]={seconds:clip.duration,trajectory:external.trajectory}
      }
    }
    clips[name]={...spec,external,duration:clip.duration}
    if(entity.asset==='camper'&&name==='run'){
      soles.body=measureBody(model.scene,soles.run)
      clips[name].metres=soles.body.stride
    }
  }
  library[entity.asset]={clips,boneNames,bytes:command==='check'?undefined:bytes.toString('base64')}
}
for(const actor of shot.actors){
  const clips=library[actor.asset].clips
  for(const action of [actor.initial,...shot.cues.filter(c=>c.actor===actor.id&&c.clip).map(c=>c.clip)]){
    if(!clips[action])throw Error('Missing clip '+action+' for '+actor.id)
  }
  actor.strides=Object.fromEntries(Object.entries(clips).filter(([,c])=>c.metres).map(([name,c])=>[name,{metres:c.metres*(actor.scale??1),seconds:c.duration}]))
}
const sim=await simulate(shot,soles)
const bodies={},footsteps={}
let land
for(const a of shot.actors)if(managed(shot,a)){
  const plan=inspectCamper(shot,a,sim,land??=habitat(shot.forest),models,library)
  bodies[a.id]=plan.audit
  footsteps[a.id]=stepsInCut(sim,a.id,sim.cut,plan.samples)
  if(command==='check'&&process.env.FILM_MOTION_REPORT){
    await fs.writeFile(process.env.FILM_MOTION_REPORT,JSON.stringify({id:a.id,audit:plan.audit,samples:plan.samples}))
  }
  requireMotion(a.id,plan.audit)
}
if(sim.snow&&command==='check'){
  if(sim.snow.arrival===null&&shot.cues.some(c=>c.do==='move'))throw Error('Snow traversal did not reach the planned stop')
  const {measureSnow}=await import('./snow-bench.mjs')
  console.log('Snow CPU benchmark (no rendering)',measureSnow(sim.snow))
}
const visible=cutView(sim)
const plan=planReview(shot,sim)
for(const expected of shot.expect??[]){
  const event=visible.events.find(e=>e.type===expected.type&&(!expected.actors||expected.actors.every(id=>e.pair?.includes(id)||e.actor===id)))
  if(!event)throw Error('Expected event not observed: '+JSON.stringify(expected))
  if(expected.time!==undefined&&Math.abs(event.time-expected.time)>(expected.tolerance??.1))throw Error('Event time mismatch: expected '+expected.time+'s ± '+(expected.tolerance??.1)+'s, got '+event.time.toFixed(3)+'s')
}
console.log(JSON.stringify({status:'technical preflight passed',plan,systems:requiredSystems,scene:input,rig:soles.body,audit:sim.audit,bodies,frames:visible.frames.length,fps:sim.fps,cut:sim.cut,footsteps,assets:Object.fromEntries(Object.entries(library).map(([id,a])=>[id,{kind:registry[id].kind,clips:Object.keys(a.clips),sha256:inputs[registry[id].model]}])),inputs,events:visible.events},null,2))
if(command==='studio'){
  if(!shot.directed)throw Error('Use a cast and beats file for the studio')
  const {packageStudio}=await import('./package-studio.mjs')
  await fs.mkdir(path.dirname(output),{recursive:true})
  await packageStudio(output,{source,library,soles},registry,path.dirname(regPath))
}else if(command!=='check'){
  const bundle=await build({entryPoints:[path.join(home,'viewer.mjs')],bundle:true,write:false,minify:true,platform:'browser',format:'iife'})
  const html='<!doctype html><meta charset=utf-8><title>Film preview</title><style>body{margin:0;background:#171a19;display:grid;place-items:center;height:100vh}canvas{max-height:100vh;max-width:100vw;object-fit:contain}</style><body><script type="application/json" id="film">'+JSON.stringify({shot,library,sim}).replaceAll('<','\\u003c')+'</script><script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>'
  const key=await fingerprint(html,plan)
  const reviewDir=path.resolve(path.dirname(input),'out',path.basename(input,'.json')+(season?'-'+season:''))
  const gate=reviewGate(reviewDir,key,plan)
  if(command==='proof'||command==='render')await gate.verify('look')
  if(command==='render')await gate.verify('motion')
  const destination=output??gate.file(command==='still'?'look':'motion')
  if(output&&[gate.file('motion'),gate.file('look')].includes(path.resolve(output)))throw Error('Reserved review output')
  await fs.mkdir(path.dirname(destination),{recursive:true})
  if(command==='preview')await fs.writeFile(destination,html)
  else{
    const dir=await fs.mkdtemp(path.join(os.tmpdir(),'film-render-'))
    let browser,ff
    const staged=path.resolve(path.dirname(destination),'.'+path.basename(destination)+'.'+process.pid+'.mp4')
    try{
      const file=path.join(dir,'scene.html');await fs.writeFile(file,html)
      const installed=await fs.access(chromium.executablePath()).then(()=>true,()=>false)
      const executablePath=process.env.FILM_CHROMIUM
      const args=['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
      if(process.env.FILM_SINGLE_PROCESS==='1')args.push('--single-process')
      browser=await chromium.launch({executablePath,channel:executablePath||installed?undefined:'chrome',args})
      const page=await browser.newPage()
      let renderError
      page.on('pageerror',error=>{renderError=error})
      page.on('console',message=>{
        if(message.type()==='error'&&message.text().includes('THREE.WebGLProgram'))renderError=Error(message.text())
      })
      await page.goto(pathToFileURL(file).href+(command==='still'?'#export-stills':'#export'))
      await page.waitForFunction(()=>window.filmReady||window.filmError)
      const err=await page.evaluate(()=>window.filmError);if(err)throw Error(err)
      if(renderError)throw renderError
      async function capture(i){
        const png=await page.evaluate(([i,jpeg])=>{
          window.drawFilmFrame(i)
          return document.querySelector('canvas').toDataURL(jpeg?'image/jpeg':'image/png',.96).split(',')[1]
        },[i,!!shot.forest&&command!=='still'])
        if(renderError)throw renderError
        return Buffer.from(png,'base64')
      }
      if(command==='still'){
        for(const t of shot.review.poseStills??[]){
          const index=Math.round(t*sim.fps)
          if(!Number.isFinite(t)||index<0||index>=visible.frames.length)throw Error('Invalid still time '+t)
          await fs.writeFile(path.join(reviewDir,'pose-'+t+'.png'),await capture(index))
        }
        await fs.writeFile(destination,await capture(plan.still))
        await gate.record('look')
      }else{
        const local=path.join(home,'../node_modules/.bin/ffmpeg')
        const encoder=process.env.FILM_FFMPEG||await fs.access(local).then(()=>local,()=>'ffmpeg')
        if(spawnSync(encoder,['-version']).status!==0)throw Error('Install ffmpeg or set FILM_FFMPEG')
        const [start,count]=command==='proof'?[plan.start,plan.count]:[0,visible.frames.length]
        ff=spawn(encoder,['-loglevel','error','-y','-f','image2pipe','-framerate',String(sim.fps),'-i','-','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',staged],{stdio:['pipe','inherit','inherit']})
        const done=once(ff,'close')
        let failure
        ff.stdin.on('error',error=>{failure=error})
        for(let i=0;i<count;i++){
          const frame=await capture(start+i)
          if(failure)throw failure
          await new Promise((resolve,reject)=>ff.stdin.write(frame,err=>err?reject(err):resolve()))
          if((i+1)%sim.fps===0||i+1===count)console.error(`Rendered ${i+1}/${count} frames`)
        }
        ff.stdin.end()
        if((await done)[0]!==0)throw Error('Video encoding failed')
        await fs.rename(staged,destination)
        if(command==='proof')await gate.record('motion')
      }
    }finally{ff?.kill();await browser?.close();await fs.rm(dir,{recursive:true,force:true});await fs.rm(staged,{force:true})}
  }
}
