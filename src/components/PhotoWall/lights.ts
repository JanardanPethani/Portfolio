// Fairy light strings that carry the photos, drawn as two meshes for the whole wall.
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LineSegments,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type IUniform,
} from "three";
import { buildLights, type Knot } from "./layout";
import { bulbFragment, bulbVertex, wireFragment, wireVertex } from "./shaders";

// Width of one bulb's halo in world units.
const BULB_SPREAD = 0.62;

export function createLights(strings: Knot[][], shared: Record<string, IUniform>) {
  const { bulbs, wires, nails } = buildLights(strings);
  // Nails are drawn with the bulbs, marked by a seed below zero.
  const dots = [...bulbs, ...nails.map((nail) => ({ ...nail, seed: -1 }))];
  const uniforms = {
    ...shared,
    uTime: { value: 0 },
    uDim: { value: 1 },
    uIntro: { value: 0 },
    uSpread: { value: BULB_SPREAD },
  };
  // Drawn over the hanging photos, so the light spills onto them, but under an opened one.
  const material = {
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  };

  // Bulbs: one square, repeated for every light and nail.
  const square = new PlaneGeometry(1, 1);
  const bulbGeometry = new InstancedBufferGeometry();
  bulbGeometry.index = square.index;
  bulbGeometry.setAttribute("position", square.getAttribute("position"));
  bulbGeometry.setAttribute(
    "bulb",
    new InstancedBufferAttribute(
      new Float32Array(dots.flatMap(({ angle, y, seed }) => [angle, y, seed])),
      3
    )
  );
  const bulbMesh = new Mesh(
    bulbGeometry,
    new ShaderMaterial({ ...material, vertexShader: bulbVertex, fragmentShader: bulbFragment })
  );

  // Wires: short segments between neighbouring points of each string. The third number is the
  // middle of the segment, which keeps both ends together where the wall wraps around.
  const wireGeometry = new BufferGeometry();
  const points = wires.flatMap((wire) =>
    wire.slice(1).flatMap((to, i) => {
      const middle = (wire[i].angle + to.angle) / 2;
      return [wire[i].angle, wire[i].y, middle, to.angle, to.y, middle];
    })
  );
  wireGeometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  const wireLines = new LineSegments(
    wireGeometry,
    new ShaderMaterial({ ...material, vertexShader: wireVertex, fragmentShader: wireFragment })
  );

  bulbMesh.frustumCulled = wireLines.frustumCulled = false;
  bulbMesh.renderOrder = wireLines.renderOrder = 3;
  const group = new Group();
  group.add(wireLines, bulbMesh);

  return {
    group,
    uniforms,
    // Releases the GPU resources.
    dispose() {
      [square, bulbGeometry, wireGeometry].forEach((geometry) => geometry.dispose());
      bulbMesh.material.dispose();
      wireLines.material.dispose();
    },
  };
}
