// Model sheet + validator for reusable characters. Renders a grid of poses x camera angles and logs validation issues.
import * as THREE from 'three';
import { buildPerson, posePerson, validatePerson, PERSONS } from './person.js';
import { buildBearQuad as buildBearCard, poseBearQuad as poseBearCard } from './bearquad.js';
const W = 1920, H = 1080, out = document.getElementById('c'), octx = out.getContext('2d');
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d9c3d8');
const camera = new THREE.PerspectiveCamera(30, 1920 / 540, 0.1, 100);
const POSES = [['idle', {}], ['walk a', { phase: 0.6, amp: 1 }], ['walk b', { phase: 2.4, amp: 1 }], ['cheer', { armsUp: 1, expr: 'happy' }], ['shock', { armsUp: 0.4, expr: 'shock', squash: 1.06 }], ['wind-up', { punch: -0.6, lean: -0.4, expr: 'scream', hipsDrop: 0.1 }], ['punch', { punch: 1, lean: 0.8, expr: 'scream' }], ['crouch', { hipsDrop: 0.18, tuck: 0.3, expr: 'relief' }]];
const BPOSES = [['idle', { expr: 'grumpy' }], ['run a', { phase: 0.6, amp: 1, expr: 'chase' }], ['run b', { phase: 2.4, amp: 1, expr: 'chase' }], ['roar', { expr: 'roar', rise: 0.8 }], ['sit', { expr: 'dazed', sit: 0.7, droop: 0.5 }], ['plead', { expr: 'plead', armsOut: 0.3 }], ['tumble', { expr: 'dazed', spin: 1.2, bounce: 1.2 }], ['happy', { expr: 'happy', rise: 0.2 }]];
window.READY = false;
function row(list, build, pose, yawList, rowY, h) {
  const r = build(), R = r.R || r; scene.add(R.root); const res = [];
  list.forEach(([name, st], i) => { R.root.position.set((i - 3.5) * 1.35, 0, 0); pose(R, st); R.root.rotation.y = 0; });
  scene.remove(R.root);
}
const issues = [];
const items = [{ kind: 'person', opts: PERSONS.ben }, { kind: 'person', opts: PERSONS.ranger }, { kind: 'person', opts: PERSONS.gran }, { kind: 'bear', v: 'black' }, { kind: 'bear', v: 'polar' }];
window.renderSheet = () => {
  octx.fillStyle = '#d9c3d8'; octx.fillRect(0, 0, W, H); const CW = 240, CH = 216;
  renderer.setSize(CW * 2, CH * 2, false); camera.aspect = CW / CH; camera.updateProjectionMatrix();
  items.forEach((it, ri) => {
    const isP = it.kind === 'person', list = isP ? POSES : BPOSES;
    list.forEach(([name, st], i) => {
      while (scene.children.length) scene.remove(scene.children[0]);
      const R = isP ? buildPerson(it.opts) : buildBearCard(it.v); (isP ? posePerson : poseBearCard)(R, st); R.root.rotation.y = (i % 3 - 1) * 0.3; scene.add(R.root);
      camera.position.set(0, 1.0, 5.6); camera.lookAt(0, 0.95, 0); renderer.render(scene, camera); octx.drawImage(gl, 0, 0, CW * 2, CH * 2, i * CW, ri * CH, CW, CH);
      octx.fillStyle = '#1c1b33'; octx.font = '15px sans-serif'; octx.fillText(name, i * CW + 8, ri * CH + CH - 6);
    });
    octx.font = 'bold 20px sans-serif'; octx.fillText(isP ? it.opts.name : it.v + ' bear', 8, ri * CH + 22);
    if (isP) validatePerson(buildPerson(it.opts), POSES).forEach((m) => issues.push(`${it.opts.name}: ${m}`));
  });
  window.ISSUES = issues; console.warn('ISSUES ' + JSON.stringify(issues)); return issues;
};
window.renderFrame = () => window.renderSheet(); window.DURATION = 0.1; window.READY = true;
