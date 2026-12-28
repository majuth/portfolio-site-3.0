import * as T from 'three';
import { BLOCKS, DESK, LANDMARKS, MAILBOX, ROAD, ROOM } from './layout';
import { add, mat, rnd, texture, treeGeometry } from './kit';

const HORIZON = '#4b3f7d';

export function buildScenery(scene: T.Scene, light: boolean) {
  scene.fog = new T.Fog(HORIZON, 26, 112);

  // Sky
  const gradient = texture(16, 1024, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 1024);
    ([[0, '#0e1230'], [0.3, '#1b1c4a'], [0.42, '#33306b'], [0.485, '#6a4c8c'], [0.5, HORIZON], [1, HORIZON]] as const).forEach(([at, color]) => g.addColorStop(at, color));
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 1024);
  });
  const sky = new T.Mesh(new T.SphereGeometry(200, 32, 48), new T.MeshBasicMaterial({ map: gradient, side: T.BackSide, fog: false, toneMapped: false, depthWrite: false }));
  sky.renderOrder = -2;
  scene.add(sky);

  const starPoints: number[] = [];
  for (let i = 0; i < 420; i++) {
    const a = i * 2.39996;
    starPoints.push(Math.cos(a) * (20 + (i % 130)), 22 + ((i * 37) % 70), -120 - (i % 9));
  }
  const starGeometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(starPoints, 3));
  const stars = new T.Points(starGeometry, new T.PointsMaterial({ color: '#cdd6ff', size: 0.45, fog: false }));
  stars.frustumCulled = false;
  scene.add(stars);

  const moon = new T.Group();
  const halo = new T.Sprite(new T.SpriteMaterial({
    map: texture(256, 256, (c) => {
      const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,214,160,.75)');
      g.addColorStop(0.35, 'rgba(255,170,140,.28)');
      g.addColorStop(1, 'rgba(255,150,140,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    }),
    fog: false, transparent: true, depthWrite: false, toneMapped: false,
  }));
  halo.scale.set(48, 48, 1);
  halo.position.z = -1;
  moon.add(halo, new T.Mesh(new T.SphereGeometry(7, 40, 28), new T.MeshBasicMaterial({ color: '#ffe9c4', fog: false, toneMapped: false })));
  scene.add(moon);

  // Ground
  const ground = add(scene, new T.PlaneGeometry(420, 420), mat('#232a52', { roughness: 1 }), 0, -0.6, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;

  // Road
  const curve = new T.CatmullRomCurve3(ROAD.map(([x, z]) => new T.Vector3(x, 0, z)));
  const verts: number[] = [], index: number[] = [];
  const steps = 260;
  for (let i = 0; i <= steps; i++) {
    const p = curve.getPoint(i / steps), t = curve.getTangent(i / steps);
    const n = new T.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(0.75);
    verts.push(p.x - n.x, -0.55, p.z - n.z, p.x + n.x, -0.55, p.z + n.z);
    if (i < steps) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const roadGeometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  roadGeometry.setIndex(index);
  roadGeometry.computeVertexNormals();
  const road = add(scene, roadGeometry, mat('#ffb86b', { emissive: '#ff8a3c', emissiveIntensity: 0.45, side: T.DoubleSide }));
  road.castShadow = false;

  // Lanterns
  const lanterns = 15;
  const post = new T.InstancedMesh(new T.CylinderGeometry(0.04, 0.05, 1, 8), mat('#2b2f55'), lanterns);
  const bulb = new T.InstancedMesh(new T.SphereGeometry(0.13, 14, 10), mat('#ffe2a0', { emissive: '#ffc46b', emissiveIntensity: 2.2 }), lanterns);
  const pool = new T.InstancedMesh(new T.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,180,95,.26)');
      g.addColorStop(1, 'rgba(255,160,90,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  }), lanterns);
  const m = new T.Matrix4();
  for (let i = 0; i < lanterns; i++) {
    const at = (i + 0.6) / 16, p = curve.getPoint(at), t = curve.getTangent(at);
    const n = new T.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(i % 2 ? 1.25 : -1.25);
    const x = p.x + n.x, z = p.z + n.z;
    post.setMatrixAt(i, m.makeTranslation(x, -0.1, z));
    bulb.setMatrixAt(i, m.makeTranslation(x, 0.48, z));
    pool.setMatrixAt(i, m.makeTranslation(x, -0.53, z));
  }
  post.castShadow = true;
  scene.add(post, bulb, pool);

  // Forest, kept clear of the road, the room, the desk and the camera's path
  const spots: [number, number, number][] = [[-10.5, 19, 2.3], [-8.2, 15.5, 1.6], [10.8, 18.5, 2.5], [8.6, 14.5, 1.7], [-6, 8, 1.2], [10.5, 5, 1.3]];
  const tries = light ? 150 : 230;
  for (let i = 0; i < tries; i++) {
    const x = (rnd(i) - 0.5) * 84, z = 26 - rnd(i + 500) * 76;
    const near = (o: { x: number; z: number }, r: number) => Math.hypot(x - o.x, z - o.z) < r;
    if (Math.abs(x) < 7.4 || near(ROOM, 9) || (x < -22 && z > 8) || (z < -30 && Math.abs(x) < 11)) continue;
    if (near(MAILBOX, 6) || near(BLOCKS, 7) || (x > 4 && z > MAILBOX.z - 10 && z < MAILBOX.z + 17)) continue;
    if (Object.values(LANDMARKS).some((l) => near(l, 3.6))) continue;
    spots.push([x, z, 0.8 + rnd(i + 900) * 1.1]);
  }
  const trees = new T.InstancedMesh(treeGeometry(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true }), spots.length);
  spots.forEach(([x, z, s], i) => trees.setMatrixAt(i, m.compose(new T.Vector3(x, -0.6, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rnd(i) * 6), new T.Vector3(s, s, s))));
  trees.castShadow = trees.receiveShadow = true;
  scene.add(trees);

  // Mountains, lowest in the middle so the moon rises between them
  const peaks = new T.InstancedMesh(new T.ConeGeometry(1, 1, 5).toNonIndexed(), new T.MeshStandardMaterial({ color: '#46428a', roughness: 1, flatShading: true }), 40);
  for (let i = 0; i < 40; i++) {
    const x = -117 + i * 6, low = Math.abs(x) < 13;
    const h = low ? 2.6 + rnd(i + 40) * 1.6 : (9 + rnd(i + 40) * 9) * Math.min(1, 0.45 + Math.abs(x) / 46);
    const r = 5 + rnd(i) * 5;
    peaks.setMatrixAt(i, m.compose(new T.Vector3(x, h / 2 - 1, DESK.z - 21 - rnd(i + 70) * 12), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rnd(i + 9) * 6), new T.Vector3(r, h, r)));
  }
  peaks.computeBoundingSphere();
  scene.add(peaks);

  return { moon, sky };
}
