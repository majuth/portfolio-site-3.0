import * as T from 'three';
import { ROLES } from '../content';
import { DESK, LANDMARKS } from './layout';
import { mat, texture } from './kit';

const COUNT = 24;
const DARK = new T.Color('#45447a'), LIT = new T.Color('#fff3d6'), GLOW = new T.Color('#ffc070');

/** Lanterns along the road. Scrolling lights them one by one, and scrolling back puts them out. */
export function buildLanterns(scene: T.Scene, curve: T.CatmullRomCurve3) {
  const post = new T.InstancedMesh(new T.CylinderGeometry(0.04, 0.05, 1, 8), mat('#2b2f55'), COUNT);
  const bulb = new T.InstancedMesh(new T.SphereGeometry(0.13, 14, 10), new T.MeshBasicMaterial({ toneMapped: false }), COUNT);
  const pool = new T.InstancedMesh(new T.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), light(0.26), COUNT);
  const spots: T.Vector3[] = [];
  const m = new T.Matrix4();
  for (let i = 0; i < COUNT; i++) {
    const at = (i + 0.6) / (COUNT + 1), p = curve.getPoint(at), t = curve.getTangent(at);
    const n = new T.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(i % 2 ? 1.25 : -1.25);
    const x = p.x + n.x, z = p.z + n.z;
    spots.push(new T.Vector3(x, 0.48, z));
    post.setMatrixAt(i, m.makeTranslation(x, -0.1, z));
    bulb.setMatrixAt(i, m.makeTranslation(x, 0.48, z));
    pool.setMatrixAt(i, m.makeTranslation(x, -0.53, z));
  }
  post.castShadow = true;
  const { map } = light(0.6);
  const halo = new T.Points(
    new T.BufferGeometry().setFromPoints(spots).setAttribute('color', new T.Float32BufferAttribute(new Float32Array(COUNT * 3), 3)),
    new T.PointsMaterial({ map, size: 1.9, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false }),
  );
  scene.add(post, bulb, pool, halo);

  const level = new Float32Array(COUNT);
  const color = new T.Color();
  let front = -1;

  function paint() {
    const glow = halo.geometry.getAttribute('color') as T.BufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      bulb.setColorAt(i, color.lerpColors(DARK, LIT, level[i]));
      pool.setColorAt(i, color.setScalar(level[i]));
      color.copy(GLOW).multiplyScalar(level[i]);
      glow.setXYZ(i, color.r, color.g, color.b);
    }
    bulb.instanceColor!.needsUpdate = pool.instanceColor!.needsUpdate = glow.needsUpdate = true;
  }
  paint();

  // How many are lit on reaching each stop. The title lights the whole road; each role lights the way to the next.
  const lit = [1, COUNT, ...ROLES.map((role, i) => {
    const z = LANDMARKS[role.landmark].z;
    const next = LANDMARKS[ROLES[i + 1]?.landmark]?.z ?? DESK.z;
    const second = ROLES[i - 1]?.landmark === role.landmark;
    const from = second ? (z + next) / 2 : z;
    return spots.filter((s) => s.z > from).length;
  }), COUNT];

  /** `way` is the stop plus how far its pause has been scrolled. Returns true while the lights are changing. */
  return function update(dt: number, way: number, instant: boolean) {
    const last = lit.length - 1, i = Math.min(last - 1, Math.floor(way));
    const goal = instant ? COUNT : way >= last ? COUNT : lit[i] + (lit[i + 1] - lit[i]) * (way - i);
    if (Math.abs(goal - front) < 0.005) return false;
    front = instant || front < 0 ? goal : front + (goal - front) * (1 - Math.exp(-dt * 12));
    if (Math.abs(goal - front) < 0.01) front = goal;
    for (let n = 0; n < COUNT; n++) level[n] = Math.min(1, Math.max(0, front - n));
    paint();
    return front !== goal;
  };
}

/** Soft round light that adds to what is behind it. */
function light(strength: number) {
  return new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, `rgba(255,180,95,${strength})`);
      g.addColorStop(1, 'rgba(255,160,90,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
  });
}
