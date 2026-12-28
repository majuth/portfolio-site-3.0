import * as T from 'three';
import { ABOUT, PERSON, STOP } from '../content';
import type { LandmarkId } from '../content';
import { DESK, LANDMARKS, MAILBOX, ROOM } from './layout';
import { add, bake, ball, box, cyl, FONT, hitBox, loadImage, mat, picture, rnd, texture } from './kit';
import type { Anchors } from './kit';

export interface Place { group: T.Group; hits: T.Object3D[]; anchors: Anchors }

function plant(p: T.Object3D, x: number, y: number, z: number, scale = 1) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  p.add(g);
  cyl(g, 0.36, 0.27, 0.55, '#f1e6d6', 0, 0.28, 0);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4;
    const leaf = add(g, new T.SphereGeometry(0.34, 12, 8), i % 2 ? '#3fae74' : '#2f8f62', Math.sin(a) * 0.3, 0.93 + i * 0.09, Math.cos(a) * 0.3);
    leaf.scale.set(0.36, 1.25, 0.16);
    leaf.rotation.set(Math.cos(a) * 0.65, a, Math.sin(a) * -0.65);
  }
}

function cover(c: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / image.width, h / image.height);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.drawImage(image, x + (w - image.width * k) / 2, y, image.width * k, image.height * k);
  c.restore();
}

