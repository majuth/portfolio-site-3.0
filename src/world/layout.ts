import { ROLES } from '../content';
import type { LandmarkId } from '../content';

/** Where things are. The road runs along -z, from the title to the desk. */
export const ROOM = { x: -34, z: 10 };
export const DESK = { x: 0, z: -43 };
export const MAILBOX = { x: 19, z: -40 };
export const LANDMARKS: Record<LandmarkId, { x: number; z: number; scale: number }> = {
  shopify: { x: 5.8, z: 0, scale: 1.3 },
  td: { x: -5.2, z: -8, scale: 1.05 },
  ops: { x: 5, z: -15.5, scale: 1 },
  rccs: { x: -4.8, z: -23.5, scale: 1 },
};
export const ROAD: [number, number][] = [[0, 34], [-0.6, 22], [-0.6, 13], [-1, 4], [1.4, -3], [-1.6, -12], [2, -21], [-0.6, -29], [0, -37]];

export interface Shot {
  from: [number, number, number];
  to: [number, number, number];
  fov: number;
  moon: [number, number];
}

/** Camera framing for every stop, in scroll order. */
export function shots(portrait: boolean): Shot[] {
  const list: Shot[] = [
    portrait
      ? { from: [0, 3.6, 31], to: [0, 6.4, 0], fov: 50, moon: [0, 13] }
      : { from: [0, 3.2, 29], to: [0, 5.7, 0], fov: 42, moon: [0, 12] },
    portrait
      ? { from: [ROOM.x + 0.4, 5.6, ROOM.z + 27.5], to: [ROOM.x + 0.1, 2.5, ROOM.z], fov: 34, moon: [-20, 70] }
      : { from: [ROOM.x - 2.6, 4.7, ROOM.z + 17], to: [ROOM.x - 2.1, 2.15, ROOM.z], fov: 36, moon: [-20, 70] },
  ];
  ROLES.forEach((role, i) => {
    const { x, z, scale } = LANDMARKS[role.landmark];
    const second = i > 0 && ROLES[i - 1].landmark === role.landmark;
    const near = (second ? 0.9 : 1) * scale;
    const side = second ? x * 0.22 : 0;
    list.push(portrait
      ? { from: [x * 0.3 + side, 5.2, z + 19 * near], to: [x * 0.8, -0.9 * scale, z], fov: 40, moon: [14, 34] }
      : { from: [side, 3.4 * near, z + 11 * near], to: [x * 0.42 + side * 0.6, 1.6 * scale, z], fov: 44, moon: [x > 0 ? -7 : 24, 21] });
  });
  list.push(portrait
    ? { from: [0, 6.6, DESK.z + 22], to: [0, 0.9, DESK.z], fov: 38, moon: [-40, 60] }
    : { from: [-1.2, 5.6, DESK.z + 15], to: [-2.5, 2.3, DESK.z], fov: 39, moon: [-60, 60] });
  list.push(portrait
    ? { from: [MAILBOX.x - 0.4, 3.4, MAILBOX.z + 13], to: [MAILBOX.x, 2.6, MAILBOX.z], fov: 42, moon: [34, 15] }
    : { from: [MAILBOX.x - 4, 3, MAILBOX.z + 10], to: [MAILBOX.x - 2.4, 2.3, MAILBOX.z], fov: 42, moon: [22, 21] });
  return list;
}
