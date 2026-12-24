// Tests for the photo wall geometry: placement, posts, hit testing and turning.
import { describe, expect, it } from "vitest";
import {
  BORDER,
  buildLights,
  buildTiles,
  DROP,
  hitTile,
  POST_HEIGHT,
  RADIUS,
  wrapAngle,
} from "@/components/PhotoWall/layout";
import { photos } from "@/lib/photos-data";

const { tiles, strings, posts, loop } = buildTiles(photos);

// Fails if two prints share a spot.
function expectNoOverlap(wall: ReturnType<typeof buildTiles>) {
  wall.tiles.forEach((a, i) =>
    wall.tiles.slice(i + 1).forEach((b, j) => {
      const dx = Math.abs(wrapAngle(a.angle - b.angle, wall.loop)) * RADIUS;
      const dy = Math.abs(a.y - b.y);
      if (dx < (a.width + b.width) / 2 && dy < (a.height + b.height) / 2)
        throw new Error(`Photos ${i} and ${i + 1 + j} overlap`);
    })
  );
}

describe("photo wall layout", () => {
  it("hangs every photo once, on a loop longer than the visible arc", () => {
    expect(tiles).toHaveLength(photos.length);
    expect(new Set(photos.map((p) => p.id)).size).toBe(photos.length);
    expect(loop).toBeGreaterThan(Math.PI * 2);
  });

  it("never overlaps two photos, also where the loop closes", () => expectNoOverlap(buildTiles(photos)));

  it.each([5, 7, 20])("hangs %i photos without overlap", (count) => {
    const wall = buildTiles(photos.slice(0, count));
    expect(wall.tiles.filter(Boolean)).toHaveLength(count);
    expectNoOverlap(wall);
  });

  it("makes room for very wide photos", () => {
    expectNoOverlap(buildTiles(photos.slice(0, 13).map((p) => ({ ...p, width: 3 * p.height }))));
  });

  it("leaves the horizon free below two rows", () => {
    expect(new Set(tiles.map((t) => t.row)).size).toBe(2);
    tiles.forEach((t) => expect(t.y - t.height / 2).toBeGreaterThan(2.5));
  });

  it("ties both strings to the same posts, with none beside the middle of the first view", () => {
    strings.forEach((knots) => {
      const hooks = knots.filter((knot) => !knot.clip).map((knot) => knot.x / RADIUS);
      expect(hooks).toHaveLength(posts.length + 1);
      posts.forEach((post, i) => expect(hooks[i]).toBeCloseTo(post));
      expect(hooks[posts.length] - hooks[0]).toBeCloseTo(loop);
      knots.forEach((knot) => expect(knot.y).toBeLessThan(POST_HEIGHT));
    });
    posts.forEach((post) =>
      expect(Math.abs(wrapAngle(post, loop)) * RADIUS).toBeGreaterThan(2)
    );
  });

  it("keeps each photo's proportions and stays above the water", () => {
    tiles.forEach((t, i) => {
      const aspect = (t.width - 2 * BORDER) / (t.height - 2 * BORDER);
      expect(aspect).toBeCloseTo(photos[i].width / photos[i].height);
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

  it("clips every print to its own string", () => {
    tiles.forEach((t) => {
      const pivot = t.y + t.height / 2 + DROP;
      t.clips.forEach((dx) => {
        const x = t.angle * RADIUS + dx * Math.cos(t.tilt);
        const y = pivot + dx * Math.sin(t.tilt);
        const held = strings.some((knots) =>
          knots.some((k) => k.clip && Math.abs(k.x - x) < 1e-6 && Math.abs(k.y - y) < 1e-6)
        );
        expect(held).toBe(true);
      });
    });
    const clips = strings.flat().filter((knot) => knot.clip);
    expect(clips).toHaveLength(tiles.reduce((sum, t) => sum + t.clips.length, 0));
  });

  it("strings seamless lights around the loop, above the water and clear of the clips", () => {
    const { bulbs, wires } = buildLights(strings);
    expect(wires).toHaveLength(2);
    bulbs.forEach((bulb) => {
      expect(bulb.y).toBeGreaterThan(0.1);
      expect(bulb.seed).toBeGreaterThanOrEqual(0);
      expect(bulb.seed).toBeLessThan(1);
    });
    wires.forEach((wire) => {
      const last = wire[wire.length - 1];
      expect(last.angle - wire[0].angle).toBeCloseTo(loop);
      expect(last.y).toBeCloseTo(wire[0].y);
    });
    // Every string runs left to right, so no bulb or clip ends up out of order.
    strings.forEach((knots) =>
      knots.slice(1).forEach((knot, i) => expect(knot.x).toBeGreaterThan(knots[i].x))
    );
  });
});
