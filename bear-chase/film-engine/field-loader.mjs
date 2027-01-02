import {propHash,verifyProp} from './project-props.mjs'

// Each local file is a sandboxed, one-way binary resource. No fetch()
// or network server needed on file://. Scene JSON cannot name a URL.
async function loadModel(spec){
  const frame=document.createElement('iframe')
  frame.hidden=true
  frame.setAttribute('sandbox','allow-scripts')
  try{
    const buffer=await new Promise((resolve,reject)=>{
      function done(err,data){
        clearTimeout(timer)
        window.removeEventListener('message',receive)
        if(err)reject(err);else resolve(data)
      }
      function receive(e){
        if(e.source!==frame.contentWindow)return
        if(!(e.data instanceof ArrayBuffer)||e.data.byteLength!==spec.length)done(Error('Unexpected model data'))
        else done(null,e.data)
      }
      const missing=()=>done(Error('เปิดไฟล์ '+spec.file+' ไม่ได้ ให้เก็บโฟลเดอร์ Forest-Assets ไว้ข้างไฟล์ Studio'))
      const timer=setTimeout(missing,10000)
      window.addEventListener('message',receive)
      frame.onerror=missing
      frame.src=new URL(spec.file,location.href).href
      document.body.append(frame)
    })
    const bytes=new Uint8Array(buffer)
    verifyProp(bytes)
    if(await propHash(bytes)!==spec.sha256)throw Error('Asset changed '+spec.file)
    return {buffer,clips:spec.clips}
  }finally{frame.remove()}
}

export function fieldLibrary(base,catalog={}){
  const loaded=new Map()
  return async function bind(shot){
    const selected=new Set([...shot.actors,...(shot.props??[])].map(a=>a.asset))
    for(const id of loaded.keys())if(!selected.has(id))loaded.delete(id)
    const bound={}
    for(const id of selected){
      if(Object.hasOwn(base,id)){bound[id]=base[id];continue}
      if(!Object.hasOwn(catalog,id))continue
      if(!loaded.has(id))loaded.set(id,await loadModel(catalog[id]))
      bound[id]=loaded.get(id)
    }
    return bound
  }
}
