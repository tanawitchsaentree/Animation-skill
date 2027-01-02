import fs from 'node:fs/promises'
import path from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'

// A project owns its reference. Scene JSON cannot opt out by dropping a field.
export async function findContinuity(input){
  let dir=path.dirname(path.resolve(input))
  while(true){
    const file=path.join(dir,'.film-continuity.json')
    try{return JSON.parse(await fs.readFile(file,'utf8'))}
    catch(e){if(e.code!=='ENOENT')throw e}
    if(dir===path.dirname(dir))return undefined
    dir=path.dirname(dir)
  }
}
export function checkContinuity(lock,shot,library){
  if(lock===undefined)return
  const fail=field=>{throw Error('Continuity mismatch: '+field+' • '+lock?.reference)}
  if(!lock?.reference||!lock.camera||!lock.actor?.asset||!lock.pack?.asset||!lock.hashes)fail('invalid project reference')
  if(!isDeepStrictEqual(shot.camera,lock.camera))fail('camera')
  const actor=shot.actors?.find(a=>a.id===lock.actor.id)
  for(const [key,value] of Object.entries(lock.actor)){
    if(!isDeepStrictEqual(actor?.[key],value))fail('actor.'+key)
  }
  if((actor.scale??1)!==1)fail('actor.scale')
  const bag=shot.props?.find(p=>p.id===lock.pack.id)
  if(bag?.asset!==lock.pack.asset||bag?.owner!==actor.id||(bag.scale??1)!==1)fail('backpack')
  for(const id of [actor.asset,bag.asset]){
    const item=library[id]
    const actual=item?.bytes?createHash('sha256').update(Buffer.from(item.bytes,'base64')).digest('hex'):item?.sha256
    if(!actual||actual!==lock.hashes[id])fail('asset '+id)
  }
}
