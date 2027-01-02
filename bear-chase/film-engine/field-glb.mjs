// Offline import of self-contained glTF 2 assets. Rebuild accessors and
// buffer views, including interleaved input. Merely deleting clip names
// leaves the original keyframe buffers in the GLB.
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js'
import {createHash} from 'node:crypto'
const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const align=n=>Math.ceil(n/4)*4
export function readGlb(bytes){
  if(bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)
    throw Error('Expected GLB 2')
  const end=20+bytes.readUInt32LE(12)
  const doc=JSON.parse(bytes.subarray(20,end))
  if(doc.buffers.length!==1||doc.buffers[0].uri||doc.images?.some(i=>i.uri)||bytes.toString('ascii',end+4,end+7)!=='BIN')throw Error('Embedded buffers only')
  return {doc,bin:bytes.subarray(end+8)}
}
export async function fieldGlb(bytes,keep,ratio=1){
  const {doc,bin}=readGlb(bytes)
  const {accessors:src,bufferViews:views}=doc
  const chunks=[],memo=new Map(),shared=new Map()
  doc.accessors=[];doc.bufferViews=[]
  let length=0
  function write(data,target){
    const hash=createHash('sha256').update(data).digest('hex')+'-'+target
    if(shared.has(hash))return shared.get(hash)
    const i=doc.bufferViews.push({buffer:0,byteOffset:length,byteLength:data.length,target})-1
    chunks.push(data,Buffer.alloc(align(data.length)-data.length))
    length+=align(data.length)
    shared.set(hash,i)
    return i
  }
  function read(i){
    const a=src[i],v=views[a.bufferView],Type=types[a.componentType],width=sizes[a.type]
    if(!v||!Type||!width||a.sparse||v.extensions)throw Error('Unsupported accessor '+i)
    const start=(a.byteOffset??0)+(v.byteOffset??0),size=Type.BYTES_PER_ELEMENT*width
    const stride=v.byteStride??size
    if(start+(a.count-1)*stride+size>bin.length)throw Error('Short accessor '+i)
    const out=new Type(a.count*width),dest=Buffer.from(out.buffer)
    if(stride===size)bin.copy(dest,0,start,start+dest.length)
    else for(let k=0;k<a.count;k++)bin.copy(dest,k*size,start+k*stride,start+k*stride+size)
    return out
  }
  function store(i,data,target,format){
    const a={...src[i]},width=sizes[a.type]
    a.count=data.length/width
    a.bufferView=write(Buffer.from(data.buffer,data.byteOffset,data.byteLength),target)
    if(format)a.componentType=format
    delete a.byteOffset
    if(a.min||a.max){
      a.min=Array(width).fill(Infinity);a.max=Array(width).fill(-Infinity)
      for(let j=0;j<data.length;j++){
        const k=j%width
        a.min[k]=Math.min(a.min[k],data[j]);a.max[k]=Math.max(a.max[k],data[j])
      }
    }
    return doc.accessors.push(a)-1
  }
  function copy(i,target){
    if(!memo.has(i))memo.set(i,store(i,read(i),target))
    return memo.get(i)
  }
  for(const image of doc.images??[]){
    const v=views[image.bufferView],start=v.byteOffset??0
    image.bufferView=write(bin.subarray(start,start+v.byteLength))
  }
  for(const skin of doc.skins??[])if(skin.inverseBindMatrices!=null)skin.inverseBindMatrices=copy(skin.inverseBindMatrices)
  doc.animations=(doc.animations??[]).filter(a=>keep.includes(a.name))
  if(keep.length!==doc.animations.length)throw Error('Clip selection mismatch')
  for(const a of doc.animations)for(const s of a.samplers){
    s.input=copy(s.input);s.output=copy(s.output)
  }
  if(!doc.animations.length)delete doc.animations
  if(ratio<1)await MeshoptSimplifier.ready
  const extraUV=/"texCoord":[1-9]/.test(JSON.stringify(doc.materials))
  for(const mesh of doc.meshes)for(const p of mesh.primitives){
    if(p.indices==null||p.targets||p.extensions||(p.mode??4)!==4)throw Error('Expected indexed triangles')
    if(!extraUV)for(const k of Object.keys(p.attributes))if(/^TEXCOORD_[1-9]/.test(k))delete p.attributes[k]
    if(ratio===1){
      p.indices=copy(p.indices,34963)
      for(const [k,i] of Object.entries(p.attributes))p.attributes[k]=copy(i,34962)
      continue
    }
    if(p.attributes.JOINTS_0!=null)throw Error('Keep original topology for skinned assets')
    let index=read(p.indices)
    if(index.length>240){
      const points=read(p.attributes.POSITION)
      const target=3*Math.max(64,Math.round(index.length*ratio/3))
      const [result]=MeshoptSimplifier.simplify(index,points,3,target,.003,['Permissive'])
      if(result.length>=3)index=result
    }
    // Compact per primitive, keeping distinct vertices on UV and normal seams.
    const map=new Map(),used=[]
    const compact=index.map(old=>{
      if(!map.has(old)){map.set(old,used.length);used.push(old)}
      return map.get(old)
    })
    const small=used.length<65536
    p.indices=store(p.indices,small?new Uint16Array(compact):new Uint32Array(compact),34963,small?5123:5125)
    for(const [key,i] of Object.entries(p.attributes)){
      const values=read(i),n=sizes[src[i].type],out=new values.constructor(used.length*n)
      for(let j=0;j<used.length;j++)for(let k=0;k<n;k++)out[n*j+k]=values[used[j]*n+k]
      p.attributes[key]=store(i,out,34962)
    }
  }
  doc.buffers=[{byteLength:length}]
  const json=Buffer.from(JSON.stringify(doc)),header=Buffer.alloc(20),binary=Buffer.alloc(8)
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+align(json.length)+length,8)
  header.writeUInt32LE(align(json.length),12);header.write('JSON',16)
  binary.writeUInt32LE(length);binary.write('BIN',4)
  return Buffer.concat([header,json,Buffer.alloc(align(json.length)-json.length,32),binary,...chunks])
}