export async function buildRoom(): Promise<Place> {
  const g = new T.Group();
  cyl(g, 5.4, 5.8, 0.3, '#3a4380', 0, -0.15, 0, 10);
  cyl(g, 4.9, 4.9, 0.06, '#a8744f', 0, 0.03, 0, 56);
  box(g, 7.4, 4.3, 0.2, '#46569e', 0, 2.2, -2.5, 0.06);
  box(g, 7.4, 0.24, 0.26, '#f1e6d6', 0, 0.18, -2.45, 0.03);
  cyl(g, 2.3, 2.3, 0.04, '#e8a15c', -0.1, 0.08, 0.6, 56);
  cyl(g, 1.95, 1.95, 0.045, '#f6ead8', -0.1, 0.085, 0.6, 56);
  cyl(g, 1.6, 1.6, 0.05, '#d9675b', -0.1, 0.09, 0.6, 56);

  // Portrait
  const photo = await loadImage('images/headshot.jpg');
  box(g, 1.95, 1.95, 0.12, '#d9a066', -0.75, 2.8, -2.34);
  box(g, 1.76, 1.76, 0.05, '#fff8ec', -0.75, 2.8, -2.27, 0.02);
  picture(g, 1.54, 1.54, texture(800, 800, (c) => cover(c, photo, 0, 0, 800, 800)), -0.75, 2.8, -2.235);

  // Diploma
  const { education } = ABOUT;
  box(g, 1.3, 1.02, 0.1, '#5d3a27', 0.98, 3, -2.34, 0.03);
  picture(g, 1.14, 0.86, texture(912, 688, (c) => {
    c.fillStyle = '#fffaf0';
    c.fillRect(0, 0, 912, 688);
    c.strokeStyle = '#c9974f';
    c.lineWidth = 10;
    c.strokeRect(34, 34, 844, 620);
    c.fillStyle = '#1a1f3d';
    c.textAlign = 'center';
    c.font = `700 54px ${FONT}`;
    c.fillText(education.school.replace(' University', ''), 456, 170, 780);
    c.fillText('University', 456, 234);
    c.font = `500 44px ${FONT}`;
    c.fillText("Bachelor's Degree", 456, 340);
    c.fillText(education.degree, 456, 402, 780);
    c.font = `700 44px ${FONT}`;
    c.fillStyle = '#a4622a';
    c.fillText("Dean's List", 456, 540);
  }), 0.98, 3, -2.28);

  // Armchair
  const chair = new T.Group();
  chair.position.set(-1.95, 0.1, 0.1);
  chair.rotation.y = 0.5;
  g.add(chair);
  box(chair, 1.6, 0.45, 1.4, '#2fa08f', 0, 0.42, 0, 0.14);
  box(chair, 1.15, 0.26, 1.15, '#38b8a4', 0, 0.72, 0.1, 0.12);
  box(chair, 1.6, 1.45, 0.38, '#2fa08f', 0, 1.05, -0.6, 0.17);
  for (const x of [-0.72, 0.72]) box(chair, 0.34, 0.62, 1.4, '#2fa08f', x, 0.78, 0.02, 0.15);
  for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) cyl(chair, 0.05, 0.04, 0.22, '#6b4630', x, 0.1, z, 10);
  box(chair, 0.7, 0.62, 0.2, '#ffc46b', 0.05, 1.12, -0.3, 0.1).rotation.x = -0.25;

  // Lamp
  cyl(g, 0.34, 0.38, 0.07, '#2b2f55', -3.45, 0.12, -1.35);
  cyl(g, 0.035, 0.035, 2.7, '#2b2f55', -3.45, 1.45, -1.35, 10);
  const shade = add(g, new T.CylinderGeometry(0.3, 0.52, 0.6, 28, 1, true), mat('#ffe3ad', { emissive: '#ffb95e', emissiveIntensity: 1.1, side: T.DoubleSide }), -3.45, 2.85, -1.35);
  shade.castShadow = false;

  // Bookshelf
  box(g, 1.7, 3.1, 0.62, '#8a5a3b', 2.65, 1.6, -2.05, 0.04);
  for (let row = 0; row < 4; row++) {
    box(g, 1.5, 0.62, 0.5, '#5d3a27', 2.65, 0.52 + row * 0.74, -1.98, 0.02);
    let x = 1.98;
    for (let i = 0; i < [7, 4, 6, 5][row]; i++) {
      const w = 0.11 + rnd(row * 9 + i) * 0.07, h = 0.38 + rnd(row * 7 + i + 3) * 0.16;
      box(g, w, h, 0.36, ['#e2574c', '#ffc46b', '#4f7cff', '#38b8a4', '#f1e6d6', '#b06be0'][(i * 2 + row * 3) % 6], x + w / 2, 0.23 + row * 0.74 + h / 2, -1.82, 0.015);
      x += w + 0.012;
    }
  }
  ball(g, 0.21, '#e8702a', 3.08, 1.18, -1.8);
  cyl(g, 0.13, 0.1, 0.2, '#f1e6d6', 3.1, 2.55, -1.8);

  // Side table with a resume and a laptop
  cyl(g, 0.95, 0.95, 0.09, '#c98a5a', 1.35, 0.82, 0.75);
  cyl(g, 0.07, 0.07, 0.75, '#6b4630', 1.35, 0.42, 0.75, 12);
  cyl(g, 0.5, 0.55, 0.06, '#6b4630', 1.35, 0.12, 0.75);
  const paper = add(g, new T.PlaneGeometry(0.62, 0.8), mat('#ffffff', {}).clone(), 1.05, 0.875, 0.95);
  (paper.material as T.MeshStandardMaterial).map = texture(400, 520, (c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 400, 520);
    c.fillStyle = '#1a1f3d';
    c.font = `700 44px ${FONT}`;
    c.fillText(PERSON.name, 36, 70);
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 4 ? '#c3c9dc' : '#e2574c';
      c.fillRect(36, 105 + i * 32, i % 4 ? 300 - ((i * 53) % 90) : 120, i % 4 ? 11 : 14);
    }
  });
  paper.rotation.set(-Math.PI / 2, 0, 0.2);
  const laptop = new T.Group();
  laptop.position.set(1.68, 0.88, 0.55);
  laptop.rotation.y = -0.35;
  g.add(laptop);
  box(laptop, 0.82, 0.04, 0.54, '#cfd5e6', 0, 0.02, 0, 0.015);
  box(laptop, 0.82, 0.54, 0.03, '#cfd5e6', 0, 0.29, -0.33, 0.015).rotation.x = -0.2;
  picture(laptop, 0.75, 0.47, texture(300, 190, (c) => {
    c.fillStyle = '#0a66c2';
    c.fillRect(0, 0, 300, 190);
    c.fillStyle = '#fff';
    c.font = `700 110px ${FONT}`;
    c.fillText('in', 98, 134);
  }), 0, 0.295, -0.31).rotation.x = -0.2;

  plant(g, 3.95, 0.07, -0.75);
  bake(g);
  g.position.set(ROOM.x, -0.25, ROOM.z);

  const lamp = new T.PointLight('#ffb868', 26, 14);
  lamp.position.set(-3.1, 2.7, -0.9);
  g.add(lamp);
  const at = (x: number, y: number, z: number) => ({ stop: STOP.about, at: new T.Vector3(ROOM.x + x, y, ROOM.z + z) });
  return {
    group: g,
    hits: [
      hitBox(g, 'open:resume', 0.8, 0.3, 0.9, 1.0, 0.95, 1),
      hitBox(g, 'open:linkedin', 0.9, 0.7, 0.7, 1.72, 1.2, 0.45),
      hitBox(g, 'open:github', 1.7, 3.1, 0.8, 2.65, 1.6, -2),
    ],
    anchors: { resume: at(0.75, 0.98, 1.2), linkedin: at(1.85, 1.45, 0.5), github: at(2.65, 3.15, -1.9) },
  };
}

