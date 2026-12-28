export interface Hold { stop: number; start: number; end: number }

/** A stop holds while its section is pinned, then takes one screen of scrolling to reach the next. Sections with data-steps contain that many stops. */
export function measureHolds(): Hold[] {
  const vh = window.innerHeight;
  return [...document.querySelectorAll<HTMLElement>('[data-stop]')].flatMap((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const half = Math.min(el.offsetHeight, vh) / 2;
    const stop = Number(el.dataset.stop), steps = Number(el.dataset.steps ?? 1);
    const start = top + half, end = top + el.offsetHeight - half;
    if (steps === 1) return [{ stop, start, end }];
    return Array.from({ length: steps }, (_, i) => {
      const at = start + ((end - start) * i) / (steps - 1);
      return { stop: stop + i, start: at, end: at };
    });
  });
}

/** How far through each menu section the page is, from 0 to 1. */
export function measureFills(ids: string[]) {
  const half = window.innerHeight / 2;
  const edges = ids.map((id) => document.getElementById(id)!.getBoundingClientRect().top + window.scrollY);
  edges[0] = half; // The first and last sections can only be half scrolled.
  edges.push(document.documentElement.scrollHeight - half);
  return (scrollY: number) => ids.map((_, i) => Math.min(1, Math.max(0, (scrollY + half - edges[i]) / (edges[i + 1] - edges[i]))));
}

const ease = (t: number) => t * t * (3 - 2 * t);

/** Position along the camera stops for a scroll offset, e.g. 2.4. */
export function stopAt(holds: Hold[], scrollY: number): number {
  const p = scrollY + window.innerHeight / 2;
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
  const p = scrollY + window.innerHeight / 2, stop = Math.round(stopAt(holds, scrollY));
  const hold = holds.find((h) => h.stop === stop);
  if (!hold) return 0;
  return stop + (p <= hold.start ? 0 : p >= hold.end ? 1 : (p - hold.start) / (hold.end - hold.start));
}
