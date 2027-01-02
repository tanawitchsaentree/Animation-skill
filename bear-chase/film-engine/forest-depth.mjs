import * as T from 'three'

// Replay only the fixed occluders. The animated pass owns the compressible
// snow surface, so the original blanket must not cover a newly made print.
export function forestDepth(scene, width, height){
  const buffer=new T.WebGLRenderTarget(width,height,{
    depthTexture:new T.DepthTexture(width,height),
    minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const surface=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{depthMap:{value:buffer.depthTexture}},
    colorWrite:false,depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 st;
      uniform highp sampler2D depthMap;
      void main(){
        gl_FragDepth=texture2D(depthMap,st).r;
        gl_FragColor=vec4(0.);
      }
    `
  }))
  surface.frustumCulled=false
  surface.renderOrder=-10000
  scene.add(surface)
  return {
    capture(renderer,set,camera,soil){
      const oldTarget=renderer.getRenderTarget()
      const visible=soil.visible,shadows=renderer.shadowMap.autoUpdate
      try{
        soil.visible=false
        renderer.shadowMap.autoUpdate=false
        renderer.setRenderTarget(buffer)
        renderer.clear()
        // Keep original alpha-tested needles and instance transforms.
        renderer.render(set,camera)
      }finally{
        soil.visible=visible
        renderer.shadowMap.autoUpdate=shadows
        renderer.setRenderTarget(oldTarget)
      }
    },
    dispose(){
      surface.removeFromParent()
      surface.geometry.dispose()
      surface.material.dispose()
      buffer.dispose()
    }
  }
}

// Sample the indexed plane's actual triangles, including drift and roughness.
// Grid coordinates may be nonuniform but must increase along both axes.
export function gridHeight(geometry){
  const p=geometry.getAttribute('position')
  const {widthSegments:w,heightSegments:h}=geometry.parameters
  const cols=w+1
  const xs=Array.from({length:cols},(_,i)=>p.getX(i))
  const zs=Array.from({length:h+1},(_,j)=>p.getZ(j*cols))
  function span(a,x){
    let lo=0,hi=a.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(a[mid]<=x)lo=mid
      else hi=mid
    }
    return [lo,T.MathUtils.clamp((x-a[lo])/(a[lo+1]-a[lo]),0,1)]
  }
  return (x,z)=>{
    const [i,u]=span(xs,x),[j,v]=span(zs,z),k=j*cols+i
    const b=p.getY(k+cols),c=p.getY(k+1)
    if(u+v<=1)return p.getY(k)*(1-u-v)+b*v+c*u
    return p.getY(k+cols+1)*(u+v-1)+b*(1-u)+c*(1-v)
  }
}
