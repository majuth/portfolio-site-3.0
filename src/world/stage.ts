import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LINKS, PROJECTS, STOP } from '../content';
import { buildBlocks } from './blocks';
import { buildScreens } from './screens';
import { buildScenery } from './scenery';
import { buildBlockStand, buildDesk, buildLandmarks, buildMailbox, buildRoom } from './places';
import { DESK, shots } from './layout';
import type { Shot } from './layout';
import type { Anchors } from './kit';

export interface Stage {
  /** `way` is the stop plus how far its pause has been scrolled; it drives the lanterns. */
  goTo(position: number, way: number): void;
  jumpTo(position: number): void;
  dispose(): void;
}
interface Handlers { onOpen(url: string): void; onLost(): void }

/** Aspect ratios the shots were framed for. */
const FRAMED = { portrait: 0.474, landscape: 1.526 };
const PORTRAIT_BELOW = 0.9;

export async function createStage(canvas: HTMLCanvasElement, fade: HTMLElement, on: Handlers): Promise<Stage> {
  const phone = matchMedia('(pointer: coarse)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // The world is static, so shadows are drawn once.

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.3, 420);
  const env = new T.PMREMGenerator(renderer);
  scene.environment = env.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  env.dispose();

  const sun = new T.DirectionalLight('#ffd9b0', 2.6);
  sun.target.position.set(0, 0, -11);
  sun.position.copy(sun.target.position).add(new T.Vector3(-24, 48, 30));
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(phone ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 46, bottom: -46, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  const violet = new T.PointLight('#7c5cff', 120);
  violet.position.set(6, 8, -12);
  const deskGlow = new T.PointLight('#ffb27a', 34, 18);
  deskGlow.position.set(3, 5.5, DESK.z + 4.5);
  scene.add(violet, deskGlow);

  // Signs and screens are drawn with the site font, so wait for it briefly.
  await Promise.race([
    Promise.all(['500 20px "Google Sans"', '700 20px "Google Sans"'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  const { moon, sky, lanterns } = buildScenery(scene, phone);
  const [room, landmarks] = await Promise.all([buildRoom(), buildLandmarks()]);
  const desk = buildDesk(), mailbox = buildMailbox(), blocks = buildBlocks();
  const screens = await buildScreens(desk.screen);
  // Hidden behind the title so the opening view stays uncluttered.
  const beyondTitle = [landmarks, desk.group, buildBlockStand(), blocks.group, mailbox.group];
  scene.add(room.group, ...beyondTitle);
  const anchors: Anchors = room.anchors;
  const clickable = [...room.hits, ...mailbox.hits];

  let list: Shot[] = [], framed = FRAMED.landscape, width = 1, height = 1;
  let position = 0, goal = 0, way = 0, jump = 0; // jump: 0 none, >0 fading out, <0 fading in
  let blocksMoving = true, shown = -1, frame = 0, last = 0;
  const pointer = { x: 0, y: 0, atX: 0, atY: 0 };
  const from = new T.Vector3(), to = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const portrait = width / height < PORTRAIT_BELOW;
    renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    list = shots(portrait, width < 600 ? T.MathUtils.clamp((880 - height) / 160, 0, 1) : 0);
    framed = portrait ? FRAMED.portrait : FRAMED.landscape;
    blocks.setPortrait(portrait);
    renderer.shadowMap.needsUpdate = true;
    wake();
  }

  function placeCamera() {
    const i = Math.min(list.length - 2, Math.floor(position));
    let t = position - i;
    let cover = 0;
    // The room is off the road, so title to about is a dissolve, not a flight.
    if (i === STOP.title) {
      cover = Math.max(0, 1 - Math.abs(t - 0.5) * 3.2);
      t = t < 0.5 ? 0 : 1;
    } else if (still.matches && list[i] !== list[i + 1]) {
      cover = Math.max(0, 1 - Math.abs(t - 0.5) * 3.2);
      t = t < 0.5 ? 0 : 1;
    }
    if (jump) cover = Math.max(cover, 1 - Math.abs(jump));
    const p = list[i], q = list[i + 1];
    from.fromArray(p.from).lerp(a.fromArray(q.from), t);
    to.fromArray(p.to).lerp(b.fromArray(q.to), t);
    if (i === STOP.title && !still.matches) from.z -= position < 0.5 ? position * 9 : (position - 1) * -4;
    if (i === STOP.about) from.y += Math.sin(Math.PI * t) * 5; // Clear the treetops
    from.x += pointer.atX * 0.45;
    from.y -= pointer.atY * 0.25;
    camera.position.copy(from);
    camera.lookAt(to);
    const base = T.MathUtils.lerp(p.fov, q.fov, t);
    // Keep the framed width visible on screens narrower than the shot.
    const half = Math.tan(T.MathUtils.degToRad(base / 2)) * Math.max(1, framed / camera.aspect);
    camera.fov = T.MathUtils.radToDeg(Math.atan(half)) * 2;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    moon.position.set(T.MathUtils.lerp(p.moon[0], q.moon[0], t), T.MathUtils.lerp(p.moon[1], q.moon[1], t), -110);
    sky.position.set(from.x, 0, from.z);
    fade.style.opacity = cover.toFixed(3);
    for (const g of beyondTitle) g.visible = position >= 0.5;
  }

  let tags: HTMLElement[] = [];
  function placeLabels() {
    if (!tags.length) tags = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
    for (const tag of tags) {
      const anchor = anchors[tag.dataset.anchor!];
      const roomInPortrait = anchor.stop === STOP.about && framed === FRAMED.portrait; // Phones use buttons there
      const near = Math.abs(position - anchor.stop) < 0.12 && !jump && !roomInPortrait;
      tag.style.visibility = near ? 'visible' : 'hidden';
      if (!near) continue;
      a.copy(anchor.at).project(camera);
      const half = tag.offsetWidth / 2 + 6;
      const x = T.MathUtils.clamp(((a.x + 1) / 2) * width, half, width - half);
      tag.style.transform = `translate(${x.toFixed(1)}px, ${(((1 - a.y) / 2) * height).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  let resting = true;
  function tick(now: number) {
    frame = 0;
    // After a rest, start with a normal frame instead of counting the time spent still.
    const dt = resting ? 1 / 60 : Math.min(0.05, (now - last) / 1000);
    last = now;
    let busy = false;

    if (jump) {
      const before = jump;
      jump -= dt * 3.2;
      if (before > 0 && jump <= 0.02) { position = goal; jump = -0.02; }
      if (jump <= -1) jump = 0;
      busy = true;
    } else if (Math.abs(goal - position) > 0.0005) {
      position = still.matches ? goal : position + (goal - position) * (1 - Math.exp(-dt * 5));
      busy = true;
    } else position = goal;

    const drift = 1 - Math.exp(-dt * 4);
    pointer.atX += (pointer.x - pointer.atX) * drift;
    pointer.atY += (pointer.y - pointer.atY) * drift;
    if (Math.abs(pointer.x - pointer.atX) + Math.abs(pointer.y - pointer.atY) > 0.002) busy = true;

    if (blocksMoving) {
      blocksMoving = blocks.update(dt, still.matches);
      if (!blocksMoving) renderer.shadowMap.needsUpdate = true;
      busy = true;
    }
    const stop = Math.round(position);
    if (stop !== shown) {
      shown = stop;
      blocks.setStop(stop);
      screens.show(PROJECTS[T.MathUtils.clamp(stop - STOP.projects, 0, PROJECTS.length - 1)].id);
      blocksMoving = busy = true;
    }
    if (lanterns(dt, way, still.matches)) busy = true;
    placeCamera();
    placeLabels();
    renderer.render(scene, camera);
    resting = !busy;
    if (busy) wake();
  }
  /** Position counted in different views, since every project shares one. */
  function view(at: number) {
    let n = 0;
    for (let i = 1; i <= Math.ceil(at); i++) if (list[i] !== list[i - 1]) n += Math.min(1, at - i + 1);
    return n;
  }
  /** Draw another frame. Nothing runs while the page is still. */
  function wake() {
    if (!frame) { frame = requestAnimationFrame(tick); }
  }

  // Picking
  const ray = new T.Raycaster();
  function actionAt(x: number, y: number): string | null {
    ray.setFromCamera(new T.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
    for (const hit of ray.intersectObjects(clickable, true)) {
      let shown: T.Object3D | null = hit.object.parent;
      while (shown && shown.visible) shown = shown.parent;
      const action = hit.object.userData.action as string | undefined;
      if (shown || !action) continue;
      const stop = Math.round(position);
      if (stop === (action === 'open:email' ? STOP.contact : STOP.about)) return action;
    }
    return null;
  }
  const onBackground = (e: Event) => { const t = e.target as HTMLElement; return t === canvas || t === document.body || t === document.documentElement || t.tagName === 'MAIN' || t.tagName === 'SECTION' || t.classList.contains('app'); };
  function click(e: MouseEvent) {
    if (!onBackground(e)) return;
    const [kind, id] = actionAt(e.clientX, e.clientY)?.split(':') ?? [];
    if (kind === 'open') {
      if (id === 'email') location.href = LINKS.email;
      else on.onOpen(LINKS[id as 'resume' | 'linkedin' | 'github']);
    }
  }
  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return;
    if (!still.matches) {
      pointer.x = (e.clientX / width) * 2 - 1;
      pointer.y = (e.clientY / height) * 2 - 1;
      wake();
    }
    canvas.style.cursor = onBackground(e) && actionAt(e.clientX, e.clientY) ? 'pointer' : '';
  }
  function lost(e: Event) { e.preventDefault(); on.onLost(); }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener('click', click);
  window.addEventListener('pointermove', move, { passive: true });
  canvas.addEventListener('webglcontextlost', lost);
  resize();
  warmUp();

  /** Draw everything once while the canvas is still hidden, so nothing has to be prepared in the middle of a scroll. */
  function warmUp() {
    const shownBefore = new Map<T.Object3D, boolean>(), culled: T.Object3D[] = [];
    placeCamera();
    // Hiding a group also removes its lights, which needs its own set of shaders. So draw with the groups hidden, then shown.
    scene.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
    for (const g of beyondTitle) g.visible = false;
    renderer.render(scene, camera);
    scene.traverse((o) => { shownBefore.set(o, o.visible); o.visible = true; });
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    for (const t of screens.textures) renderer.initTexture(t);
    shownBefore.forEach((v, o) => { o.visible = v; });
    for (const o of culled) o.frustumCulled = true;
    renderer.shadowMap.needsUpdate = true;
  }

  return {
    goTo(next, nextWay) {
      const leap = Math.abs(view(next) - view(goal));
      goal = next;
      way = nextWay;
      // Long jumps from the menu cut through a fade instead of racing past everything.
      // Only for one big leap: a fast flick arrives as many small steps.
      if (!jump && leap > 1.7) jump = 1;
      wake();
    },
    jumpTo(next) { position = goal = next; jump = 0; wake(); },
    dispose() {
      cancelAnimationFrame(frame);
      frame = -1;
      observer.disconnect();
      window.removeEventListener('click', click);
      window.removeEventListener('pointermove', move);
      canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse((o) => {
        if (!(o instanceof T.Mesh || o instanceof T.Points)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as T.MeshBasicMaterial[]) { m.map?.dispose(); m.dispose(); }
      });
      renderer.dispose();
    },
  };
}
