import * as T from 'three'

export function resolveClip(model, spec, external) {
  const clip = external ? T.AnimationClip.parse(external) : model.animations.find(a=>a.name===spec.embedded)?.clone()
  if(!clip || !clip.validate() || clip.duration<=0)throw Error('Invalid motion '+(spec.path??spec.embedded))
  // Three indexes actions by UUID. AnimationClip.parse overwrites the generated
  // UUID with undefined for compact external clips that omit this field.
  if(!clip.uuid)clip.uuid=T.MathUtils.generateUUID()
  for(const track of clip.tracks){
    const {nodeName}=T.PropertyBinding.parseTrackName(track.name)
    if(!T.PropertyBinding.findNode(model.scene,nodeName))throw Error('Unbound track '+track.name)
  }
  if(spec.root){
    const root=clip.tracks.find(t=>t.name===spec.root||t.name.endsWith('/'+spec.root))
    if(!root)throw Error('Missing motion root '+spec.root)
    // Remove the cycle's net travel. Keep lateral weight shifts and foot lift.
    for(const axis of [0,2]){
      const drift=root.values[root.values.length-3+axis]-root.values[axis]
      for(let i=0;i<root.times.length;i++)root.values[3*i+axis]-=drift*(root.times[i]-root.times[0])/(root.times.at(-1)-root.times[0])
    }
  }
  return clip
}