export async function buildLandmarks(): Promise<T.Group> {
  const all = new T.Group();
  const looks: Record<LandmarkId, { logo: string; color: string; crop: boolean }> = {
    rccs: { logo: 'ryerson', color: '#4f7cff', crop: false },
    ops: { logo: 'ops', color: '#2fb8a6', crop: false },
    td: { logo: 'td', color: '#38b45a', crop: true },
    shopify: { logo: 'shopify', color: '#95bf47', crop: true },
  };
  const windowGlow = mat('#ffe9a8', { emissive: '#ffd26b', emissiveIntensity: 0.9 });
  await Promise.all((Object.keys(looks) as LandmarkId[]).map(async (id) => {
    const { logo, color, crop } = looks[id], { x, z, scale } = LANDMARKS[id];
    const image = await loadImage(`images/${logo}.png`);
    const g = new T.Group();
    cyl(g, 1.9, 2.1, 0.35, '#3a4380', 0, 0.17, 0, 8);
    box(g, 2.1, 2.5, 1.2, color, 0, 1.6, -0.4, 0.08);
    box(g, 0.8, 3.4, 0.9, '#eef1ff', -1.05, 2, -0.6, 0.08);
    for (let i = 0; i < 4; i++) box(g, 0.42, 0.3, 0.05, windowGlow, -1.05, 1.1 + i * 0.62, -0.13, 0.02);
    if (id === 'shopify') {
      box(g, 0.75, 4.3, 0.9, '#dfe9c4', 1.1, 2.4, -0.75, 0.08);
      for (let i = 0; i < 6; i++) box(g, 0.4, 0.3, 0.05, windowGlow, 1.1, 1.1 + i * 0.6, -0.28, 0.02);
    }
    box(g, 1.5, 1.5, 0.1, '#ffffff', 0.12, 1.75, 0.25, 0.08);
    picture(g, 1.3, 1.3, texture(512, 512, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 512, 512);
      // The TD and Shopify files are wide, with the symbol on the left.
      if (crop) c.drawImage(image, 0, 0, image.height, image.height, 76, 76, 360, 360);
      else {
        const k = Math.min(472 / image.width, 472 / image.height);
        c.drawImage(image, 256 - (image.width * k) / 2, 256 - (image.height * k) / 2, image.width * k, image.height * k);
      }
    }), 0.12, 1.75, 0.31);
    bake(g);
    g.position.set(x, -0.6, z);
    g.rotation.y = x < 0 ? 0.42 : -0.35;
    g.scale.setScalar(scale);
    all.add(g);
  }));
  return all;
}

