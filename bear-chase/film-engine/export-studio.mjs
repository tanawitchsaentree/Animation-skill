// Portable source tree. No dependency folders, user media or generated previews.
import {copyFile,mkdir,readFile,readdir,realpath} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const home=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(home,'../..')
if(!process.argv[2])throw Error('Pass a new destination directory')
const out=path.resolve(process.argv[2])
await mkdir(out)
const prefix='bear-chase/film-engine/'
const registry=JSON.parse(await readFile(path.join(home,'library.json')))
const files=new Set(['.github/workflows/film.yml','.gitignore','README.md','FOREST-STUDIO.md','AI-DIRECTION.md','AGENTS.md','CLAUDE.md','docs/system.md','skills/miniature-survival-film/SKILL.md','skills/miniature-survival-film/references/asset-handoff.md','setup.sh',
 'bear-chase/package.json','bear-chase/package-lock.json',
 ...['frog-lake-v4.jpg','camera-distance.png','rapids-look-target.jpg'].map(n=>'docs/miniature/references/'+n)])
for(const name of ['assets/field/manifest.json','package-lock.json','package.json','README.md','library.json','ensemble.json','walking-contact.json','lost.json','salmon-rapids.json','studio.html','peej48/v4/A.json','fork58/01.json','fork58/02.json','fork58/03.json','fork58/narration.srt','responsive/encounter.json','responsive/PLAN.md','responsive/CREDITS.md'])files.add(prefix+name)
for(const name of await readdir(home))if(/^[\w.-]+\.mjs$/.test(name))files.add(prefix+name)
for(const asset of Object.values(registry)){
 files.add(prefix+asset.model)
 for(const clip of Object.values(asset.clips??{})){
  if(clip.path)files.add(prefix+clip.path)
  if(clip.source)files.add(prefix+clip.source)
 }
}
for(const file of files){
 const source=await realpath(path.join(root,file)),dest=path.resolve(out,file)
 if(!source.startsWith(root+path.sep)||!dest.startsWith(out+path.sep))throw Error('Outside bundle '+file)
 await mkdir(path.dirname(dest),{recursive:true})
 await copyFile(source,dest)
}
console.log(files.size,'files in',out)
