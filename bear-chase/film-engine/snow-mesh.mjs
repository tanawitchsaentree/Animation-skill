import * as T from 'three'
import {Snowpack,depthAt,N,CELL} from './snowpack.mjs'

// One reusable grid per touched tile. Only deformation and surface gradients
// change. Replay sparse foot events for seeks instead of storing a map per frame.
export function snowMesh(scene,snow,surfaceHeight=(x,z)=>depthAt(x,z,snow.depth)-.012){
  const field=new Snowpack(snow.depth),pool=new Map()
  const material=new T.ShaderMaterial({
    uniforms:{base:{value:null},fullView:{value:new T.Matrix4()},sunDir:{value:new T.Vector3(-.92,1,.09).normalize()}},
    vertexShader:`
      attribute vec3 change;
      varying vec3 deformation;
      varying vec4 projected;
      uniform mat4 fullView;
      void main(){
        vec4 pt=modelMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*viewMatrix*pt;
        pt.y-=change.x;
        projected=fullView*pt;
        deformation=change;
      }`,
    fragmentShader:`
      varying vec3 deformation;
      varying vec4 projected;
      uniform sampler2D base;
      uniform vec3 sunDir;
      void main(){
        if(abs(deformation.x)<.0001)discard;
        vec2 uv=projected.xy/projected.w*.5+.5;
        vec3 original=texture2D(base,uv).rgb;
        vec3 normal=normalize(vec3(-deformation.y,1.,-deformation.z));
        float lit=max(0.,dot(normal,sunDir));
        float sun=clamp((lit+.2)/(sunDir.y+.2),.36,1.4);
        float sink=smoothstep(.0,.115,-deformation.x);
        float rim=smoothstep(.0,.052,deformation.x);
        vec3 shaded=original*sun*mix(vec3(1.),vec3(.42,.53,.67),sink)+vec3(.08,.10,.12)*rim;
        float amount=smoothstep(.001,.021,abs(deformation.x));
        gl_FragColor=vec4(mix(original,shaded,amount),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const sharedIndex=new T.PlaneGeometry(N*CELL,N*CELL,N,N).index
  function update(tile){
    let mesh=pool.get(tile)
    if(!mesh){
      const geo=new T.PlaneGeometry(N*CELL,N*CELL,N,N).rotateX(-Math.PI/2)
      geo.setIndex(sharedIndex)
      geo.deleteAttribute('normal')
      geo.deleteAttribute('uv')
      geo.attributes.position.setUsage(T.DynamicDrawUsage)
      geo.userData.base=new Float32Array((N+1)**2)
      for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
        geo.userData.base[j*(N+1)+i]=surfaceHeight((tile.x*N+i)*CELL,(tile.z*N+j)*CELL)
      }
      geo.setAttribute('change',new T.BufferAttribute(new Float32Array((N+1)**2*3),3).setUsage(T.DynamicDrawUsage))
      mesh=new T.Mesh(geo,material)
      mesh.position.set((tile.x+.5)*N*CELL,0,(tile.z+.5)*N*CELL)
      mesh.frustumCulled=false
      mesh.renderOrder=-2
      pool.set(tile,mesh);scene.add(mesh)
    }
    const {position,change}=mesh.geometry.attributes
    let active=false
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
      const ix=tile.x*N+i,iz=tile.z*N+j,k=j*(N+1)+i,d=field.delta(ix,iz)
      if(d!==0)active=true
      position.setY(k,mesh.geometry.userData.base[k]+d)
      change.setXYZ(k,d,(field.delta(ix+1,iz)-field.delta(ix-1,iz))/(2*CELL),(field.delta(ix,iz+1)-field.delta(ix,iz-1))/(2*CELL))
    }
    mesh.visible=active
    position.needsUpdate=change.needsUpdate=true
  }
  // A bounded pool of grains is seeded from displaced volume. Its position
  // depends on contact time, not the order in which stills were requested.
  const spray=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(3*192),3).setUsage(T.DynamicDrawUsage)
  spray.setAttribute('position',xyz)
  const grains=new T.Points(spray,new T.PointsMaterial({size:.025,color:0xe1edfa,transparent:true,opacity:.77,depthWrite:false}))
  grains.frustumCulled=false
  scene.add(grains)
  function eject(tick){
    let n=0
    for(let i=cursor-1;i>=0&&n<192;i--){
      const {tick:start,x,z,yaw,volume}=snow.stamps[i],age=(tick-start)/60
      if(age>.44)break
      const height=surfaceHeight(x,z)
      const count=Math.min(36,Math.floor(volume*9800))
      for(let j=0;j<count&&n<192;j++){
        const a=j*2.4+start
        const velocity=.5+1.36*Math.abs(Math.sin(a*19))
        const dy=age*(velocity-4.905*age)
        if(dy<0)continue
        const sideways=Math.sin(a)*(.089+age*.87),forward=.06+Math.cos(a)*.09+age*.47
        xyz.setXYZ(n++,x+sideways*Math.cos(yaw)+forward*Math.sin(yaw),height+dy,z+forward*Math.cos(yaw)-sideways*Math.sin(yaw))
      }
    }
    grains.visible=n>0
    spray.setDrawRange(0,n)
    if(n)xyz.needsUpdate=true
  }
  let cursor=0,lastTick=-1
  return (camera,texture,t)=>{
    const tick=Math.round(t*60)
    material.uniforms.fullView.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    material.uniforms.base.value=texture
    if(tick<lastTick){
      cursor=0
      for(const tile of field.tiles.values()){tile.data.fill(0);field.dirty.add(tile)}
    }
    while(cursor<snow.stamps.length&&snow.stamps[cursor].tick<=tick)field.press(snow.stamps[cursor++])
    eject(tick)
    for(const tile of field.dirty)update(tile)
    field.dirty.clear()
    lastTick=tick
  }
}
