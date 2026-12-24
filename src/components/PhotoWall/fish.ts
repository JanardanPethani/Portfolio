// Koi that swim just below the surface, sometimes touch it, and now and then leap out of the water.
import {
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  ShaderMaterial,
  Vector4,
  type IUniform,
} from "three";
import { dropFragment, dropVertex, fishFragment, fishVertex } from "./life-shaders";
import { RINGS } from "./shaders";
import { join, loft, sheet } from "./shapes";

// The water the koi keep to, seen from the viewer: distance, and angle to either side. The scene fits it to
// the part of the lake that this screen shows.
export interface Pond {
  eye: number;
  near: number;
  far: number;
  side: number;
}
const DEPTH = { min: 0.17, max: 0.5 };
const GRAVITY = 5.2;
const LEAP_SPEED = 3.3;
const LEAP_LENGTH = 2.3;
const DROPS = 48;

export interface Fish {
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
  turn: number;
  phase: number;
  depth: number;
  goalX: number;
  goalZ: number;
  // Seconds until it picks a new goal
  patience: number;
  // Upward speed while leaping, or null while swimming
  leap: number | null;
}

// A place in the pond, spread evenly over the view.
export function spot(random: () => number, pond: Pond): { x: number; z: number } {
  const away = pond.near + (pond.far - pond.near) * random() ** 1.5;
  const angle = (random() * 2 - 1) * pond.side;
  return { x: Math.sin(angle) * away, z: pond.eye - Math.cos(angle) * away };
}

// Puts a new fish somewhere in the pond.
export function hatch(random: () => number, pond: Pond): Fish {
  const { x, z } = spot(random, pond);
  const goal = spot(random, pond);
  const depth = DEPTH.min + random() * (DEPTH.max - DEPTH.min);
  return {
    x, y: -depth, z, depth, heading: random() * Math.PI * 2, speed: 0.4, turn: 0, phase: random() * 9,
    goalX: goal.x, goalZ: goal.z, patience: 4 + random() * 8, leap: null,
  };
}

// Swims one step: steers gently to its goal and away from close neighbours. Returns true when a leaping
// fish falls back into the water.
export function swim(fish: Fish, others: Fish[], dt: number, random: () => number, pond: Pond): boolean {
  if (fish.leap !== null) {
    fish.y += fish.leap * dt;
    fish.leap -= GRAVITY * dt;
    fish.x += Math.sin(fish.heading) * 1.7 * dt;
    fish.z += Math.cos(fish.heading) * 1.7 * dt;
    fish.phase += 9 * dt;
    if (fish.y > -0.1 || fish.leap > 0) return false;
    fish.leap = null;
    return true;
  }
  fish.patience -= dt;
  let toX = fish.goalX - fish.x;
  let toZ = fish.goalZ - fish.z;
  const distance = Math.hypot(toX, toZ);
  if (distance < 0.7 || fish.patience < 0) {
    const goal = spot(random, pond);
    Object.assign(fish, { goalX: goal.x, goalZ: goal.z, patience: 6 + random() * 9 });
    fish.depth = DEPTH.min + random() * (DEPTH.max - DEPTH.min);
  }
  toX /= distance || 1;
  toZ /= distance || 1;
  for (const other of others) {
    if (other === fish) continue;
    const [dx, dz] = [fish.x - other.x, fish.z - other.z];
    const near = Math.hypot(dx, dz);
    if (near < 1.3 && near > 0) {
      toX += (dx / near) * (1.3 - near) * 2;
      toZ += (dz / near) * (1.3 - near) * 2;
    }
  }
  const wanted = Math.atan2(toX, toZ);
  const off = Math.atan2(Math.sin(wanted - fish.heading), Math.cos(wanted - fish.heading));
  const turn = Math.max(-0.9, Math.min(0.9, off * 0.8));
  fish.turn += (turn - fish.turn) * Math.min(1, dt * 2);
  fish.heading += fish.turn * dt;
  // Bursts of swimming with slow glides in between
  const pace = 0.34 + 0.2 * Math.sin(fish.phase * 0.21) + Math.abs(fish.turn) * 0.15;
  fish.speed += (pace - fish.speed) * Math.min(1, dt);
  fish.phase += dt * (2 + fish.speed * 9);
  fish.x += Math.sin(fish.heading) * fish.speed * dt;
  fish.z += Math.cos(fish.heading) * fish.speed * dt;
  fish.y += (-fish.depth - fish.y) * Math.min(1, dt * 0.8);
  return false;
}

// Turns a point with the lake.
export function turnPoint(point: { x: number; z: number }, angle: number) {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  [point.x, point.z] = [point.x * c - point.z * s, point.x * s + point.z * c];
}

