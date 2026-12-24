// Tests for the photo wall geometry: placement, hit testing and turning.
import { describe, expect, it } from "vitest";
import {
  buildLights,
  buildTiles,
  hitTile,
  RADIUS,
  wrapAngle,
} from "@/components/PhotoWall/layout";
import { photos } from "@/lib/photos-data";

const { tiles, loop } = buildTiles(photos);

describe("photo wall layout", () => {
  it("hangs every photo once, on a loop longer than the visible arc", () => {
    expect(tiles).toHaveLength(photos.length);
    expect(new Set(photos.map((p) => p.id)).size).toBe(photos.length);
    expect(loop).toBeGreaterThan(Math.PI * 2);
  });

  it("never overlaps two photos, also where the loop closes", () => {
    tiles.forEach((a, i) =>
      tiles.slice(i + 1).forEach((b) => {
        const dx = Math.abs(wrapAngle(a.angle - b.angle, loop)) * RADIUS;
        const dy = Math.abs(a.y - b.y);
        if (dx < (a.width + b.width) / 2 && dy < (a.height + b.height) / 2)
          throw new Error(`Photos ${i} and ${tiles.indexOf(b)} overlap`);
      })
    );
  });

  it("keeps each photo's proportions and stays above the floor", () => {
    tiles.forEach((t, i) => {
      expect(t.width / t.height).toBeCloseTo(photos[i].width / photos[i].height);
      expect(t.y - t.height / 2).toBeGreaterThan(0);
    });
  });

  it("keeps the next photo within a short turn of the last", () => {
    tiles.forEach((t, i) => {
      const next = tiles[(i + 1) % tiles.length];
      expect(Math.abs(wrapAngle(next.angle - t.angle, loop))).toBeLessThan(0.8);
    });
  });

  it("hits the tile at its own centre, also a full loop later", () => {
    tiles.forEach((t, i) => {
      expect(hitTile(tiles, loop, t.angle, t.y)).toBe(i);
      expect(hitTile(tiles, loop, t.angle + loop, t.y)).toBe(i);
    });
    expect(hitTile(tiles, loop, 0, -1)).toBe(-1);
  });

  it("hangs seamless light strings around the room, above the floor", () => {
    const { bulbs, wires } = buildLights(tiles);
    expect(wires).toHaveLength(4);
    bulbs.forEach((bulb) => {
      expect(bulb.y).toBeGreaterThan(0.1);
      expect(bulb.seed).toBeGreaterThanOrEqual(0);
      expect(bulb.seed).toBeLessThan(1);
    });
    wires.forEach((wire) => {
      const last = wire[wire.length - 1];
      expect(wrapAngle(last.angle - wire[0].angle)).toBeCloseTo(0);
      expect(last.y).toBeCloseTo(wire[0].y);
    });
  });
});
