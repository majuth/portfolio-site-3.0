export interface Hold { stop: number; start: number; end: number }

/** Each section holds the camera at its stop while it fills the screen. */
export function measureHolds(): Hold[] {
  const vh = window.innerHeight;
  return [...document.querySelectorAll<HTMLElement>('[data-stop]')].map((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const half = Math.min(el.offsetHeight, vh) / 2;
    return { stop: Number(el.dataset.stop), start: top + half, end: top + el.offsetHeight - half };
  });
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
