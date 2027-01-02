import * as T from 'three'

// The set and lens are fixed. Integrate direct sunlight through the trees once
// for each camera, stopping at the visible surface instead of lighting through it.
export function sunlitForest(renderer, scene, camera, sun, strength, keepDepth=false,tilt=false){
  const {x:w,y:h}=renderer.getSize(new T.Vector2())
  const target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4})
  target.depthTexture=new T.DepthTexture(w,h)
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
  const material=new T.ShaderMaterial({
    uniforms:{
      colorMap:{value:target.texture},depthMap:{value:target.depthTexture},
      sunlight:{value:sun.shadow.map.depthTexture},transform:{value:sun.shadow.matrix},
      unproject:{value:camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse)},
      eye:{value:camera.position},strength:{value:strength}
    },
    depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D colorMap,depthMap;
      uniform highp sampler2DShadow sunlight;
      uniform mat4 transform,unproject;
      uniform vec3 eye;
      uniform float strength;
      void main(){
        vec3 c=texture2D(colorMap,st).rgb;
        vec4 p=unproject*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
        vec3 ray=p.xyz/p.w-eye;
        float d=length(ray);
        ${tilt?`
        vec3 world=eye+ray;
        float radius=7.8*smoothstep(2.7,10.,abs(world.z-.36*world.y));
        if(radius>.1){
          vec2 texel=1./vec2(textureSize(colorMap,0));
          for(int j=0;j<24;j++){
            float a=2.4*float(j);
            vec2 o=vec2(cos(a),sin(a))*sqrt((float(j)+.5)/24.);
            c+=texture2D(colorMap,st+texel*radius*o).rgb;
          }
          c/=25.;
        }
        `:''}
        float span=max(0.,min(d,65.)-23.);
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
        float clear=0.;
        for(int i=0;i<56;i++){
          vec3 q=eye+ray/d*(23.+span*(float(i)+jitter)/56.);
          vec3 uvw=(transform*vec4(q,1.)).xyz;
          float air=smoothstep(.0,1.5,q.y)*(1.-smoothstep(5.,10.,q.y));
          // Thin the air on the camera side of the clearing.
          air*=.15+.85*smoothstep(1.,10.,-q.z+.36*q.x);
          float inside=1.-smoothstep(.39,.49,max(abs(uvw.x-.5),abs(uvw.y-.5)));
          clear+=texture(sunlight,uvw)*air*inside;
        }
        c+=strength*vec3(1.,.78,.44)*clear*span/56.;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  renderer.render(quad,new T.Camera())
  quad.geometry.dispose();material.dispose()
  if(keepDepth)return target
  target.dispose()
}
