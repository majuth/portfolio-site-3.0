import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PROJECTS, SKILL_GROUPS } from '../content';
import type { Selection } from '../content';
import { ICONS } from '../icons';
import { BLOCKS, DESK } from './layout';
import { fitText } from './gallery';
import { FONT, mat, rnd, texture } from './kit';

const COLORS: Record<string, string> = {
  Ruby: '#c62b22', Rails: '#b8000f', Python: '#336fa3', TypeScript: '#2f74c0', JavaScript: '#a98a00', Java: '#cf5c12', Kotlin: '#7a4fe0',
  React: '#137e9c', Angular: '#c3002f', 'Node.js': '#3c873a', MySQL: '#2f6c8f', GraphQL: '#cf0f8f', gRPC: '#1f7f86', AWS: '#c76a00',
  Docker: '#1d74d8', LangChain: '#1c3c3c', 'OpenAI API': '#0f7a63', FAISS: '#3b57c4', Streamlit: '#d93a3f', REST: '#5b5fc7',
  Bootstrap: '#6b2fd0', HTML: '#d1431c', CSS: '#663399', Ngrok: '#1f1e37', Git: '#d8431f',
  'Claude Code': '#c4623f', Firebase: '#d9480f', SQLite: '#0f5e8c', Playwright: '#2a8a3e', Figma: '#a03be0', 'Power BI': '#a67c00',
};
/** Anything not listed above still gets a steady colour. */
const SPARE = ['#4a4fb5', '#1f7f86', '#a13670', '#2f6c8f', '#7a4fe0', '#8a5a12', '#2c7a55'];
const SIZE = 0.8;

interface Block { id: string; mesh: T.Group; spin: number; target: T.Vector3; scale: number; tilt: number }

/** 'desk' brings the picked project's skills to the desk; otherwise the platform shows a whole group. */
export type BlockMode = 'rest' | 'desk' | 'skills';

/** Skill blocks: every skill in the content gets one, and the pile resizes to fit. */
export function buildBlocks() {
  const group = new T.Group();
  const cube = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 3, 0.1);
  const faces = mergeGeometries([[0, 0], [0, Math.PI / 2], [0, Math.PI], [0, -Math.PI / 2], [-Math.PI / 2, 0], [Math.PI / 2, 0]].map(([x, y]) =>
    new T.PlaneGeometry(SIZE * 0.76, SIZE * 0.76).translate(0, 0, SIZE * 0.503).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, 0)))));
  const ids = [...new Set([...SKILL_GROUPS.flatMap((g) => g.skills), ...PROJECTS.flatMap((p) => p.skills)])];

  const blocks: Block[] = ids.map((id, i) => {
    const mesh = new T.Group();
    const face = new T.MeshStandardMaterial({ map: label(id), roughness: 0.45 });
    const shell = new T.Mesh(cube, mat('#eef0f8', { roughness: 0.4 }));
    shell.castShadow = shell.receiveShadow = true;
    mesh.add(shell, new T.Mesh(faces, face));
    mesh.traverse((o) => { o.userData.action = `skill:${id}`; });
    group.add(mesh);
    return { id, mesh, spin: Math.sin(i * 4) * 0.28, target: new T.Vector3(), scale: 1, tilt: 0 };
  });

  const byId = new Map(blocks.map((b) => [b.id, b]));

  let portrait = false;
  let selection: Selection | null = null;
  let mode: BlockMode = 'rest';

  function place(b: Block, x: number, y: number, z: number, scale: number, tilt = 0) {
    b.target.set(x, y, z);
    b.scale = scale;
    b.tilt = tilt;
    // Coming from the other platform: appear in place rather than fly across.
    if (scale && b.mesh.position.distanceTo(b.target) > 9) {
      b.mesh.position.copy(b.target);
      b.mesh.scale.setScalar(0.0001);
    }
  }

  function layout() {
    const shown = new Set<string>();
    if (mode === 'desk') {
      const used = PROJECTS.find((p) => p.id === selection?.project)?.skills ?? [];
      const scale = Math.min(portrait ? 0.92 : 1.15, 7.2 / used.length);
      used.forEach((id, i) => {
        shown.add(id);
        const b = byId.get(id)!;
        place(b, DESK.x + (portrait ? 0 : 0.2) + (i - (used.length - 1) / 2) * 1.02 * scale, portrait ? 1.3 : -0.51 + (SIZE * scale) / 2, DESK.z + 3.5, scale, portrait ? 0.12 : 0);
      });
    } else {
      const members = (SKILL_GROUPS.find((g) => g.name === selection?.group) ?? SKILL_GROUPS[0]).skills;
      const picked = mode === 'skills' ? selection?.skill : null;
      const pile = members.filter((id) => id !== picked);
      // Bigger groups get more columns and smaller blocks.
      const room = portrait ? { across: 5, rows: 4, scale: 1 } : { across: 6, rows: 3, scale: 1.12 };
      const across = Math.max(room.across, Math.ceil(members.length / room.rows));
      const scale = room.scale * (room.across / across), step = SIZE * scale;
      const x = BLOCKS.x + (portrait ? 0 : 0.5), floor = -0.41;
      pile.forEach((id, i) => {
        shown.add(id);
        const row = Math.floor(i / across), count = Math.min(across, pile.length - row * across);
        place(byId.get(id)!, x + ((i % across) - (count - 1) / 2) * 1.02 * scale + (rnd(i) - 0.5) * 0.08 * scale, floor + step / 2 + row * (step + 0.005), BLOCKS.z + 0.4 + (rnd(i + 30) - 0.5) * 0.1, scale);
      });
      if (picked && byId.has(picked)) {
        shown.add(picked);
        place(byId.get(picked)!, x, floor + Math.ceil(pile.length / across) * step + 0.95, BLOCKS.z + 0.7, 1.4, 0.18);
      }
    }
    for (const b of blocks) if (!shown.has(b.id)) b.scale = 0;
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
    setMode(value: BlockMode) { if (value === mode) return false; mode = value; layout(); return true; },
    setPortrait(value: boolean) { portrait = value; layout(); update(0, true); },
  };
}

function label(id: string) {
  return texture(256, 256, (c) => {
    c.fillStyle = COLORS[id] ?? SPARE[[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % SPARE.length];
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
      fitText(c, id, 128, 128, 206, 150, 76);
    }
  });
}
