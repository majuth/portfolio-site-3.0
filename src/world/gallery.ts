import * as T from 'three';
import { PROJECTS } from '../content';
import type { Project } from '../content';
import { WALL } from './layout';
import { bake, box, FONT, loadImage, mat, picture, texture } from './kit';

type Draw = (c: CanvasRenderingContext2D) => void;
const W = 1280, H = 746;

/** The gallery wall: one poster per project, sized to fill the space. */
export async function buildGallery(screen: T.MeshBasicMaterial) {
  const group = new T.Group();
  const wall = new T.Group();
  box(wall, WALL.width, WALL.top + 0.55, 0.2, '#46569e', 0, (WALL.top - 0.55) / 2, WALL.z, 0.06);
  box(wall, WALL.width, 0.24, 0.26, '#f1e6d6', 0, -0.36, WALL.z + 0.04, 0.03);
  group.add(bake(wall));

  const { x: half, bottom, top } = WALL.posters;
  const ratio = 1.42, gap = 0.16;
  // Try every number of columns and keep the one with the largest posters.
  let cols = 1, width = 0;
  for (let n = 1; n <= PROJECTS.length; n++) {
    const rows = Math.ceil(PROJECTS.length / n);
    const w = Math.min((half * 2 - gap * (n - 1)) / n, (((top - bottom) - gap * (rows - 1)) / rows) * ratio);
    if (w > width + 0.001) { width = w; cols = n; }
  }
  const height = width / ratio, rows = Math.ceil(PROJECTS.length / cols);
  const startY = (top + bottom) / 2 + ((rows - 1) * (height + gap)) / 2;

  const posters = await Promise.all(PROJECTS.map(async (project, i) => {
    const draw = await screenFor(project);
    const full = texture(W, H, draw);
    const row = Math.floor(i / cols), inRow = Math.min(cols, PROJECTS.length - row * cols);
    const g = new T.Group();
    g.position.set(((i % cols) - (inRow - 1) / 2) * (width + gap), startY - row * (height + gap), WALL.z + 0.16);
    const frame = mat('#f1e6d6').clone();
    box(g, width, height, 0.1, frame, 0, 0, 0, 0.03);
    const pad = Math.min(0.09, width * 0.05);
    picture(g, width - pad * 2, height - pad * 2, poster(project, full.image as HTMLCanvasElement), 0, 0, 0.056);
    g.traverse((o) => { o.userData.action = `project:${project.id}`; });
    group.add(g);
    return { id: project.id, g, frame, full, z: g.position.z };
  }));

  return {
    group,
    show(id: string) {
      for (const p of posters) {
        const on = p.id === id;
        p.g.position.z = p.z + (on ? 0.14 : 0);
        p.g.scale.setScalar(on ? 1.07 : 1);
        p.frame.color.set(on ? '#ffc46b' : '#f1e6d6');
        p.frame.emissive.set(on ? '#ff9d2e' : '#000000');
        p.frame.emissiveIntensity = 0.55;
        if (on) { screen.map = p.full; screen.needsUpdate = true; }
      }
    },
  };
}

/** Screen preview on top, name underneath. */
function poster(project: Project, preview: HTMLCanvasElement) {
  return texture(640, 450, (c) => {
    c.fillStyle = project.color;
    c.fillRect(0, 0, 640, 450);
    if (!project.image && !DRAWN[project.id]) {
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      return fitText(c, project.name, 320, 225, 560, 330, 120);
    }
    const h = 306, sw = Math.min(W, (H * 640) / h);
    const sh = (sw * h) / 640;
    c.drawImage(preview, (W - sw) / 2, 0, sw, Math.min(H, sh), 0, 0, 640, h);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    fitText(c, project.name, 320, 378, 590, 122, 64);
  });
}

/** Centre text in a box, on one or two lines, as large as it will go. */
export function fitText(c: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, height: number, max: number) {
  const words = text.split(' ');
  const options = [[text], ...words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])];
  let best = { size: 0, lines: [text] };
  for (const lines of options) {
    c.font = `700 100px ${FONT}`;
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    const size = Math.min(max, (width / widest) * 100, height / (lines.length * 1.08));
    if (size > best.size + 0.5) best = { size, lines };
  }
  c.font = `700 ${best.size}px ${FONT}`;
  c.textBaseline = 'middle';
  best.lines.forEach((l, i) => c.fillText(l, x, y + (i - (best.lines.length - 1) / 2) * best.size * 1.08));
  c.textBaseline = 'alphabetic';
}

