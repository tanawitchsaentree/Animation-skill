import * as T from 'three'

export function createRapidsLook(renderer, camera, sunPatch) {
  const size = renderer.getSize(new T.Vector2())
  const buffer = new T.WebGLRenderTarget(size.x, size.y, {type: T.HalfFloatType, samples: 2})
  buffer.depthTexture = new T.DepthTexture(size.x, size.y, T.UnsignedIntType)
  const screen = new T.Scene()
  const flatCamera = new T.Camera()
  const material = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      image: {value: buffer.texture},
      depth: {value: buffer.depthTexture},
      invProjection: {value: camera.projectionMatrixInverse},
      cameraWorld: {value: camera.matrixWorld},
      eye: {value: camera.position},
      beamStart: {value: new T.Vector3(...(sunPatch?.position??[0,0,0]))},
      beamAxis: {value: sunPatch?new T.Vector3(...sunPatch.target).sub(new T.Vector3(...sunPatch.position)).normalize():new T.Vector3()},
      pixel: {value: new T.Vector2(1/size.x,1/size.y)}
    },
    vertexShader: `
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.0,1.0);}
    `,
    fragmentShader: `
      uniform sampler2D image,depth;
      uniform mat4 invProjection,cameraWorld;
      uniform vec3 eye;
      uniform vec3 beamStart,beamAxis;
      uniform vec2 pixel;
      varying vec2 coord;

      vec3 worldPoint(float z) {
        vec4 p=invProjection*vec4(coord*2.0-1.0,z*2.0-1.0,1.0);
        return (cameraWorld*vec4(p.xyz/p.w,1.0)).xyz;
      }

      void main(){
        float z=texture2D(depth,coord).r;
        vec3 p=worldPoint(z);
        float range=length(p-eye);
        float nearShade=1.0-smoothstep(11.6,23.0,range);
        float distant=smoothstep(30.0,62.0,range);
        float blur=distant*1.55+nearShade*.92;
        vec2 dx=vec2(pixel.x*blur,0.0), dy=vec2(0.0,pixel.y*blur);
        vec3 light=texture2D(image,coord).rgb*.66;
        light+=(texture2D(image,coord+dx).rgb+texture2D(image,coord-dx).rgb+
                texture2D(image,coord+dy).rgb+texture2D(image,coord-dy).rgb)*.085;
        // Blue shade at the edge of the set and lower color contrast on the far slope.
        light*=mix(vec3(1.0),vec3(.80,.87,.88),nearShade);
        float luminance=dot(light,vec3(.2126,.7152,.0722));
        light=mix(light,vec3(luminance)*vec3(.94,1.03,1.0),distant*.33);

        // Sample the low air along the sightline. Mist thins above the river bed.
        float density=0.0, scatter=0.0;
        vec3 ray=normalize(p-eye);
        float span=min(range,85.0);
        for(int i=0;i<8;i++){
          float s=(float(i)+.5)/8.0;
          vec3 q=eye+ray*(span*s);
          float low=exp(-max(q.y-.25,0.0)*.29);
          float layers=.72+.12*sin(q.z*.48+q.x*.43)+.16*sin(q.z*.21-q.x*.66);
          density+=low*layers*smoothstep(18.0,32.0,span*s);
          vec3 offset=q-beamStart;
          float along=dot(offset,beamAxis);
          float beam=smoothstep(.945,.993,along/max(.001,length(offset)));
          scatter+=beam*low*smoothstep(0.0,5.0,along)*(1.0-smoothstep(10.0,16.0,along));
        }
        float haze=1.0-exp(-span*density*.00255);
        vec3 atmosphere=mix(vec3(.155,.20,.20),vec3(.41,.46,.40),distant);
        light=mix(light,atmosphere,haze*.92);
        light+=vec3(.021,.017,.01)*scatter;
        float edge=dot((coord-.5)*vec2(1.18,.85),(coord-.5)*vec2(1.18,.85));
        light*=1.0-.095*smoothstep(.10,.46,edge);
        gl_FragColor=vec4(light,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  screen.add(quad)
  return scene => {
    renderer.setRenderTarget(buffer)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(screen, flatCamera)
  }
}
