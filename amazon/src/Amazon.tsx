import React, { useMemo } from 'react';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
// @ts-ignore
import { MAT } from './chars/rig.js';
// @ts-ignore
import { buildPerson, posePerson, PERSONS } from './chars/person.js';
// @ts-ignore
import { buildBearQuad, poseBearQuad } from './chars/bearquad.js';
// @ts-ignore
import { buildAmazon } from './world.js';
// @ts-ignore
import * as TL from './timeline.js';

const EXPLORER = { ...PERSONS.ben, hat: 'flatcap', hatColor: '#c9a45c', hair: '#5a3a1e', jacket: ['#9fcb6e', '#77a852', '#527f36'], trim: '#f1e6c8', pants: '#b39465', shoes: ['#7a5230', '#47301a'], glasses: false, mustache: true, patch: false, scale: 1 };

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const { camera, scene } = useThree();
  const W = useMemo(() => {
    MAT.ctor = THREE.MeshLambertMaterial;                       // characters are lit by the sun and cast real shadows
    const world = buildAmazon(), ben = buildPerson(EXPLORER), jag = buildBearQuad('jaguar');
    ben.root.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; } }); jag.root.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
    scene.background = new THREE.Color('#9db79a'); scene.fog = new THREE.FogExp2('#aac6a6', 0.034);
    const g = new THREE.Group(); g.add(world.root, ben.root, jag.root); return { world, ben, jag, g };
  }, []);
  const cam = TL.cameraAt(t), pc = camera as THREE.PerspectiveCamera;
  pc.fov = cam.fov; pc.position.set(...(cam.p as [number, number, number])); pc.lookAt(...(cam.l as [number, number, number])); pc.rotateZ(cam.roll || 0); pc.updateProjectionMatrix();
  const yaw = (x: number, z: number) => Math.atan2(cam.p[0] - x, cam.p[2] - z) * 0.85;
  const b = TL.ben(t), j = TL.jag(t);
  W.ben.root.position.set(b.x, 0, b.z); W.ben.root.rotation.y = yaw(b.x, b.z); W.ben.root.scale.set(b.flip, 1, 1); posePerson(W.ben, b); W.ben.head.rotation.y = b.look * 0.55; W.ben.head.position.x = b.look * 0.035;
  W.jag.root.visible = !j.hidden; W.jag.root.position.set(j.x, 0, j.z); W.jag.root.rotation.y = yaw(j.x, j.z); W.jag.root.scale.set(1.28 * j.flip, 0.74, 1); W.jag.head.scale.set(0.8 / 1.0, 1.0, 1); poseBearQuad(W.jag, j);
  W.world.update(t, b.x);
  return <primitive object={W.g} />;
};

const Subs: React.FC<{ t: number }> = ({ t }) => {
  const s = TL.SUBS.find((x: any) => t >= x[0] && t < x[1]); if (!s) return null;
  return <div style={{ position: 'absolute', left: 60, right: 60, top: '66%', textAlign: 'center', font: '800 78px "Thonburi","Sukhumvit Set","Noto Sans Thai",sans-serif', color: '#fff', WebkitTextStroke: '14px rgba(15,10,25,.95)', paintOrder: 'stroke fill', lineHeight: 1.25 }}>{s[2]}</div>;
};

export const Amazon: React.FC = () => {
  const frame = useCurrentFrame(), { width, height, fps } = useVideoConfig(), t = frame / fps, fx = TL.fx(t);
  const fade = Math.max(0, (t - 11.7) / 0.3);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: `blur(${fx.blur}px)`, transform: `translateX(${fx.tx}px) scale(${fx.sc})` }}>
        <ThreeCanvas width={width} height={height} shadows camera={{ fov: 60, position: [0, 1, 5], near: 0.05, far: 220 }} gl={{ antialias: true }}>
          <Scene t={t} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(255,248,220,${fx.flash})` }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(10,25,10,.45) 100%)' }} />
      <Subs t={t} />
      <div style={{ position: 'absolute', right: 30, top: 140, font: '600 24px "Thonburi",sans-serif', color: 'rgba(255,255,255,.75)', WebkitTextStroke: '5px rgba(0,0,0,.5)', paintOrder: 'stroke fill' }}>ภาพจำลอง</div>
      {t > 10.9 && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 150, textAlign: 'center', font: '600 26px "Helvetica Neue",sans-serif', color: 'rgba(255,255,255,.8)', WebkitTextStroke: '5px rgba(0,0,0,.5)', paintOrder: 'stroke fill' }}>ที่มา: Wikipedia – Jaguar</div>}
      <AbsoluteFill style={{ background: `rgba(10,20,10,${fade})` }} />
    </AbsoluteFill>
  );
};
