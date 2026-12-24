// Pure geometry for the photo wall: posts, strings of lights, the prints clipped to them, and what a
// pointer hits.
import type { Photo } from "@/lib/photos-data";

// Wall size in world units. The wall is longer than one trip around the lake: photos behind the
// viewer are hidden, so walking on keeps bringing new ones until the loop closes.
export const RADIUS = 7;
export const GAP = 0.32;
// Height of the lowest prints over the water, so the far shore stays in view below them.
export const WATER_CLEARANCE = 2.75;
// White edge around each print.
export const BORDER = 0.07;
// Space between the string and the top of a print; the clip bridges it.
export const DROP = 0.05;
// Photo height without its border, and the space between a print and the string below it.
const PHOTO_HEIGHT = 1.84;
const ROW_GAP = 0.2;
// How far a string dips between two posts, and about how many prints hang there on both rows.
const SAG = 0.34;
const PRINTS_PER_BAY = 6;
// Prints hang a little crooked, but never so much that neighbours touch.
const MAX_TILT = 0.06;
// Prints wider than this hang from two clips.
const TWO_CLIP_WIDTH = 2.05;
// Space between two bulbs, and how close one may come to a clip.
const BULB_SPACING = 0.42;
const CLIP_CLEARANCE = 0.13;
// Heights of the two strings where they are tied, lower row first, and the top of the posts.
const PRINT_HEIGHT = PHOTO_HEIGHT + 2 * BORDER;
const LOWER_HOOK = WATER_CLEARANCE + PRINT_HEIGHT + DROP + SAG;
const HOOKS = [LOWER_HOOK, LOWER_HOOK + ROW_GAP + PRINT_HEIGHT + DROP + SAG];
export const POST_HEIGHT = HOOKS[1] + 0.12;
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

// A fixed point of a string, measured along the wall: a post, or a clip holding a print.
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

// Splits the prints between two posts over both rows: rows of about the same length, and no long way
// to go from one photo to the next. A bay holds few prints, so every split can be tried.
function splitBay(widths: number[]): number[][] {
  let best: number[][] = [widths.map((_, i) => i), []];
  let lowest = Infinity;
  for (let mask = 0; mask < 1 << widths.length; mask++) {
    const ends = [0, 0];
    const rows: number[][] = [[], []];
    const middles = widths.map((width, i) => {
      const row = (mask >> i) & 1;
      rows[row].push(i);
      ends[row] += width;
      return ends[row] - width / 2;
    });
    const jump = Math.max(0, ...middles.slice(1).map((x, i) => Math.abs(x - middles[i])));
    const cost = Math.abs(ends[0] - ends[1]) + 0.3 * jump;
    if (cost < lowest) [best, lowest] = [rows, cost];
  }
  return best;
}

// Hangs the photos in order, a few at a time between two posts, so neighbours in time stay neighbours
// on the wall. Tile numbers match photo numbers; loop is the angle after which the wall repeats.
export function buildTiles(photos: Photo[]): {
  tiles: Tile[];
  strings: Knot[][];
  posts: number[];
  loop: number;
} {
  // Room each print needs, with the gap beside it.
  const widths = photos.map(({ width, height }) => (width / height) * PHOTO_HEIGHT + 2 * BORDER + GAP);
  const tiles: Tile[] = [];
  const strings: Knot[][] = [[], []];
  const posts: number[] = [];
  const bays = Math.max(1, Math.round(photos.length / PRINTS_PER_BAY));
  let x = 0;

  for (let bay = 0; bay < bays; bay++) {
    const first = Math.round((bay * photos.length) / bays);
    const members = widths.slice(first, Math.round(((bay + 1) * photos.length) / bays));
    const rows = splitBay(members);
    const lengths = rows.map((row) => row.reduce((sum, i) => sum + members[i], 0));
    const half = Math.max(...lengths) / 2;
    // The first bay, with the newest photos, hangs right in front of the viewer.
    if (bay === 0) x = -half;
    const middle = x + half;
    posts.push(x / RADIUS);

    rows.forEach((row, level) => {
      const hookY = HOOKS[level];
      // The shorter row gets wider gaps, so both strings end at the same post.
      const spare = (2 * half - lengths[level]) / Math.max(1, row.length);
      let left = x;
      strings[level].push({ x, y: hookY, clip: false });
      for (const i of row) {
        const photo = first + i;
        const width = members[i] - GAP;
        const centre = left + (members[i] + spare) / 2;
        const t = (centre - middle) / half;
        const stringY = hookY - SAG * (1 - t * t);
        // Two clips follow the slope of the string; a single clip lets the print hang almost plumb.
        const double = width > TWO_CLIP_WIDTH;
        const lean = double ? (2 * SAG * t) / half : (random(photo + 1) - 0.5) * 2 * MAX_TILT;
        const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, lean));
        const clips = double ? [-width * 0.34, width * 0.34] : [0];
        clips.forEach((dx) =>
          strings[level].push({
            x: centre + dx * Math.cos(tilt),
            y: stringY + dx * Math.sin(tilt),
            clip: true,
          })
        );
        tiles[photo] = {
          row: level, width, height: PRINT_HEIGHT, tilt, clips,
          angle: centre / RADIUS,
          y: stringY - DROP - PRINT_HEIGHT / 2,
        };
        left += members[i] + spare;
      }
    });
    x += 2 * half;
  }

  // Both strings end on the first post, one loop later.
  strings.forEach((knots, level) => knots.push({ x, y: HOOKS[level], clip: false }));
  return { tiles, strings, posts, loop: x / RADIUS - posts[0] };
}

export interface Bulb {
  angle: number;
  y: number;
  seed: number;
}

// Draws the wire from post to post through its clips, and spaces the bulbs along it clear of the clips.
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
  return { bulbs, wires };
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
