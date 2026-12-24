// Pure geometry for the photo wall: strings of lights, the prints clipped to them, and what a pointer hits.
import type { Photo } from "@/lib/photos-data";

// Wall size in world units. The wall is longer than one trip around the room: photos behind the
// viewer are hidden, so walking on keeps bringing new ones until the loop closes.
export const RADIUS = 7;
export const GAP = 0.32;
export const FLOOR_CLEARANCE = 0.5;
// White edge around each print.
export const BORDER = 0.07;
// Space between the string and the top of a print; the clip bridges it.
export const DROP = 0.05;
// Photo height without its border, and the space between a print and the string below it.
const PHOTO_HEIGHT = 1.84;
const ROW_GAP = 0.2;
// How far a string dips between two hooks, and about how many prints hang between them.
const SAG = 0.34;
const PRINTS_PER_SWAG = 3;
// Prints hang a little crooked, but never so much that neighbours touch.
const MAX_TILT = 0.06;
// Prints wider than this hang from two clips.
const TWO_CLIP_WIDTH = 2.05;
// Where each row starts, so the columns never line up. Negative puts the newest photos mid-view.
const ROW_STARTS = [-1.6, -0.7, -1.2];
// Space between two bulbs, and how close one may come to a clip.
const BULB_SPACING = 0.42;
const CLIP_CLEARANCE = 0.13;
const TAU = Math.PI * 2;

export interface Tile {
  row: number;
  angle: number;
  y: number;
  width: number;
  height: number;
  tilt: number;
  // Distance of each clip from the middle of the print.
  clips: number[];
}

// A fixed point of a string, measured along the wall: a hook, or a clip holding a print.
export interface Knot {
  x: number;
  y: number;
  clip: boolean;
}

// Repeatable number from 0 to 1, so the wall looks the same on every visit.
const random = (seed: number) => (((Math.sin(seed * 127.1) * 43758.5) % 1) + 1) % 1;

// Wraps an angle to the half-turn either side of zero, for a full circle or a longer loop.
export function wrapAngle(angle: number, loop = TAU) {
  return angle - loop * Math.round(angle / loop);
}

// Hangs the photos in order, each on the shortest row so far, so neighbours in time stay neighbours
// on the wall. Tile numbers match photo numbers; loop is the angle after which the wall repeats.
export function buildTiles(photos: Photo[]): { tiles: Tile[]; strings: Knot[][]; loop: number } {
  const rows = ROW_STARTS.map((start) => ({ end: start, aspects: 0, photos: [] as number[] }));
  const aspects = photos.map(({ width, height }) => width / height);
  const edges = 2 * BORDER + GAP;
  aspects.forEach((aspect, photo) => {
    const row = rows.reduce((a, b) => (b.end < a.end ? b : a));
    row.photos.push(photo);
    row.aspects += aspect;
    row.end += aspect * PHOTO_HEIGHT + edges;
  });

  // Every row gets the same length; small height differences absorb the remainder.
  const length =
    rows.reduce((sum, row, i) => sum + row.end - ROW_STARTS[i], 0) / rows.length;
  const tiles: Tile[] = [];
  const strings: Knot[][] = [];
  let bottom = FLOOR_CLEARANCE;
  for (let row = rows.length - 1; row >= 0; row--) {
    const members = rows[row].photos;
    const photoHeight = (length - edges * members.length) / rows[row].aspects;
    const height = photoHeight + 2 * BORDER;
    const hookY = bottom + height + DROP + SAG;
    const knots: Knot[] = [];
    let x = ROW_STARTS[row] - GAP / 2;

    // One swag of string at a time, hooked in the gaps between prints.
    const swags = Math.max(1, Math.round(members.length / PRINTS_PER_SWAG));
    for (let swag = 0; swag < swags; swag++) {
      const group = members.slice(
        Math.round((swag * members.length) / swags),
        Math.round(((swag + 1) * members.length) / swags)
      );
      const half = group.reduce((sum, i) => sum + aspects[i] * photoHeight + edges, 0) / 2;
      const middle = x + half;
      knots.push({ x, y: hookY, clip: false });
      for (const photo of group) {
        const width = aspects[photo] * photoHeight + 2 * BORDER;
        const centre = x + GAP / 2 + width / 2;
        const t = (centre - middle) / half;
        const stringY = hookY - SAG * (1 - t * t);
        // Two clips follow the slope of the string; a single clip lets the print hang almost plumb.
        const double = width > TWO_CLIP_WIDTH;
        const lean = double ? (2 * SAG * t) / half : (random(photo + 1) - 0.5) * 2 * MAX_TILT;
        const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, lean));
        const clips = double ? [-width * 0.34, width * 0.34] : [0];
        clips.forEach((dx) =>
          knots.push({
            x: centre + dx * Math.cos(tilt),
            y: stringY + dx * Math.sin(tilt),
            clip: true,
          })
        );
        tiles[photo] = {
          row, width, height, tilt, clips,
          angle: centre / RADIUS,
          y: stringY - DROP - height / 2,
        };
        x += width + GAP;
      }
    }
    // End on the first hook, one loop later.
    knots.push({ x, y: hookY, clip: false });
    strings.push(knots);
    bottom = hookY + ROW_GAP;
  }

  // A last string without photos runs along the foot of the wall.
  const foot = Math.round(length / 3.2);
  strings.push(
    Array.from({ length: foot * 6 + 1 }, (_, i) => {
      const t = ((i % 6) / 6) * 2 - 1;
      return { x: (i / 6 / foot) * length, y: FLOOR_CLEARANCE - 0.1 - 0.26 * (1 - t * t), clip: false };
    })
  );
  return { tiles, strings, loop: length / RADIUS };
}

