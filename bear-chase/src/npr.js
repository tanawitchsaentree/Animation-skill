// Non-photoreal shader: 3-tone palette bands + screen-space hatching in the shadows. Outline hulls come from chibi.js.
import * as THREE from 'three';
import { hooks } from './chibi.js';
import { paintBenFace, paintBearFace } from './illust.js';
const REMAP = { '#3a2c24': '#2b3070', '#8a6b4f': '#efc9a4', '#f2b92d': '#f0d05c', '#d2283a': '#e0505a', '#fffaf0': '#f0a4a0', '#e0702a': '#e0605a', '#16110f': '#1c1b33' };
const VIOLET = new THREE.Color('#7f78c8'), NAVY = new THREE.Color('#2a2d6a'), WARM = new THREE.Color('#fff2dc');
export const LIGHT = new THREE.Vector3(-0.5, 0.75, 0.55).normalize();
export function nprMat(hex, map) {
  const base = new THREE.Color(REMAP[hex] || hex);
  const m = new THREE.ShaderMaterial({
    uniforms: { cL: { value: base.clone().multiply(WARM) }, cM: { value: base.clone().lerp(VIOLET, 0.32) }, cD: { value: base.clone().lerp(NAVY, 0.58) }, uLight: { value: LIGHT }, tMap: { value: map || null }, useMap: { value: map ? 1 : 0 } },
    vertexShader: `varying vec3 vN; varying vec2 vUv; void main(){ vN = normalize(mat3(modelMatrix) * normal); vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 cL,cM,cD,uLight; uniform sampler2D tMap; uniform float useMap; varying vec3 vN; varying vec2 vUv;
      void main(){ vec3 n = normalize(vN); float d = dot(n, normalize(uLight)); vec3 b = useMap > 0.5 ? texture2D(tMap, vUv).rgb : vec3(1.0);
        float t = d > 0.3 ? 0.0 : (d > -0.12 ? 1.0 : 2.0); vec3 col = t < 0.5 ? cL : (t < 1.5 ? cM : cD); vec3 c = b * col;
        float h1 = step(0.55, fract((gl_FragCoord.x + gl_FragCoord.y) / 9.0)), h2 = step(0.72, fract((gl_FragCoord.x - gl_FragCoord.y) / 9.0));
        if (t > 1.5) c *= 1.0 - 0.38 * max(h1, h2); else if (t > 0.5) c *= 1.0 - 0.16 * h1 * step(0.5, fract(gl_FragCoord.y / 18.0));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  Object.defineProperty(m, 'map', { get() { return m.uniforms.tMap.value; }, set(v) { m.uniforms.tMap.value = v; m.uniforms.useMap.value = v ? 1 : 0; } });
  return m;
}
const T = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const cache = {};
export function installNPR() {
  hooks.mat = nprMat;
  hooks.benFace = (n) => (cache['b' + n] ||= T(paintBenFace(n)));
  hooks.bearFace = (n, base) => (cache['k' + n + base] ||= T(paintBearFace(n, base)));
}
