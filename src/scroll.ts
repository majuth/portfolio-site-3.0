export interface Hold { stop: number; start: number; end: number }

/**
 * The height of one screen, as CSS 100vh. Not window.innerHeight: on phones that changes
 * whenever the browser's address bar shows or hides, which would move everything mid-scroll.
 */
let screen = window.innerHeight;
export function measureScreen() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;top:0;height:100vh;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  screen = probe.offsetHeight || window.innerHeight;
  probe.remove();
}

/** For a section with several steps: the scroll length of each, and how much of that is a pause. */
function pace(el: HTMLElement, steps: number) {
  const each = el.offsetHeight / steps;
  return { each, pause: Math.max(0, each - screen) };
}

/** For each section with several steps, which one a scroll offset is on, e.g. 1.4 when moving from the second to the third. */
export function measureSteps() {
  return [...document.querySelectorAll<HTMLElement>('[data-steps]')].map((el) => {
    const steps = Number(el.dataset.steps), { each, pause } = pace(el, steps);
    const top = el.getBoundingClientRect().top + window.scrollY;
    return { el, at(scrollY: number) {
      const scrolled = Math.max(0, scrollY - top), i = Math.floor(scrolled / each);
      return Math.min(steps - 1, i + Math.max(0, scrolled - i * each - pause) / (each - pause));
    } };
  });
}

/**
 * Where each section's content belongs on screen, in pixels from the top: the same places as `position: sticky`.
 * Safari on iPhone scrolls sticky content first and corrects it a moment later, so it shakes as it locks into place.
 */
export function measurePins() {
  return [...document.querySelectorAll<HTMLElement>('.pin')].map((el) => {
    const section = el.closest('section')!, top = section.getBoundingClientRect().top + window.scrollY;
    const end = top + section.offsetHeight - el.offsetHeight;
    return { el, at: (scrollY: number) => scrollY < top ? top - scrollY : Math.min(0, end - scrollY) };
  });
}

/** A stop holds while its section is pinned, then takes one screen of scrolling to reach the next. Sections with data-steps contain that many stops. */
export function measureHolds(): Hold[] {
  const vh = screen;
  return [...document.querySelectorAll<HTMLElement>('[data-stop]')].flatMap((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const half = Math.min(el.offsetHeight, vh) / 2;
    const stop = Number(el.dataset.stop), steps = Number(el.dataset.steps ?? 1);
    const start = top + half, end = top + el.offsetHeight - half;
    if (steps === 1) return [{ stop, start, end }];
    const { each, pause } = pace(el, steps);
    return Array.from({ length: steps }, (_, i) => ({ stop: stop + i, start: start + each * i, end: start + each * i + pause }));
  });
}

/** How far through each menu section the page is, from 0 to 1. */
export function measureFills(ids: string[]) {
  const half = screen / 2;
  const edges = ids.map((id) => document.getElementById(id)!.getBoundingClientRect().top + window.scrollY);
  edges[0] = half; // The first and last sections can only be half scrolled.
  edges.push(document.documentElement.scrollHeight - half);
  return (scrollY: number) => ids.map((_, i) => Math.min(1, Math.max(0, (scrollY + half - edges[i]) / (edges[i + 1] - edges[i]))));
}

const ease = (t: number) => t * t * (3 - 2 * t);

/** Position along the camera stops for a scroll offset, e.g. 2.4. */
export function stopAt(holds: Hold[], scrollY: number): number {
  const p = scrollY + screen / 2;
  if (!holds.length || p <= holds[0].end) return holds[0]?.stop ?? 0;
  for (let i = 0; i < holds.length - 1; i++) {
    const a = holds[i], b = holds[i + 1];
    if (p <= a.end) return a.stop;
    if (p < b.start) {
      const t = (p - a.end) / (b.start - a.end);
      return a.stop + (b.stop - a.stop) * ease(Math.min(1, Math.max(0, (t - 0.1) / 0.8)));
    }
  }
  return holds[holds.length - 1].stop;
}

/** The nearest stop plus how far its pause has been scrolled. Grows steadily down the page. */
export function wayAt(holds: Hold[], scrollY: number): number {
  const p = scrollY + screen / 2, stop = Math.round(stopAt(holds, scrollY));
  const hold = holds.find((h) => h.stop === stop);
  if (!hold) return 0;
  return stop + (p <= hold.start ? 0 : p >= hold.end ? 1 : (p - hold.start) / (hold.end - hold.start));
}