// One koi, about one unit long, with its nose at z = 0.5. "part" is the place around the body or out along
// the fin, the place along the body or across the fin, and the kind of part.
function koiGeometry(): BufferGeometry {
  const body = loft(
    [
      [0.5, 0.004, -0.012, 0.004], [0.488, 0.03, -0.01, 0.024], [0.46, 0.05, -0.006, 0.045],
      [0.41, 0.07, 0, 0.066], [0.34, 0.088, 0.004, 0.09], [0.24, 0.102, 0.006, 0.112],
      [0.12, 0.104, 0.006, 0.12], [0, 0.094, 0.004, 0.112], [-0.12, 0.074, 0.002, 0.092],
      [-0.23, 0.05, 0, 0.066], [-0.32, 0.03, 0, 0.046], [-0.38, 0.018, 0, 0.042], [-0.42, 0.004, 0, 0.045],
    ],
    14
  );
  // Forked tail, upright and a little twisted
  const tail = sheet(8, 8, (u, v) => {
    const spread = v * 2 - 1;
    const long = 0.13 + 0.17 * Math.abs(spread) ** 1.3;
    return [spread * u * 0.03, spread * (0.035 + 0.13 * u ** 0.8), -0.385 - u * long];
  });
  const back = sheet(5, 12, (u, v) => [
    0.02 * u * Math.sin(v * 9), 0.108 - v * 0.03 + u * 0.075 * Math.sin(Math.PI * Math.min(1, v * 1.5 + 0.12)) ** 0.7, 0.14 - v * 0.33 - u * 0.05,
  ]);
  // Rounded side fins behind the head, and a smaller pair further back
  const side = (s: 1 | -1, z: number, size: number) =>
    sheet(8, 8, (u, v) => {
      const open = 0.35 + (v - 0.5) * 1.25;
      const long = size * (0.75 + 0.25 * Math.sin(v * Math.PI));
      return [s * (0.07 + Math.cos(open) * u * long), -0.045 - u * 0.03, z - Math.sin(open) * u * long];
    });
  const fin = (kind: number) => (u: number, v: number) => [u, v, kind];
  const { position, part, index } = join([
    { shape: body, part: (around, along) => [around, along, 0] },
    { shape: tail, part: fin(1) },
    { shape: back, part: fin(1) },
    { shape: side(1, 0.27, 0.2), part: fin(2) },
    { shape: side(-1, 0.27, 0.2), part: fin(2) },
    { shape: side(1, -0.06, 0.1), part: fin(2) },
    { shape: side(-1, -0.06, 0.1), part: fin(2) },
  ]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("part", new Float32BufferAttribute(part, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createFish(
  count: number,
  pond: Pond,
  shared: Record<string, IUniform>,
  random: () => number = Math.random
) {
  const school = Array.from({ length: count }, () => hatch(random, pond));
  const shape = koiGeometry();
  const geometry = new InstancedBufferGeometry();
  geometry.index = shape.index;
  geometry.setAttribute("position", shape.getAttribute("position"));
  geometry.setAttribute("normal", shape.getAttribute("normal"));
  geometry.setAttribute("part", shape.getAttribute("part"));
  const moving = () => new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
  // Place and heading; then swimming phase, bend, strength of the strokes and pitch
  const place = moving();
  const stroke = moving();
  geometry.setAttribute("place", place);
  geometry.setAttribute("swim", stroke);
  // Pattern of the skin, how much of it is coloured, and size
  const looks = school.flatMap(() => [random(), random() < 0.2 ? 0.05 : 0.46 + random() * 0.14, 0.95 + random() * 0.55]);
  geometry.setAttribute("look", new InstancedBufferAttribute(new Float32Array(looks), 3));
  const uniforms = { ...shared, uTime: { value: 0 }, uDim: { value: 1 }, uHeight: { value: 900 }, uQuiet: { value: new Vector4() } };
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms,
      vertexShader: fishVertex,
      fragmentShader: fishFragment,
      transparent: true,
      side: DoubleSide,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 0.4;

  // Drops of a splash: place and remaining life, with their speed kept beside them.
  const drops = new Float32BufferAttribute(new Float32Array(DROPS * 4), 4).setUsage(DynamicDrawUsage);
  const speeds = new Float32Array(DROPS * 3);
  const dropGeometry = new BufferGeometry();
  dropGeometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(DROPS * 3), 3));
  dropGeometry.setAttribute("drop", drops);
  const spray = new Points(
    dropGeometry,
    new ShaderMaterial({ uniforms, vertexShader: dropVertex, fragmentShader: dropFragment, transparent: true, depthWrite: false })
  );
  spray.frustumCulled = false;
  spray.renderOrder = 0.6;
  const group = new Group();
  group.add(mesh, spray);

  // Rings on the water: place, age and strength.
  const rings = Array.from({ length: RINGS }, () => new Vector4(0, 0, 0, 0));
  let nextRing = 0;
  const touch = (x: number, z: number, strength: number) => {
    rings[nextRing].set(x, z, 0, strength);
    nextRing = (nextRing + 1) % RINGS;
  };
  let nextDrop = 0;
  const splash = (x: number, z: number, amount: number) => {
    for (let n = 0; n < amount; n++) {
      const angle = random() * Math.PI * 2;
      const out = 0.25 + random() * 0.8;
      drops.setXYZW(nextDrop, x + Math.sin(angle) * 0.12, 0.02, z + Math.cos(angle) * 0.12, 1);
      speeds.set([Math.sin(angle) * out, 1 + random() * 1.7, Math.cos(angle) * out], nextDrop * 3);
      nextDrop = (nextDrop + 1) % DROPS;
    }
  };
  let untilLeap = 6;
  let untilTouch = 2;

  return {
    group,
    uniforms,
    rings,
    // Moves everything on. "turned" is how far the visitor has turned the lake since the last frame.
    update(dt: number, turned: number) {
      uniforms.uTime.value += dt;
      untilLeap -= dt;
      untilTouch -= dt;
      for (const fish of school) {
        turnPoint(fish, turned);
        const goal = { x: fish.goalX, z: fish.goalZ };
        turnPoint(goal, turned);
        fish.goalX = goal.x;
        fish.goalZ = goal.z;
        fish.heading -= turned;
        // Left behind by a long turn: come back from the other side, just out of view
        const angle = Math.atan2(fish.x, pond.eye - fish.z);
        if (Math.abs(angle) > pond.side + 0.5 || fish.z > pond.eye - 4) {
          const { x, z } = spot(random, pond);
          const [away, edge] = [Math.hypot(x, pond.eye - z), -Math.sign(angle) * (pond.side + 0.4)];
          Object.assign(fish, { x: Math.sin(edge) * away, z: pond.eye - Math.cos(edge) * away, patience: 0, leap: null, y: -fish.depth });
        }
        if (swim(fish, school, dt, random, pond)) {
          touch(fish.x, fish.z, 1);
          splash(fish.x, fish.z, 20);
        }
      }
      // Now and then one touches the surface, and more rarely one leaps; never under the handwriting.
      const clear = (x: number, z: number) => {
        const angle = Math.abs(Math.atan2(x, pond.eye - z));
        const away = Math.hypot(x, pond.eye - z);
        return angle < pond.side && away < pond.far && (angle > 0.28 || pond.side < 0.4);
      };
      const free = (fish: Fish) => fish.leap === null && clear(fish.x, fish.z);
      // Not too close to the viewer either, and it has to come down in clear water as well
      const canLeap = (fish: Fish) =>
        free(fish) &&
        Math.hypot(fish.x, pond.eye - fish.z) > pond.near * 1.12 &&
        Math.abs(Math.cos(fish.heading)) < 0.7 &&
        clear(fish.x + Math.sin(fish.heading) * LEAP_LENGTH, fish.z + Math.cos(fish.heading) * LEAP_LENGTH);
      if (untilTouch < 0) {
        const fish = school[Math.floor(random() * count)];
        if (free(fish)) touch(fish.x + Math.sin(fish.heading) * 0.5, fish.z + Math.cos(fish.heading) * 0.5, 0.4);
        untilTouch = 2.5 + random() * 4;
      }
      if (untilLeap < 0) {
        const fish = school.find(canLeap);
        if (fish) {
          fish.leap = LEAP_SPEED;
          fish.y = -0.05;
          touch(fish.x, fish.z, 0.8);
          splash(fish.x, fish.z, 12);
          untilLeap = 13 + random() * 10;
        }
      }
      for (const ring of rings) {
        const point = { x: ring.x, z: ring.y };
        turnPoint(point, turned);
        ring.set(point.x, point.z, ring.z + dt, ring.z > 5 ? 0 : ring.w);
      }
      school.forEach((fish, i) => {
        place.setXYZW(i, fish.x, fish.y, fish.z, fish.heading);
        const pitch = fish.leap === null ? 0 : Math.atan2(fish.leap, 2.4);
        stroke.setXYZW(i, fish.phase, fish.turn, fish.leap === null ? 0.5 + fish.speed : 1.3, pitch);
      });
      place.needsUpdate = stroke.needsUpdate = true;
      for (let i = 0; i < DROPS; i++) {
        if (drops.getW(i) <= 0) continue;
        speeds[i * 3 + 1] -= GRAVITY * dt;
        const y = drops.getY(i) + speeds[i * 3 + 1] * dt;
        const point = { x: drops.getX(i) + speeds[i * 3] * dt, z: drops.getZ(i) + speeds[i * 3 + 2] * dt };
        turnPoint(point, turned);
        drops.setXYZW(i, point.x, y, point.z, y < 0 ? 0 : drops.getW(i) - dt * 0.6);
      }
      drops.needsUpdate = true;
    },
    // Releases the GPU resources.
    dispose() {
      shape.dispose();
      geometry.dispose();
      dropGeometry.dispose();
      mesh.material.dispose();
      spray.material.dispose();
    },
  };
}
