// Fairy light strings on the wall behind the photos, drawn as two meshes for the whole room.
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
import { buildLights, type Tile } from "./layout";
import { bulbFragment, bulbVertex, wireFragment, wireVertex } from "./shaders";

// Width of one bulb's halo in world units.
const BULB_SPREAD = 0.62;

export function createLights(tiles: Tile[], shared: Record<string, IUniform>) {
  const { bulbs, wires } = buildLights(tiles);
  const uniforms = {
    ...shared,
    uRotation: { value: 0 },
    uTime: { value: 0 },
    uDim: { value: 1 },
    uIntro: { value: 0 },
    uSpread: { value: BULB_SPREAD },
  };
  // Drawn after the wall and before the photos, so photos always cover the strings.
  const material = {
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  };

  // Bulbs: one square, repeated for every light.
  const square = new PlaneGeometry(1, 1);
  const bulbGeometry = new InstancedBufferGeometry();
  bulbGeometry.index = square.index;
  bulbGeometry.setAttribute("position", square.getAttribute("position"));
  bulbGeometry.setAttribute(
    "bulb",
    new InstancedBufferAttribute(
      new Float32Array(bulbs.flatMap(({ angle, y, seed }) => [angle, y, seed])),
      3
    )
  );
  const bulbMesh = new Mesh(
    bulbGeometry,
    new ShaderMaterial({ ...material, vertexShader: bulbVertex, fragmentShader: bulbFragment })
  );

  // Wires: short segments between neighbouring points of each string.
  const wireGeometry = new BufferGeometry();
  const points = wires.flatMap((wire) =>
    wire.slice(1).flatMap((to, i) => [wire[i].angle, wire[i].y, 0, to.angle, to.y, 0])
  );
  wireGeometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  const wireLines = new LineSegments(
    wireGeometry,
    new ShaderMaterial({ ...material, vertexShader: wireVertex, fragmentShader: wireFragment })
  );

  bulbMesh.frustumCulled = wireLines.frustumCulled = false;
  bulbMesh.renderOrder = wireLines.renderOrder = 1.5;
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