export interface Bulb {
  angle: number;
  y: number;
  seed: number;
}

// Draws the wire through its hooks and clips, spaces the bulbs along it clear of the clips, and
// puts a nail in the wall at every hook.
export function buildLights(strings: Knot[][]) {
  const bulbs: Bulb[] = [];
  const wires = strings.map((knots, string) => {
    // The weight of the prints pulls the wire almost straight between two knots.
    const heightAt = (x: number, i: number) => {
      const [a, b] = [knots[i], knots[i + 1]];
      const t = (x - a.x) / (b.x - a.x);
      return a.y + (b.y - a.y) * t - 0.02 * (b.x - a.x) * 4 * t * (1 - t);
    };
    const point = (x: number, i: number, seed = 0) => ({ angle: x / RADIUS, y: heightAt(x, i), seed });

    const start = knots[0].x;
    const length = knots[knots.length - 1].x - start;
    const count = Math.round(length / BULB_SPACING);
    let piece = 0;
    for (let i = 0; i < count; i++) {
      let x = start + ((i + 0.5) / count) * length;
      const near = knots.find((knot) => knot.clip && Math.abs(knot.x - x) < CLIP_CLEARANCE);
      if (near) x = near.x + (x < near.x ? -CLIP_CLEARANCE : CLIP_CLEARANCE);
      while (piece > 0 && knots[piece].x > x) piece--;
      while (knots[piece + 1].x < x) piece++;
      bulbs.push(point(x, piece, random(i + string * 311.7 + 1)));
    }
    return knots.slice(1).flatMap((to, i) => {
      const from = knots[i];
      const steps = Array.from({ length: 6 }, (_, s) => point(from.x + ((to.x - from.x) * s) / 6, i));
      return i === knots.length - 2 ? [...steps, point(to.x, i)] : steps;
    });
  });
  // Every string starts at a hook and peaks at each one; its last knot is the first one again.
  const nails = strings.flatMap((knots) =>
    knots
      .slice(0, -1)
      .filter((knot) => knot.y === knots[0].y)
      .map(({ x, y }) => ({ angle: x / RADIUS, y }))
  );
  return { bulbs, wires, nails };
}

// Returns the index of the tile under a point on the wall, or -1 for a gap.
export function hitTile(tiles: Tile[], loop: number, angle: number, y: number) {
  return tiles.findIndex((tile) => {
    // Undo the tilt, which turns the print around the point where it hangs.
    const pivot = tile.height / 2 + DROP;
    const dx = wrapAngle(angle - tile.angle, loop) * RADIUS;
    const dy = y - tile.y - pivot;
    const c = Math.cos(tile.tilt);
    const s = Math.sin(tile.tilt);
    return (
      Math.abs(dx * c + dy * s) <= tile.width / 2 &&
      Math.abs(dy * c - dx * s + pivot) <= tile.height / 2
    );
  });
}
