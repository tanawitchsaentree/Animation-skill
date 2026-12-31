// Self-contained static GLBs. Never resolve external resources in an imported project.
export function verifyProp(bytes){
  if(bytes.length<24||bytes.length>32*1024*1024)throw Error('GLB size must be 24 bytes to 32 MiB')
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==bytes.length||v.getUint32(16,true)!==0x4e4f534a)throw Error('Expected GLB 2.0')
  const data=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+v.getUint32(12,true))))
  if(!data.meshes?.length||data.buffers?.length!==1||data.buffers[0].uri||data.images?.some(img=>img.uri))throw Error('Use a self-contained GLB with meshes and embedded images')
}
export async function propHash(bytes){
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}
export async function decodeProp(id,asset){
  if(!/^local_[a-f0-9]{16}$/.test(id)||asset.bytes.length>45000000)throw Error('Invalid local GLB')
  const data=Uint8Array.from(atob(asset.bytes),x=>x.charCodeAt(0))
  verifyProp(data)
  if(await propHash(data)!==asset.sha256||id!=='local_'+asset.sha256.slice(0,16))throw Error('GLB changed: '+id)
  return data
}
