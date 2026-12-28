import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Small building kit: everything in the world is made from these shapes. */
const materials = new Map<string, T.MeshStandardMaterial>();
export function mat(color: string, options: T.MeshStandardMaterialParameters = {}) {
  const key = color + JSON.stringify(options);
  let m = materials.get(key);
  if (!m) materials.set(key, (m = new T.MeshStandardMaterial({ color, roughness: 0.6, ...options })));
  return m;
}
type Paint = string | T.Material;

export function add(parent: T.Object3D, geometry: T.BufferGeometry, paint: Paint, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, typeof paint === 'string' ? mat(paint) : paint);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export const box = (p: T.Object3D, w: number, h: number, d: number, paint: Paint, x = 0, y = 0, z = 0, radius = 0.05) =>
  add(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)), paint, x, y, z);
export const cyl = (p: T.Object3D, top: number, bottom: number, h: number, paint: Paint, x = 0, y = 0, z = 0, sides = 32) =>
  add(p, new T.CylinderGeometry(top, bottom, h, sides), paint, x, y, z);
export const ball = (p: T.Object3D, r: number, paint: Paint, x = 0, y = 0, z = 0) =>
  add(p, new T.SphereGeometry(r, 24, 16), paint, x, y, z);

/** A flat picture that ignores lighting: screens, signs, photos. */
export function picture(p: T.Object3D, w: number, h: number, map: T.Texture, x = 0, y = 0, z = 0) {
  const mesh = add(p, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }), x, y, z);
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}

export function texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const FONT = '"Google Sans", system-ui, sans-serif';

export function loadImage(path: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${path}`));
    image.src = import.meta.env.BASE_URL + path;
  });
}

/** Repeatable "random" numbers, so the forest is the same on every visit. */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Merge a finished group into one mesh per material, to keep draw calls low. */
export function bake(group: T.Group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const batches = new Map<string, { material: T.Material; shadow: boolean; parts: T.BufferGeometry[] }>();
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const material = o.material as T.Material;
    const key = material.uuid + o.castShadow;
    const source = o.geometry as T.BufferGeometry;
    const part = source.index ? source.toNonIndexed() : source.clone();
    for (const name of Object.keys(part.attributes)) if (!['position', 'normal', 'uv'].includes(name)) part.deleteAttribute(name);
    part.clearGroups();
    part.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld));
    if (!batches.has(key)) batches.set(key, { material, shadow: o.castShadow, parts: [] });
    batches.get(key)!.parts.push(part);
    source.dispose();
  });
  group.clear();
  for (const { material, shadow, parts } of batches.values()) {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    group.add(mesh);
    parts.forEach((g) => g.dispose());
  }
  return group;
}

export function treeGeometry() {
  const parts: T.BufferGeometry[] = [];
  const push = (g: T.BufferGeometry, color: string, y: number) => {
    const part = g.toNonIndexed();
    part.translate(0, y, 0);
    part.computeVertexNormals();
    const c = new T.Color(color), n = part.attributes.position.count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    part.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(part);
  };
  push(new T.CylinderGeometry(0.08, 0.11, 0.5, 7), '#80593c', 0.25);
  push(new T.ConeGeometry(0.55, 0.8, 9), '#2f8f62', 0.75);
  push(new T.ConeGeometry(0.42, 0.7, 9), '#39a571', 1.2);
  push(new T.ConeGeometry(0.28, 0.55, 9), '#4cbb84', 1.6);
  return mergeGeometries(parts);
}

export type Anchors = Record<string, { stop: number; at: T.Vector3 }>;
/** An invisible box that makes an object clickable. */
export function hitBox(p: T.Object3D, action: string, w: number, h: number, d: number, x: number, y: number, z: number) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d));
  mesh.visible = false;
  mesh.position.set(x, y, z);
  mesh.userData.action = action;
  p.add(mesh);
  return mesh;
}
