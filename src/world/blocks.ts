import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MAIN_BLOCKS, PROJECTS } from '../content';
import type { Selection } from '../content';
import { ICONS } from '../icons';
import { DESK } from './layout';
import { FONT, mat, rnd, texture } from './kit';

const COLORS: Record<string, string> = {
  Ruby: '#c62b22', Rails: '#b8000f', Python: '#336fa3', TypeScript: '#2f74c0', JavaScript: '#a98a00', Java: '#cf5c12', Kotlin: '#7a4fe0',
  React: '#137e9c', Angular: '#c3002f', 'Node.js': '#3c873a', MySQL: '#2f6c8f', GraphQL: '#cf0f8f', gRPC: '#1f7f86', AWS: '#c76a00',
  Docker: '#1d74d8', LangChain: '#1c3c3c', 'OpenAI API': '#0f7a63', FAISS: '#3b57c4', Streamlit: '#d93a3f', REST: '#5b5fc7',
  Bootstrap: '#6b2fd0', HTML: '#d1431c', CSS: '#663399', Ngrok: '#1f1e37', Git: '#d8431f',
};
const SIZE = 0.8;

interface Block { id: string; mesh: T.Group; home: T.Vector3; spin: number; target: T.Vector3; scale: number; tilt: number }

/** Skill blocks: a pile in front of the desk that lifts to show what was used. */
export function buildBlocks() {
  const group = new T.Group();
  const cube = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 3, 0.1);
  const faces = mergeGeometries([[0, 0], [0, Math.PI / 2], [0, Math.PI], [0, -Math.PI / 2], [-Math.PI / 2, 0], [Math.PI / 2, 0]].map(([x, y]) =>
    new T.PlaneGeometry(SIZE * 0.76, SIZE * 0.76).translate(0, 0, SIZE * 0.503).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, 0)))));
  const ids = [...new Set([...MAIN_BLOCKS, ...PROJECTS.flatMap((p) => p.skills)])];

  const blocks: Block[] = ids.map((id, i) => {
    const mesh = new T.Group();
    const face = new T.MeshStandardMaterial({ map: label(id), roughness: 0.45 });
    const shell = new T.Mesh(cube, mat('#eef0f8', { roughness: 0.4 }));
    shell.castShadow = shell.receiveShadow = true;
    mesh.add(shell, new T.Mesh(faces, face));
    mesh.traverse((o) => { o.userData.action = `skill:${id}`; });
    group.add(mesh);
    return { id, mesh, home: new T.Vector3(), spin: Math.sin(i * 4) * 0.28, target: new T.Vector3(), scale: 1, tilt: 0 };
  });

  let portrait = false;
  let selection: Selection | null = null;
  let engaged = false;

  function layout() {
    const across = 8;
    const size = portrait ? 0.74 : 1;
    const gap = 1.02 * size;
    const lifted = !engaged ? [] : selection?.kind === 'project'
      ? PROJECTS.find((p) => p.id === selection!.id)!.skills
      : selection ? [selection.id] : [];
    // Blocks left behind close up, so nothing hangs over a gap.
    const pile = MAIN_BLOCKS.filter((id) => !lifted.includes(id));
    blocks.forEach((b) => {
      const main = MAIN_BLOCKS.includes(b.id);
      const i = Math.max(0, pile.indexOf(b.id));
      const row = Math.floor(i / across), col = i % across;
      const count = Math.min(across, pile.length - row * across);
      b.home.set(
        DESK.x + (col - (count - 1) / 2) * gap + (rnd(i) - 0.5) * 0.1 + (portrait ? 0 : 0.6),
        -0.51 + (SIZE * size) / 2 + row * (SIZE * size + 0.005),
        DESK.z + 3.35 + (rnd(i + 30) - 0.5) * 0.12,
      );
      const slot = lifted.indexOf(b.id);
      if (slot < 0) {
        b.target.copy(b.home);
        b.scale = main ? size : 0;
        b.tilt = 0;
      } else if (portrait) {
        b.target.set(DESK.x + (slot - (lifted.length - 1) / 2) * 1.05, 5.5, DESK.z - 0.4);
        b.scale = 0.88;
        b.tilt = 0.25;
      } else {
        const cols = lifted.length > 3 ? 2 : 1;
        b.target.set(DESK.x + 4.1 + (slot % cols) * 1.15, 5.7 - Math.floor(slot / cols) * 1.12, DESK.z - 0.6);
        b.scale = 1;
        b.tilt = 0.25;
      }
    });
  }

  /** Move towards the targets. Returns true while anything is still moving. */
  function update(dt: number, instant = false) {
    const k = instant ? 1 : 1 - Math.exp(-dt * 6);
    let moving = false;
    for (const b of blocks) {
      const { position, scale, rotation } = b.mesh;
      if (position.distanceToSquared(b.target) > 1e-5 || Math.abs(scale.x - b.scale) > 0.002) moving = true;
      position.lerp(b.target, k);
      scale.setScalar(Math.max(0.0001, scale.x + (b.scale - scale.x) * k));
      b.mesh.visible = scale.x > 0.02;
      rotation.x += (b.tilt - rotation.x) * k;
      rotation.y += ((b.tilt ? -0.3 : b.spin) - rotation.y) * k;
    }
    return moving;
  }

  return {
    group,
    update,
    select(next: Selection) { selection = next; layout(); },
    /** Blocks only lift once the visitor has reached the desk. */
    engage(value: boolean) { if (value === engaged) return false; engaged = value; layout(); return true; },
    setPortrait(value: boolean) { portrait = value; layout(); update(0, true); },
  };
}

function label(id: string) {
  return texture(256, 256, (c) => {
    c.fillStyle = COLORS[id] ?? '#4a4fb5';
    c.beginPath();
    c.roundRect(0, 0, 256, 256, 44);
    c.fill();
    // Rounded corners sit on the block's own colour.
    c.globalCompositeOperation = 'destination-over';
    c.fillStyle = '#eef0f8';
    c.fillRect(0, 0, 256, 256);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    const icon = ICONS[id];
    if (icon) {
      c.save();
      c.translate(62, 34);
      c.scale(5.5, 5.5);
      c.fill(new Path2D(icon));
      c.restore();
      c.font = `700 35px ${FONT}`;
      c.fillText(id, 128, 222, 226);
    } else {
      const words = id.split(' ');
      c.font = `700 ${words[0].length > 5 ? 56 : 68}px ${FONT}`;
      words.forEach((w, i) => c.fillText(w, 128, 150 + (i - (words.length - 1) / 2) * 66, 226));
    }
  });
}
