// A small flock of white egrets that crosses the lake now and then, low over the water.
import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from "three";
import { birdFragment, birdVertex } from "./life-shaders";
import { join, loft, sheet } from "./shapes";

export const BIRDS = 9;
// The flock flies on a wide arc around the viewer and turns up at one edge of the view, off to the side.
const EDGE = 1.35;
const REST = { min: 3, spread: 6 };

export interface Crossing {
  direction: 1 | -1;
  distance: number;
  height: number;
  // Metres per second along the arc
  speed: number;
}

// One bird: where it flies in the flock, and how it beats its wings.
interface Bird {
  behind: number;
  aside: number;
  above: number;
  size: number;
  beat: number;
  phase: number;
}

// A loose, uneven V: birds take turns left and right of the leader, each a little further back.
export function formation(count: number, random: () => number): Bird[] {
  return Array.from({ length: count }, (_, i) => {
    const place = Math.ceil(i / 2);
    const side = i % 2 ? 1 : -1;
    return {
      behind: place * (2.1 + random() * 0.9),
      aside: side * place * (1.3 + random() * 0.8),
      above: (random() - 0.5) * 1.3,
      size: 0.9 + random() * 0.25,
      beat: 2.3 + random() * 0.5,
      phase: random() * Math.PI * 2,
    };
  });
}

// Picks the next flight: either way, at a new distance and height.
export function nextCrossing(random: () => number): Crossing {
  return {
    direction: random() < 0.5 ? 1 : -1,
    distance: 21 + random() * 17,
    height: 1.5 + random() * 1.7,
    speed: 5.2 + random() * 1.2,
  };
}

// One bird: x points along the right wing, y up and z forwards. "part" holds the distance along the wing
// (0 on the body), the distance across it and the kind of part.
function birdGeometry(): BufferGeometry {
  // Neck folded back, slim body, short tail, and legs trailing behind
  const body = loft(
    [
      [0.66, 0.003, 0.015], [0.5, 0.014, 0.022], [0.44, 0.034, 0.03], [0.36, 0.046, 0.026],
      [0.27, 0.075, -0.005], [0.1, 0.095, -0.02], [-0.1, 0.085, -0.01], [-0.28, 0.045, 0.005],
      [-0.38, 0.015, 0.0], [-0.7, 0.01, -0.015], [-0.8, 0.002, -0.015],
    ],
    10
  );
  const tail = sheet(4, 3, (u, v) => [
    (u - 0.5) * 2 * (0.05 + v * 0.07), 0.01, -0.24 - v * (0.2 - 0.05 * Math.abs(u - 0.5)),
  ]);
  // Broad, rounded wings: the front edge runs out to the wrist, then sweeps back to loose feather tips
  const wing = (side: 1 | -1) =>
    sheet(22, 6, (u, v) => {
      const out = Math.max(0, u - 0.48) / 0.52;
      const front = 0.2 + 0.09 * Math.sin(Math.min(1, u / 0.5) * Math.PI * 0.5) - 0.34 * out ** 1.8;
      const feathers = 0.03 * Math.abs(Math.sin(u * 46)) * (0.2 + out);
      const chord = 0.02 + 0.42 * (1 - u ** 3.4) ** 0.6 - feathers;
      // Curved like a sail from front to back
      return [side * (0.03 + u * 1.02), 0.045 + 0.05 * Math.sin(v * Math.PI) * (1 - u * 0.6), front - v * chord];
    });
  const { position, part, index } = join([
    { shape: body, part: (_, along) => [0, along, 0] },
    { shape: tail, part: (_, across) => [0, across, 1] },
    { shape: wing(1), part: (along, across) => [along, across, 2] },
    { shape: wing(-1), part: (along, across) => [along, across, 2] },
  ]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("part", new Float32BufferAttribute(part, 3));
  geometry.setIndex(index);
  return geometry;
}

export function createBirds(random: () => number = Math.random) {
  const flock = formation(BIRDS, random);
  const shape = birdGeometry();
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  geometry.setAttribute("position", shape.getAttribute("position"));
  geometry.setAttribute("part", shape.getAttribute("part"));
  // Place and heading; then wing phase, strength of the beat, lean into the turn and size
  const place = new InstancedBufferAttribute(new Float32Array(BIRDS * 4), 4).setUsage(DynamicDrawUsage);
  const wings = new InstancedBufferAttribute(new Float32Array(BIRDS * 4), 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute("place", place);
  geometry.setAttribute("wings", wings);
  const uniforms = { uDim: { value: 1 } };
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms,
      vertexShader: birdVertex,
      fragmentShader: birdFragment,
      transparent: true,
      side: DoubleSide,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 0.5;
  mesh.visible = false;

  let crossing = nextCrossing(random);
  let angle = -EDGE * crossing.direction;
  let rest = 1.5;
  let time = 0;

  return {
    mesh,
    uniforms,
    // Moves the flock on. "turned" is how far the visitor has turned the lake since the last frame.
    update(dt: number, turned: number) {
      time += dt;
      angle += turned;
      if (rest > 0) {
        rest -= dt;
        mesh.visible = false;
        if (rest > 0) return;
        crossing = nextCrossing(random);
        angle = -EDGE * crossing.direction;
      }
      const { direction, distance, height, speed } = crossing;
      angle += ((direction * speed) / distance) * dt;
      // Gone once the last bird has left the view, or when the visitor has turned well away
      if (angle * direction > EDGE + 14 / distance || angle * direction < -EDGE - 1) {
        rest = REST.min + random() * REST.spread;
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      flock.forEach((bird, i) => {
        // Every bird drifts a little inside the flock
        const behind = bird.behind + Math.sin(time * 0.37 + bird.phase) * 0.5;
        const radius = distance + bird.aside + Math.sin(time * 0.29 + bird.phase * 2) * 0.4;
        const a = angle - (direction * behind) / distance;
        const bob = Math.sin(time * 0.6 + bird.phase) * 0.18;
        place.setXYZW(i, Math.sin(a) * radius, height + bird.above + bob, -Math.cos(a) * radius, -a + (direction * Math.PI) / 2);
        // A few strong beats, then a glide on spread wings
        const effort = Math.sin(time * 0.55 + bird.phase * 1.7);
        const strength = Math.min(1, Math.max(0.06, effort * 2.2 + 1.1));
        bird.phase += bird.beat * Math.PI * dt * (0.55 + 0.45 * strength);
        wings.setXYZW(i, bird.phase * 2, strength, direction * -0.1, bird.size);
      });
      place.needsUpdate = wings.needsUpdate = true;
    },
    // Releases the GPU resources.
    dispose() {
      shape.dispose();
      geometry.dispose();
      mesh.material.dispose();
    },
  };
}
