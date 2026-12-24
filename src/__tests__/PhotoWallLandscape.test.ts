// Tests for the lake around the photo wall: its shoreline, waves, birds and fish.
import { describe, expect, it } from "vitest";
import { formation, nextCrossing } from "@/components/PhotoWall/birds";
import { hatch, spot, swim, turnPoint } from "@/components/PhotoWall/fish";
import { shoreline } from "@/components/PhotoWall/landscape";
import { waveSlopes } from "@/components/PhotoWall/waves";

const POND = { eye: 3.9, near: 6.6, far: 15, side: 0.62 };
// Repeatable random numbers
const randomFrom = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe("shoreline", () => {
  const line = shoreline(1024);

  it("stays below eye level all the way round, so the water never ends in the air", () => {
    line.forEach((angle) => {
      expect(angle).toBeLessThan(-0.004);
      expect(angle).toBeGreaterThan(-0.2);
    });
  });

  it("closes into a circle without a step", () => {
    expect(Math.abs(line[0] - line[1023])).toBeLessThan(0.002);
  });
});

describe("waves", () => {
  const SIZE = 64;
  const slopes = waveSlopes(SIZE);

  it("stay gentle enough for a calm lake", () => {
    slopes.forEach((slope) => expect(Math.abs(slope)).toBeLessThan(0.6));
  });

  it("repeat without a seam", () => {
    const step = (a: number, b: number) => Math.abs(slopes[a * 2] - slopes[b * 2]);
    let inside = 0;
    let seam = 0;
    for (let y = 0; y < SIZE; y++) {
      inside += step(y * SIZE + 30, y * SIZE + 31);
      seam += step(y * SIZE + SIZE - 1, y * SIZE);
    }
    expect(seam).toBeLessThan(inside * 1.6);
  });
});

describe("birds", () => {
  it("never fly in the same place", () => {
    const flock = formation(9, randomFrom(3));
    flock.forEach((a, i) =>
      flock.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.behind - b.behind, a.aside - b.aside)).toBeGreaterThan(1);
      })
    );
  });

  it("cross behind the photos and above the water", () => {
    const random = randomFrom(5);
    for (let i = 0; i < 100; i++) {
      const { distance, height } = nextCrossing(random);
      expect(distance).toBeGreaterThan(20);
      expect(height).toBeGreaterThan(1);
    }
  });
});

describe("fish", () => {
  it("start and stay in the water in front of the viewer", () => {
    const random = randomFrom(11);
    const school = Array.from({ length: 11 }, () => hatch(random, POND));
    for (let step = 0; step < 60 * 120; step++) school.forEach((fish) => swim(fish, school, 1 / 60, random, POND));
    school.forEach((fish) => {
      const away = Math.hypot(fish.x, POND.eye - fish.z);
      expect(away).toBeGreaterThan(POND.near - 2);
      expect(away).toBeLessThan(POND.far + 2);
      expect(fish.y).toBeLessThan(0);
    });
  });

  it("fall back into the water after a leap", () => {
    const random = randomFrom(2);
    const fish = { ...hatch(random, POND), y: -0.05, leap: 3.3 };
    let highest = 0;
    let landed = false;
    for (let step = 0; step < 180 && !landed; step++) {
      landed = swim(fish, [fish], 1 / 60, random, POND);
      highest = Math.max(highest, fish.y);
    }
    expect(landed).toBe(true);
    expect(highest).toBeGreaterThan(0.5);
    expect(fish.leap).toBeNull();
  });

  it("turn with the lake", () => {
    const point = spot(randomFrom(4), POND);
    const before = Math.hypot(point.x, point.z);
    const angle = Math.atan2(point.x, -point.z);
    turnPoint(point, 0.3);
    expect(Math.hypot(point.x, point.z)).toBeCloseTo(before);
    expect(Math.atan2(point.x, -point.z)).toBeCloseTo(angle + 0.3);
  });
});
