// Pure geometry for the photo wall: where each photo sits on the cylinder and what a pointer hits.
import type { Photo } from "@/lib/photos-data";

// Wall size in world units; the photo set repeats three times around the full circle.
export const RADIUS = 7;
export const REPEATS = 3;
export const GAP = 0.3;
export const FLOOR_CLEARANCE = 0.55;
const TAU = Math.PI * 2;

// Fraction of one photo each row is shifted by, so the columns never line up.
const ROW_OFFSETS = [0, 0.45, 0.2];

export interface Tile {
  photo: number;
  row: number;
  angle: number;
  y: number;
  width: number;
  height: number;
}

// Wraps an angle to the range -PI to PI.
export function wrapAngle(angle: number) {
  return angle - TAU * Math.round(angle / TAU);
}

// Sizes every row so its photos exactly fill one repeat of the circle, then places all copies.
export function buildTiles(photos: Photo[], rows: string[][]): Tile[] {
  const span = (TAU * RADIUS) / REPEATS;
  const tiles: Tile[] = [];
  let bottom = FLOOR_CLEARANCE;

  for (let row = rows.length - 1; row >= 0; row--) {
    const items = rows[row].map((id) => {
      const photo = photos.findIndex((p) => p.id === id);
      if (photo < 0) throw new Error(`Unknown photo "${id}" in wall row ${row}`);
      return { photo, aspect: photos[photo].width / photos[photo].height };
    });
    const totalAspect = items.reduce((sum, item) => sum + item.aspect, 0);
    const height = (span - GAP * items.length) / totalAspect;

    for (let repeat = 0; repeat < REPEATS; repeat++) {
      let x = repeat * span + (ROW_OFFSETS[row % ROW_OFFSETS.length] * span) / items.length;
      for (const { photo, aspect } of items) {
        const width = aspect * height;
        const angle = wrapAngle((x + width / 2) / RADIUS);
        tiles.push({ photo, row, angle, y: bottom + height / 2, width, height });
        x += width + GAP;
      }
    }
    bottom += height + GAP;
  }
  return tiles;
}

// Returns the index of the tile under a point on the wall, or -1 for a gap.
export function hitTile(tiles: Tile[], angle: number, y: number) {
  return tiles.findIndex(
    (tile) =>
      Math.abs(y - tile.y) <= tile.height / 2 &&
      Math.abs(wrapAngle(angle - tile.angle)) * RADIUS <= tile.width / 2
  );
}

// Finds the copy of a photo that needs the least turning to face the viewer.
export function nearestTile(tiles: Tile[], photo: number, rotation: number) {
  let best = -1;
  let bestTurn = Infinity;
  tiles.forEach((tile, index) => {
    if (tile.photo !== photo) return;
    const turn = Math.abs(wrapAngle(tile.angle + rotation));
    if (turn < bestTurn) {
      best = index;
      bestTurn = turn;
    }
  });
  return best;
}