export function buildDesk(): Place {
  const g = new T.Group();
  box(g, 8.4, 0.25, 3.9, '#b9825a');
  for (const x of [-3.8, 3.8]) for (const z of [-1.6, 1.6]) box(g, 0.2, 2.5, 0.2, '#2a3550', x, -1.35, z);

  // Monitor
  box(g, 4.3, 2.6, 0.16, '#0b0f1a', 0, 2.05, -0.9, 0.1);
  cyl(g, 0.13, 0.16, 0.9, '#6a7690', 0, 0.5, -1);
  cyl(g, 0.7, 0.75, 0.07, '#6a7690', 0, 0.17, -0.95);
  picture(g, 4.08, 2.38, texture(1280, 746, (c) => {
    const pill = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, Math.min(18, h / 2)); c.fill(); };
    c.fillStyle = '#f4f5fb';
    c.fillRect(0, 0, 1280, 746);
    c.fillStyle = '#1a1f3d';
    c.fillRect(0, 0, 1280, 92);
    c.fillStyle = '#fff';
    c.font = `700 40px ${FONT}`;
    c.fillText('AI Article Contextualizer', 40, 60);
    pill(40, 130, 560, 576, '#ffffff');
    pill(80, 170, 380, 26, '#1a1f3d');
    for (let i = 0; i < 12; i++) pill(80, 226 + i * 37, 480 - ((i * 71) % 150), 16, i > 3 && i < 7 ? '#ffc46b' : '#d3d7e8');
    pill(740, 140, 500, 92, '#4a4fb5');
    c.fillStyle = '#fff';
    c.font = `500 30px ${FONT}`;
    c.fillText('What is the main argument?', 772, 196);
    pill(640, 262, 540, 250, '#ffffff');
    for (let i = 0; i < 4; i++) pill(676, 300 + i * 38, [460, 420, 440, 250][i], 16, '#b9bfd8');
    pill(676, 456, 190, 34, '#ffc46b');
    pill(640, 634, 600, 72, '#ffffff');
    c.fillStyle = '#7a80a0';
    c.font = `500 27px ${FONT}`;
    c.fillText('Ask about this article', 676, 680);
  }), 0, 2.05, -0.81);

  // Keyboard and mouse
  box(g, 2.3, 0.1, 0.8, '#e8ecf5', -0.1, 0.2, 0.85);
  const key = new T.BoxGeometry(0.14, 0.06, 0.13);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) add(g, key.clone(), i === 11 && j === 1 ? '#ff8a4c' : '#39476a', -1.1 + i * 0.182, 0.27, 0.58 + j * 0.18);
  box(g, 0.32, 0.12, 0.5, '#e8ecf5', 1.5, 0.2, 0.9, 0.06);

  // Basketball
  const bb = ball(g, 0.52, mat('#e8702a', { roughness: 0.75 }), -2.85, 0.65, 0.75);
  for (const [x, y] of [[0, 0], [0, Math.PI / 2], [Math.PI / 2, 0]]) {
    const seam = new T.Mesh(new T.TorusGeometry(0.521, 0.014, 6, 48), mat('#24150d'));
    seam.rotation.set(x, y, 0);
    bb.add(seam);
  }
  bb.rotation.set(0.4, 0.5, 0.2);

  // Phone running the Slack bot
  const phone = new T.Group();
  phone.position.set(2.7, 0.9, 0.75);
  phone.rotation.set(-0.2, -0.25, 0);
  g.add(phone);
  box(phone, 0.8, 1.5, 0.08, '#0b0f1a', 0, 0, 0, 0.08);
  picture(phone, 0.72, 1.4, texture(420, 816, (c) => {
    const say = (y: number, text: string, mine: boolean) => {
      c.font = `500 34px ${FONT}`;
      const w = c.measureText(text).width + 48;
      c.fillStyle = mine ? '#6c3bbf' : '#eceaf4';
      c.beginPath();
      c.roundRect(mine ? 396 - w : 24, y, w, 74, 22);
      c.fill();
      c.fillStyle = mine ? '#fff' : '#1a1f3d';
      c.fillText(text, (mine ? 396 - w : 24) + 24, y + 48);
    };
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 420, 816);
    c.fillStyle = '#4a154b';
    c.fillRect(0, 0, 420, 130);
    c.fillStyle = '#fff';
    c.font = `700 42px ${FONT}`;
    c.fillText('# general', 28, 88);
    say(170, '/help', true);
    say(270, 'Hi! Try a command', false);
    say(370, 'Hello bot', true);
    say(470, 'Hello there', false);
  }), 0, 0, 0.045);
  box(g, 0.85, 0.08, 0.5, '#6a7690', 2.7, 0.17, 0.7);

  plant(g, -3.45, 0.12, -1, 0.8);
  [['#3b82f6', 1.3], ['#f59e0b', 1.15], ['#10b981', 1.2]].forEach(([color, w], i) => box(g, w as number, 0.17, 0.8, color as string, 3.2, 0.22 + i * 0.18, -1, 0.02));
  cyl(g, 0.17, 0.15, 0.34, '#f472b6', 3.2, 0.84, -1);

  bake(g);
  g.scale.setScalar(0.8);
  g.position.set(DESK.x, 1.58, DESK.z);
  const base = new T.Group();
  cyl(base, 5.6, 6, 0.3, '#3a4380', 0, 0, 0, 10);
  bake(base);
  base.position.set(DESK.x, -0.66, DESK.z);
  const outer = new T.Group();
  outer.add(g, base);

  const at = (x: number, y: number, z: number) => ({ stop: STOP.projects, at: new T.Vector3(DESK.x + x * 0.8, 1.58 + y * 0.8, DESK.z + z * 0.8) });
  return {
    group: outer,
    hits: [
      hitBox(g, 'project:contextualizer', 4.3, 2.7, 0.5, 0, 2.05, -0.9),
      hitBox(g, 'project:basketball', 1.2, 1.2, 1.2, -2.85, 0.65, 0.75),
      hitBox(g, 'project:slackbot', 1, 1.7, 0.7, 2.7, 0.9, 0.75),
    ],
    anchors: { contextualizer: at(0, 3.5, -0.8), basketball: at(-2.85, 1.35, 0.75), slackbot: at(2.7, 1.85, 0.75) },
  };
}