async function screenFor(project: Project): Promise<Draw> {
  if (project.image) {
    const image = await loadImage(`images/projects/${project.image}`).catch(() => null);
    if (image) return (c) => {
      c.fillStyle = project.color;
      c.fillRect(0, 0, W, H);
      // Wide screenshots fill the screen; tall ones stand in the middle.
      const wide = image.width / image.height > 1.2;
      const k = wide ? Math.max(W / image.width, H / image.height) : (H - 60) / image.height;
      const w = image.width * k, h = image.height * k;
      c.drawImage(image, (W - w) / 2, wide ? 0 : 30, w, h);
    };
  }
  return DRAWN[project.id] ?? ((c) => {
    c.fillStyle = project.color;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff26';
    c.beginPath();
    c.arc(W * 0.85, H * 0.2, 300, 0, 7);
    c.arc(W * 0.1, H * 0.95, 240, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    fitText(c, project.name, W / 2, H / 2 - 30, W - 200, 320, 130);
    c.font = `500 40px ${FONT}`;
    c.fillText(project.skills.slice(0, 4).join('   '), W / 2, H - 110, W - 160);
  });
}

const pill = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, radius = 18) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(radius, h / 2));
  c.fill();
};

const write = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, weight = 700, align: CanvasTextAlign = 'left') => {
  c.fillStyle = color;
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align;
  c.fillText(text, x, y);
};

