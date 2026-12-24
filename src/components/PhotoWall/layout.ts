// Pure geometry for the photo wall: where each photo sits on the cylinder and what a pointer hits.
import type { Photo } from "@/lib/photos-data";

// Wall size in world units. The wall is longer than one trip around the room: photos behind the
// viewer are hidden, so walking on keeps bringing new ones until the loop closes.
export const RADIUS = 7;
export const GAP = 0.3;
export const FLOOR_CLEARANCE = 0.55;
const ROW_HEIGHT = 2.3;
// Where each row starts, so the columns never line up. Negative puts the newest photos mid-view.
const ROW_STARTS = [-1.6, -0.7, -1.2];
// How far a string of lights dips between two hooks.
export const LIGHT_SAG = 0.3;
const TAU = Math.PI * 2;

export interface Tile {
  row: number;
  angle: number;
  y: number;
  width: number;
  height: number;
}

// Wraps an angle to the half-turn either side of zero, for a full circle or a longer loop.
export function wrapAngle(angle: number, loop = TAU) {
  return angle - loop * Math.round(angle / loop);
}

// Hangs the photos in order, each on the shortest row so far, so neighbours in time stay neighbours
// on the wall. Tile numbers match photo numbers; loop is the angle after which the wall repeats.
export function buildTiles(photos: Photo[]): { tiles: Tile[]; loop: number } {
  const rows = ROW_STARTS.map((start) => ({ end: start, aspects: 0, photos: [] as number[] }));
  const aspects = photos.map(({ width, height }) => width / height);
  aspects.forEach((aspect, photo) => {
    const row = rows.reduce((a, b) => (b.end < a.end ? b : a));
    row.photos.push(photo);
    row.aspects += aspect;
    row.end += aspect * ROW_HEIGHT + GAP;
  });

  // Every row gets the same length; small height differences absorb the remainder.
  const length =
    rows.reduce((sum, row, i) => sum + row.end - ROW_STARTS[i], 0) / rows.length;
  const tiles: Tile[] = [];
  let bottom = FLOOR_CLEARANCE;
  for (let row = rows.length - 1; row >= 0; row--) {
    const height = (length - GAP * rows[row].photos.length) / rows[row].aspects;
    let x = ROW_STARTS[row];
    for (const photo of rows[row].photos) {
      const width = aspects[photo] * height;
      tiles[photo] = { row, angle: (x + width / 2) / RADIUS, y: bottom + height / 2, width, height };
      x += width + GAP;
    }
    bottom += height + GAP;
  }
  return { tiles, loop: length / RADIUS };
}

export interface Bulb {
  angle: number;
  y: number;
  seed: number;
}

// Hangs one string of lights above each row and one below the last, sagging between evenly spaced hooks.
export function buildLights(tiles: Tile[]): { bulbs: Bulb[]; wires: Bulb[][] } {
  const rows = [...new Set(tiles.map((tile) => tile.row))];
  const tops = rows.map((row) => {
    const tile = tiles.find((t) => t.row === row)!;
    return tile.y + tile.height / 2 + GAP * 0.8;
  });
  const bulbs: Bulb[] = [];
  const wires = [...tops, FLOOR_CLEARANCE - 0.06].map((hook, string) => {
    // Whole numbers of swags and bulbs keep the string seamless around the circle.
    const swags = 15 + string;
    const perSwag = 10;
    const heightAt = (at: number) => {
      const t = (at % 1) * 2 - 1;
      return hook - LIGHT_SAG * (1 - t * t);
    };
    const point = (at: number) => ({
      angle: wrapAngle(((at + string * 0.4) / swags) * TAU),
      y: heightAt(at),
      seed: ((Math.sin(at * 127.1 + string * 311.7) * 43758.5) % 1 + 1) % 1,
    });
    for (let i = 0; i < swags * perSwag; i++) bulbs.push(point((i + 0.5) / perSwag));
    return Array.from({ length: swags * 12 + 1 }, (_, i) => point(i / 12));
  });
  return { bulbs, wires };
}

// Returns the index of the tile under a point on the wall, or -1 for a gap.
export function hitTile(tiles: Tile[], loop: number, angle: number, y: number) {
  return tiles.findIndex(
    (tile) =>
      Math.abs(y - tile.y) <= tile.height / 2 &&
      Math.abs(wrapAngle(angle - tile.angle, loop)) * RADIUS <= tile.width / 2
  );
}
