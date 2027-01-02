import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {existsSync,readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const root=dirname(fileURLToPath(import.meta.url))
const require=createRequire(import.meta.url)
const render=process.argv.includes('--render')
function check(label,ok,repair,required=true){
 console.log(ok?'✓':'!',label,ok?'':repair)
 if(!ok&&required)process.exitCode=1
}
check('Node '+process.version,Number(process.versions.node.split('.')[0])>=20,'Use Node 20+')
for(const name of ['three','playwright','esbuild','@dimforge/rapier3d-compat','@recast-navigation/core','@recast-navigation/generators']){
 const dir=['three','playwright'].includes(name)?'../node_modules/':'node_modules/'
 check(name,existsSync(resolve(root,dir,name,'package.json')),'Run npm ci in bear-chase and npm ci --prefix film-engine')
}
const registry=JSON.parse(readFileSync(resolve(root,'library.json')))
const files=new Map()
for(const asset of Object.values(registry)){
 files.set(asset.model,asset.sha256)
 for(const c of Object.values(asset.clips??{})){
  if(c.path)files.set(c.path,c.clipSha256)
  if(c.source)files.set(c.source,c.sourceSha256)
 }
}
for(const [p,hash] of files){
 const file=resolve(root,p)
 check(p,existsSync(file)&&createHash('sha256').update(readFileSync(file)).digest('hex')===hash,'Restore the pinned file')
}
try{
 const browser=process.env.FILM_CHROMIUM||require('playwright').chromium.executablePath()
 check('Chromium',existsSync(browser),'Install with npx playwright install chromium or set FILM_CHROMIUM',render)
}catch{check('Chromium',false,'Install Playwright',render)}
const local=resolve(root,'../node_modules/.bin/ffmpeg')
const ff=process.env.FILM_FFMPEG||(existsSync(local)?local:'ffmpeg')
check('FFmpeg',spawnSync(ff,['-version']).status===0,'Install FFmpeg on PATH or set FILM_FFMPEG',render)