/** Illustrations for projects that have no screenshot. */
const DRAWN: Record<string, Draw> = {
  basketball(c) {
    c.fillStyle = '#17333f';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#0f242d';
    c.fillRect(0, 0, W, 92);
    write(c, 'Basketball Stats', 40, 60, 40, '#fff');
    pill(c, 800, 22, 440, 50, '#28505f');
    write(c, 'Search players', 830, 57, 28, '#b9d3dc', 500);
    // Player
    pill(c, 40, 124, 400, 460, '#28505f');
    c.save();
    c.beginPath();
    c.roundRect(40, 124, 400, 460, 18);
    c.clip();
    c.fillStyle = '#ffc46b';
    c.beginPath();
    c.ellipse(240, 610, 170, 180, 0, 0, 7);
    c.fill();
    c.fillStyle = '#a86a48';
    c.fillRect(205, 370, 70, 90);
    c.beginPath();
    c.arc(240, 310, 88, 0, 7);
    c.fill();
    c.fillStyle = '#2b1d1a';
    c.beginPath();
    c.arc(240, 296, 92, Math.PI, 0);
    c.fill();
    write(c, '23', 240, 560, 84, '#4a2f7a', 700, 'center');
    c.restore();
    // Averages
    [['PPG', '25.5'], ['RPG', '7.96'], ['BPG', '0.5']].forEach(([label, value], i) => {
      const x = 472 + i * 260;
      pill(c, x, 124, 248, 160, '#28505f');
      write(c, value, x + 124, 212, 72, '#ffc46b', 700, 'center');
      write(c, label, x + 124, 258, 32, '#fff', 500, 'center');
    });
    // Points by game
    pill(c, 472, 308, 768, 276, '#28505f');
    [0.55, 0.8, 0.45, 0.7, 1, 0.62, 0.86, 0.5, 0.74, 0.92].forEach((v, i) => pill(c, 508 + i * 71, 560 - v * 220, 50, v * 220, v === 1 ? '#ffc46b' : '#5fb4cc'));
    for (let i = 0; i < 2; i++) pill(c, 40, 612 + i * 62, 1200, 48, '#214553');
  },
  'course-selection'(c) {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#eef1f8';
    c.fillRect(0, 0, W, 92);
    write(c, 'RU', 40, 63, 48, '#1b4fa0');
    write(c, 'PRINT', 106, 63, 48, '#c79a00');
    ['Home', 'Courses', 'Help'].forEach((t, i) => write(c, t, 860 + i * 140, 60, 32, i ? '#6b728c' : '#1a1f3d', 500));
    const terms: [string, string[]][] = [
      ['Year 1 Sem 1', ['CPS 109', 'CPS 213', 'MTH 110', 'PCS 110']],
      ['Year 1 Sem 2', ['CPS 209', 'CPS 310', 'CPS 412', 'MTH 207']],
      ['Year 2 Sem 1', ['CMN 300', 'CPS 305', 'CPS 393', 'MTH 108']],
    ];
    terms.forEach(([term, courses], x) => {
      const left = 40 + x * 410;
      write(c, term, left + 190, 142, 34, '#1a1f3d', 700, 'center');
      [...courses, 'Add course +'].forEach((course, y) => {
        const add = y === courses.length;
        pill(c, left, 166 + y * 112, 380, 96, add ? '#dde9ff' : '#0d6efd');
        write(c, course, left + 190, 229 + y * 112, 42, add ? '#0b57cc' : '#fff', 700, 'center');
      });
    });
  },
  calculator(c) {
    c.fillStyle = '#f4f6fd';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#3700b3';
    c.fillRect(0, 0, W, 76);
    write(c, 'Calculator', 40, 52, 38, '#fff');
    write(c, '12 × 8 + 4', W - 48, 166, 72, '#1a1f3d', 700, 'right');
    c.fillStyle = '#b9c0d8';
    c.fillRect(40, 200, W - 80, 4);
    ['789÷C', '456×^', '123-(', '0.=+)'].forEach((row, y) => [...row].forEach((key, x) => {
      const operator = x === 3 || key === '=';
      const left = 40 + x * 243, top = 228 + y * 128;
      pill(c, left, top, 228, 112, operator ? '#14151c' : x === 4 ? '#c3c8d6' : '#c9d8f5', 56);
      write(c, key, left + 114, top + 76, 60, operator ? '#fff' : '#2b3a63', 700, 'center');
    }));
  },
  contextualizer(c) {
    c.fillStyle = '#f4f5fb';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#1a1f3d';
    c.fillRect(0, 0, W, 92);
    c.fillStyle = '#fff';
    c.font = `700 40px ${FONT}`;
    c.fillText('AI Article Contextualizer', 40, 60);
    pill(c, 40, 130, 560, 576, '#ffffff');
    pill(c, 80, 170, 380, 26, '#1a1f3d');
    for (let i = 0; i < 12; i++) pill(c, 80, 226 + i * 37, 480 - ((i * 71) % 150), 16, i > 3 && i < 7 ? '#ffc46b' : '#d3d7e8');
    pill(c, 740, 140, 500, 92, '#4a4fb5');
    c.fillStyle = '#fff';
    c.font = `500 30px ${FONT}`;
    c.fillText('What is the main argument?', 772, 196);
    pill(c, 640, 262, 540, 250, '#ffffff');
    for (let i = 0; i < 4; i++) pill(c, 676, 300 + i * 38, [460, 420, 440, 250][i], 16, '#b9bfd8');
    pill(c, 676, 456, 190, 34, '#ffc46b');
    pill(c, 640, 634, 600, 72, '#ffffff');
    c.fillStyle = '#7a80a0';
    c.font = `500 27px ${FONT}`;
    c.fillText('Ask about this article', 676, 680);
  },
  slackbot(c) {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#4a154b';
    c.fillRect(0, 0, 330, H);
    ['# general', '# random', '# bots'].forEach((t, i) => {
      if (i === 0) pill(c, 24, 104, 282, 64, '#7a3f7c');
      c.fillStyle = '#fff';
      c.font = `${i ? 500 : 700} 36px ${FONT}`;
      c.fillText(t, 48, 148 + i * 78);
    });
    const lines: [string, string, string][] = [['You', '/help', '#ffc46b'], ['Bot', 'Hi! Try one of my commands.', '#2fa08f'], ['You', 'Hello bot', '#ffc46b'], ['Bot', 'Hello there!', '#2fa08f']];
    lines.forEach(([who, text, color], i) => {
      const y = 60 + i * 144;
      pill(c, 380, y, 84, 84, color);
      c.fillStyle = '#1a1f3d';
      c.font = `700 36px ${FONT}`;
      c.fillText(who, 492, y + 32);
      c.font = `500 40px ${FONT}`;
      c.fillText(text, 492, y + 80);
    });
    c.strokeStyle = '#c9cce0';
    c.lineWidth = 4;
    c.strokeRect(380, 646, 850, 70);
  },
};
