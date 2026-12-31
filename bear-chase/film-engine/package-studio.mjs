import {build} from 'esbuild'
import {gzipSync} from 'node:zlib'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

export async function packageStudio(file,data){
  const home=path.dirname(fileURLToPath(import.meta.url))
  const input=await fs.readFile(path.join(home,'studio.html'),'utf8')
  const legal=['../node_modules/three/LICENSE','node_modules/@recast-navigation/wasm/LICENSE','node_modules/@dimforge/rapier3d-compat/LICENSE']
  data.credits=['Camper — vibeassets, CC0. Standing and LookAround — ACCAD, The Ohio State University, CC BY 3.0, retargeted. https://accad.osu.edu/research/motion-lab/mocap-system-and-data • https://creativecommons.org/licenses/by/3.0/','Walking.fbx and CoopChampions pine textures — project assets. Check redistribution rights before publishing.',...await Promise.all(legal.map(f=>fs.readFile(path.join(home,f),'utf8')))].join('\n')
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
