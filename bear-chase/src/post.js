// Custom depth-of-field: scene -> HDR render target (with depth texture) -> disc-gather blur -> tonemapped screen.
import * as THREE from 'three';

export function makePost(renderer, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  rt.depthTexture = new THREE.DepthTexture(W, H); rt.depthTexture.type = THREE.UnsignedIntType;
  const mat = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, near: { value: 0.1 }, far: { value: 400 }, focus: { value: 8 }, aperture: { value: 1 }, maxCoc: { value: 9 }, res: { value: new THREE.Vector2(W, H) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      #include <common>
      #include <packing>
      varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform float near, far, focus, aperture, maxCoc; uniform vec2 res;
      float dist(vec2 uv){ float d = texture2D(tDepth, uv).x; return -perspectiveDepthToViewZ(d, near, far); }
      float coc(float d){ return clamp(aperture * abs(d - focus) / max(d, 0.1) * (focus * 0.6), 0.0, 1.0) * maxCoc; }
      void main(){
        float dc = dist(vUv), cc = coc(dc);
        vec3 acc = texture2D(tColor, vUv).rgb; float wsum = 1.0;
        vec2 px = 1.0 / res;
        for (int i = 1; i < 48; i++) {
          float fi = float(i), r = sqrt(fi / 48.0), a = fi * 2.39996323;
          vec2 off = vec2(cos(a), sin(a)) * r * maxCoc;
          vec2 uv = vUv + off * px; float rd = length(off);
          float sc = coc(dist(uv));
          float w = clamp(sc - rd + 1.0, 0.0, 1.0) * (sc > cc * 0.5 || dist(uv) < dc ? 1.0 : clamp(cc - rd + 1.0, 0.0, 1.0) * 0.0 + 1.0);
          w *= clamp(max(sc, cc) - rd + 1.0, 0.0, 1.0);
          acc += texture2D(tColor, uv).rgb * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const qs = new THREE.Scene(); qs.add(quad);
  return {
    mat, rt,
    render(scene, camera, focus, aperture) {
      mat.uniforms.near.value = camera.near; mat.uniforms.far.value = camera.far; mat.uniforms.focus.value = focus; mat.uniforms.aperture.value = aperture;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.render(qs, quadCam);
    },
  };
}
