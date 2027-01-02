import {build} from 'esbuild'
import {gzipSync} from 'node:zlib'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

import {createHash} from 'node:crypto'

export async function packageStudio(file,data,registry={},assetsDir){
  const catalog={}
  for(const [id,entry] of Object.entries(registry)){
    if(!entry.optional||!data.source.studioIdle||data.library[id])continue
    if(!/^[a-z][a-z0-9-]*$/.test(id))throw Error('Invalid optional model id')
    const bytes=await fs.readFile(path.resolve(assetsDir,entry.model))
    if(createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('Changed library asset '+id)
    const relative='Forest-Assets/'+id+'-'+entry.sha256.slice(0,12)+'.html'
    const output=path.resolve(path.dirname(file),relative)
    await fs.mkdir(path.dirname(output),{recursive:true})
    // Inert until the shot needs this model. Supply only binary data to the host.
    const payload=gzipSync(bytes,{level:9}).toString('base64')
    const page=`<!doctype html><meta charset="utf-8"><script type="module">
      if(parent!==window){
        try{
          const bytes=Uint8Array.from(atob('${payload}'),c=>c.charCodeAt(0))
          const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
          const buffer=await new Response(stream).arrayBuffer()
          parent.postMessage(buffer,'*',[buffer])
        }catch{parent.postMessage(null,'*')}
      }
    </script>`
    await fs.writeFile(output,page)
    catalog[id]={file:relative,length:bytes.length,sha256:entry.sha256,clips:entry.clips}
  }
  data.catalog=catalog
  const home=path.dirname(fileURLToPath(import.meta.url))
  const input=await fs.readFile(path.join(home,'studio.html'),'utf8')
  data.directionPrompt=await fs.readFile(path.join(home,'../../AI-DIRECTION.md'),'utf8')
  const legal=['../node_modules/three/LICENSE','node_modules/@recast-navigation/wasm/LICENSE','node_modules/@dimforge/rapier3d-compat/LICENSE']
  data.credits=[...(data.library['forest-wolf']?['Wolf with Animations — 3DHaupt, adapted scale, material and motion, CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/ https://sketchfab.com/3d-models/wolf-with-animations-f3769a474a714ebbbaca0d97f9b0a5a0']:[]),'Camper — vibeassets, CC0. Standing and LookAround — ACCAD, The Ohio State University, CC BY 3.0, retargeted. https://accad.osu.edu/research/motion-lab/mocap-system-and-data • https://creativecommons.org/licenses/by/3.0/','Walking.fbx and CoopChampions pine textures — project assets. Check redistribution rights before publishing.',...await Promise.all(legal.map(f=>fs.readFile(path.join(home,f),'utf8')))].join('\n')
  for(const id of Object.keys(catalog)){
    const credit=registry[id].credit
    data.credits+='\n'+[credit.title,credit.author,credit.license,credit.source,'Optimized for Forest Studio'].join(' • ')
  }
  data.credits+='\nMixamo-compatible running actions supplied locally and retargeted to the camper. Check original rights before distribution.'
  const bundle=await build({entryPoints:[path.join(home,'studio.mjs')],bundle:true,platform:'browser',format:'iife',minify:true,write:false,legalComments:'inline'})
  const payload=gzipSync('window.kit='+JSON.stringify(data)+';\n'+bundle.outputFiles[0].text,{level:9}).toString('base64')
  const loader=`<script type="module">
    try{
      const bytes=Uint8Array.from(atob('${payload}'),c=>c.charCodeAt(0))
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      const js=await new Response(stream).text()
      const script=document.createElement('script')
      script.textContent=js;document.body.append(script)
    }catch(e){document.querySelector('#message').textContent=e.message}
  </script>`
  await fs.writeFile(file,input.replace('<!--bundle-->',()=>loader))
}
