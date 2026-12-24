// Tests for the photo wall geometry: placement, hit testing and turning.
import { describe, expect, it } from "vitest";
import {
  buildTiles,
  hitTile,
  nearestTile,
  RADIUS,
  REPEATS,
  wrapAngle,
} from "@/components/PhotoWall/layout";
import { photoRows, photos } from "@/lib/photos-data";

const tiles = buildTiles(photos, photoRows);

describe("photo wall layout", () => {
  it("shows every photo once per repeat", () => {
    expect(photoRows.flat().sort()).toEqual(photos.map((p) => p.id).sort());
    photos.forEach((_, i) =>
      expect(tiles.filter((t) => t.photo === i)).toHaveLength(REPEATS)
    );
  });

  it("never overlaps two photos", () => {
    tiles.forEach((a, i) =>
      tiles.slice(i + 1).forEach((b) => {
        const dx = Math.abs(wrapAngle(a.angle - b.angle)) * RADIUS;
        const dy = Math.abs(a.y - b.y);
        const apart =
          dx > (a.width + b.width) / 2 || dy > (a.height + b.height) / 2;
        expect(apart).toBe(true);
      })
    );
  });

  it("keeps each photo's proportions and stays above the floor", () => {
    tiles.forEach((t) => {
      const { width, height } = photos[t.photo];
      expect(t.width / t.height).toBeCloseTo(width / height);
      expect(t.y - t.height / 2).toBeGreaterThan(0);
    });
  });

  it("hits the tile at its own centre, also across the wrap point", () => {
    tiles.forEach((t, i) => {
      expect(hitTile(tiles, t.angle, t.y)).toBe(i);
      expect(hitTile(tiles, t.angle + Math.PI * 2, t.y)).toBe(i);
    });
    expect(hitTile(tiles, 0, -1)).toBe(-1);
  });

  it("turns to the closest copy of a photo", () => {
    for (let r = -4; r < 4; r += 0.7) {
      const tile = tiles[nearestTile(tiles, 5, r)];
      expect(tile.photo).toBe(5);
      expect(Math.abs(wrapAngle(tile.angle + r))).toBeLessThanOrEqual(
        Math.PI / REPEATS + 1e-6
      );
    }
  });
});