export function buildMailbox(): Place {
  const g = new T.Group();
  cyl(g, 2.7, 3, 0.35, '#3a4380', 0, 0.1, 0, 9);
  box(g, 0.24, 2, 0.24, '#80593c', 0, 1.1, 0, 0.04);
  box(g, 1.1, 0.12, 0.3, '#80593c', 0, 2.05, 0, 0.03);
  // Body: a box with a half-round top, facing the viewer
  const shape = new T.Shape();
  shape.moveTo(-0.55, 0);
  shape.lineTo(0.55, 0);
  shape.lineTo(0.55, 0.55);
  shape.absarc(0, 0.55, 0.55, 0, Math.PI, false);
  shape.lineTo(-0.55, 0);
  const body = add(g, new T.ExtrudeGeometry(shape, { depth: 1.6, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 18 }), '#4f7cff', 0, 2.15, -0.85);
  const inside = new T.Shape();
  inside.moveTo(-0.44, 0.1);
  inside.lineTo(0.44, 0.1);
  inside.lineTo(0.44, 0.55);
  inside.absarc(0, 0.55, 0.44, 0, Math.PI, false);
  inside.lineTo(-0.44, 0.1);
  add(g, new T.ShapeGeometry(inside, 18), mat('#ffd894', { emissive: '#ffb347', emissiveIntensity: 0.9 }), 0, 2.15, 0.8).castShadow = false;
  body.castShadow = true;
  // Letters
  for (const [x, y, z, r] of [[-0.12, 2.52, 0.95, 0.12], [0.14, 2.62, 0.86, -0.14]]) {
    const letter = new T.Group();
    letter.position.set(x, y, z);
    letter.rotation.z = r;
    g.add(letter);
    box(letter, 0.62, 0.42, 0.03, '#ffffff', 0, 0, 0, 0.012);
    for (const s of [-1, 1]) {
      const fold = box(letter, 0.36, 0.018, 0.012, '#c3c9dc', s * 0.15, 0.09, 0.02, 0.004);
      fold.rotation.z = s * 0.62;
    }
  }
  // Flag
  box(g, 0.05, 0.75, 0.08, '#e2574c', 0.64, 2.95, 0, 0.015);
  box(g, 0.05, 0.3, 0.45, '#e2574c', 0.64, 3.2, 0.2, 0.015);
  plant(g, -1.5, 0.27, 0.5, 0.75);
  bake(g);
  g.position.set(MAILBOX.x, -0.6, MAILBOX.z);
  g.rotation.y = -0.32;
  const glow = new T.PointLight('#ffc070', 5, 9);
  glow.position.set(0, 2.7, 1.7);
  g.add(glow);
  return { group: g, hits: [hitBox(g, 'open:email', 1.4, 1.6, 2, 0, 2.7, 0)], anchors: {} };
}
