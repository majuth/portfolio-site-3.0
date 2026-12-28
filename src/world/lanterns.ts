import * as T from 'three';
import { ROLES, STOP } from '../content';
import { LANDMARKS } from './layout';
import { mat, texture } from './kit';

const COUNT = 15;
const DELAY = 0.15; // Seconds after arriving before the way ahead lights up by itself
const PER_SECOND = 14;
const BY_SCROLL = 14; // Scrolling on lights it too, all of it well before the view changes
const DARK = new T.Color('#45447a'), LIT = new T.Color('#fff3d6'), GLOW = new T.Color('#ffc070');

/** Lanterns along the road. Arriving at a stop, or scrolling on from it, lights the ones ahead in turn. */
export function buildLanterns(scene: T.Scene, curve: T.CatmullRomCurve3) {
  const post = new T.InstancedMesh(new T.CylinderGeometry(0.04, 0.05, 1, 8), mat('#2b2f55'), COUNT);
  const bulb = new T.InstancedMesh(new T.SphereGeometry(0.13, 14, 10), new T.MeshBasicMaterial({ toneMapped: false }), COUNT);
  const pool = new T.InstancedMesh(new T.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), light(0.26), COUNT);
  const spots: T.Vector3[] = [];
  const m = new T.Matrix4();
  for (let i = 0; i < COUNT; i++) {
    const at = (i + 0.6) / 16, p = curve.getPoint(at), t = curve.getTangent(at);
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
  let at = -1, waited = 0, front = 0;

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

  /** How many lanterns are behind the visitor at a stop. */
  function passed(stop: number) {
    if (stop < STOP.firstRole) return 0;
    const role = ROLES[stop - STOP.firstRole];
    return role ? spots.filter((s) => s.z > LANDMARKS[role.landmark].z).length : COUNT;
  }

  /** Returns true while the lights are changing. */
  return function update(dt: number, position: number, instant: boolean) {
    const stop = Math.round(position), start = passed(stop);
    if (stop !== at) { at = stop; front = start; waited = 0; }
    waited += dt;
    if (waited > DELAY) front += dt * PER_SECOND;
    front = instant ? COUNT : Math.min(COUNT, Math.max(front, start + (COUNT - start) * (position - stop) * BY_SCROLL));
    let changing = front < COUNT;
    const k = instant ? 1 : 1 - Math.exp(-dt * 10);
    for (let i = 0; i < COUNT; i++) {
      const goal = i < Math.floor(front) ? 1 : 0;
      if (Math.abs(goal - level[i]) > 0.01) changing = true;
      level[i] += (goal - level[i]) * k;
    }
    if (changing || instant) paint();
    return changing;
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
