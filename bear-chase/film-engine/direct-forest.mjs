import {buildScene,parseBrief} from './brief.mjs'
export {parseBrief}
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {findContinuity} from './continuity.mjs'
const here=path.dirname(fileURLToPath(import.meta.url))
export async function compose(brief,file){
 const shot=JSON.parse(await fs.readFile(path.join(here,'peej48/v4/A.json'),'utf8'))
 const lock=file&&await findContinuity(file)
 if(lock)shot.camera=lock.camera
 return buildScene(brief,shot)
}
if(path.resolve(process.argv[1]??'')===fileURLToPath(import.meta.url)){
 const [, ,text,file]=process.argv
 if(text==null||!file)throw Error('node direct-forest.mjs "เดิน หมาป่าเข้าใกล้ โบกมือ ถอย" shot.json')
 const brief=text.endsWith('.json')?JSON.parse(await fs.readFile(text,'utf8')):parseBrief(text)
 const shot=await compose(brief,file)
 await fs.mkdir(path.dirname(file),{recursive:true})
 await fs.writeFile(file,JSON.stringify(shot,null,2)+'\n',{flag:'wx'})
}
